import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

// AES-256-GCM encryption using Web Crypto API
async function getEncryptionKey(): Promise<CryptoKey> {
  const masterKeyHex = Deno.env.get('SECRETS_ENCRYPTION_KEY');
  
  if (!masterKeyHex) {
    // Generate a deterministic key from service role key as fallback
    const serviceRoleKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') ?? '';
    const encoder = new TextEncoder();
    const keyMaterial = await crypto.subtle.digest('SHA-256', encoder.encode(serviceRoleKey + 'integration-token-salt'));
    
    return await crypto.subtle.importKey(
      'raw',
      keyMaterial,
      { name: 'AES-GCM' },
      false,
      ['encrypt', 'decrypt']
    );
  }
  
  const keyBytes = new Uint8Array(masterKeyHex.match(/.{1,2}/g)!.map(byte => parseInt(byte, 16)));
  
  return await crypto.subtle.importKey(
    'raw',
    keyBytes,
    { name: 'AES-GCM' },
    false,
    ['encrypt', 'decrypt']
  );
}

async function encryptToken(plaintext: string): Promise<string> {
  const key = await getEncryptionKey();
  const encoder = new TextEncoder();
  const data = encoder.encode(plaintext);
  
  // Generate random IV
  const iv = crypto.getRandomValues(new Uint8Array(12));
  
  // Encrypt
  const encrypted = await crypto.subtle.encrypt(
    { name: 'AES-GCM', iv },
    key,
    data
  );
  
  // Combine IV + ciphertext and encode as base64
  const combined = new Uint8Array(iv.length + encrypted.byteLength);
  combined.set(iv);
  combined.set(new Uint8Array(encrypted), iv.length);
  
  return btoa(String.fromCharCode(...combined));
}

async function decryptToken(ciphertext: string): Promise<string> {
  const key = await getEncryptionKey();
  
  // Decode base64
  const combined = new Uint8Array(atob(ciphertext).split('').map(c => c.charCodeAt(0)));
  
  // Extract IV and ciphertext
  const iv = combined.slice(0, 12);
  const encrypted = combined.slice(12);
  
  // Decrypt
  const decrypted = await crypto.subtle.decrypt(
    { name: 'AES-GCM', iv },
    key,
    encrypted
  );
  
  return new TextDecoder().decode(decrypted);
}

serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const authHeader = req.headers.get('Authorization');
    if (!authHeader) {
      return new Response(
        JSON.stringify({ error: 'Authorization required' }),
        { status: 401, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    const supabaseUrl = Deno.env.get('SUPABASE_URL') ?? '';
    const supabaseAnonKey = Deno.env.get('SUPABASE_ANON_KEY') ?? '';
    
    const supabaseClient = createClient(supabaseUrl, supabaseAnonKey, {
      global: { headers: { Authorization: authHeader } }
    });

    const { data: { user }, error: authError } = await supabaseClient.auth.getUser();
    if (authError || !user) {
      return new Response(
        JSON.stringify({ error: 'Invalid auth token' }),
        { status: 401, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    const { action, integrationType, token, expiresAt } = await req.json();

    // Validate integration type
    const validTypes = ['figma', 'github', 'stripe', 'openai', 'anthropic', 'elevenlabs'];
    if (!validTypes.includes(integrationType)) {
      return new Response(
        JSON.stringify({ error: 'Invalid integration type' }),
        { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    const serviceRoleKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') ?? '';
    const supabaseAdmin = createClient(supabaseUrl, serviceRoleKey);

    switch (action) {
      case 'store': {
        if (!token) {
          return new Response(
            JSON.stringify({ error: 'Token is required' }),
            { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
          );
        }

        // Encrypt the token server-side
        const encryptedToken = await encryptToken(token);

        // Store the encrypted token
        const { error: upsertError } = await supabaseAdmin
          .from('user_integrations')
          .upsert({
            user_id: user.id,
            integration_type: integrationType,
            encrypted_token: encryptedToken,
            expires_at: expiresAt || null,
            connected_at: new Date().toISOString(),
            is_active: true,
            updated_at: new Date().toISOString(),
          }, { onConflict: 'user_id,integration_type' });

        if (upsertError) {
          console.error('Failed to store token:', upsertError);
          return new Response(
            JSON.stringify({ error: 'Failed to store token' }),
            { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
          );
        }

        // Log the token storage for audit
        await supabaseAdmin.from('audit_logs').insert({
          action: 'integration_token_stored',
          actor_id: user.id,
          resource_type: 'user_integrations',
          resource_id: integrationType,
          metadata: { 
            encrypted: true,
            has_expiration: !!expiresAt 
          }
        });

        return new Response(
          JSON.stringify({ success: true, message: 'Token stored securely' }),
          { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
        );
      }

      case 'retrieve': {
        // Get the encrypted token
        const { data: integration, error: fetchError } = await supabaseAdmin
          .from('user_integrations')
          .select('encrypted_token, expires_at, is_active')
          .eq('user_id', user.id)
          .eq('integration_type', integrationType)
          .single();

        if (fetchError || !integration) {
          return new Response(
            JSON.stringify({ error: 'Integration not found' }),
            { status: 404, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
          );
        }

        if (!integration.is_active) {
          return new Response(
            JSON.stringify({ error: 'Integration is disabled' }),
            { status: 403, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
          );
        }

        // Check expiration
        if (integration.expires_at && new Date(integration.expires_at) < new Date()) {
          return new Response(
            JSON.stringify({ error: 'Token has expired', code: 'TOKEN_EXPIRED' }),
            { status: 410, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
          );
        }

        // Decrypt and return the token
        const decryptedToken = await decryptToken(integration.encrypted_token);

        // Log the access for audit
        await supabaseAdmin.from('audit_logs').insert({
          action: 'integration_token_accessed',
          actor_id: user.id,
          resource_type: 'user_integrations',
          resource_id: integrationType,
          metadata: { accessed_at: new Date().toISOString() }
        });

        return new Response(
          JSON.stringify({ token: decryptedToken }),
          { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
        );
      }

      case 'revoke': {
        const { error: deleteError } = await supabaseAdmin
          .from('user_integrations')
          .update({ is_active: false, updated_at: new Date().toISOString() })
          .eq('user_id', user.id)
          .eq('integration_type', integrationType);

        if (deleteError) {
          return new Response(
            JSON.stringify({ error: 'Failed to revoke token' }),
            { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
          );
        }

        // Log the revocation
        await supabaseAdmin.from('audit_logs').insert({
          action: 'integration_token_revoked',
          actor_id: user.id,
          resource_type: 'user_integrations',
          resource_id: integrationType,
        });

        return new Response(
          JSON.stringify({ success: true, message: 'Token revoked' }),
          { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
        );
      }

      default:
        return new Response(
          JSON.stringify({ error: 'Invalid action. Use: store, retrieve, or revoke' }),
          { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
        );
    }
  } catch (error) {
    console.error('Integration token error:', error);
    return new Response(
      JSON.stringify({ error: 'Internal server error' }),
      { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );
  }
});
