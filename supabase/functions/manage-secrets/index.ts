import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

// AES-256-GCM encryption using Web Crypto API
async function getEncryptionKey(): Promise<CryptoKey> {
  // Get master key from environment (should be set as Supabase secret)
  const masterKeyHex = Deno.env.get('SECRETS_ENCRYPTION_KEY');
  
  if (!masterKeyHex) {
    // Generate a deterministic key from service role key as fallback
    // In production, you should set SECRETS_ENCRYPTION_KEY as a proper secret
    const serviceRoleKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') ?? '';
    const encoder = new TextEncoder();
    const keyMaterial = await crypto.subtle.digest('SHA-256', encoder.encode(serviceRoleKey + 'secrets-encryption-salt'));
    
    return await crypto.subtle.importKey(
      'raw',
      keyMaterial,
      { name: 'AES-GCM' },
      false,
      ['encrypt', 'decrypt']
    );
  }
  
  // Convert hex string to bytes
  const keyBytes = new Uint8Array(masterKeyHex.match(/.{1,2}/g)!.map(byte => parseInt(byte, 16)));
  
  return await crypto.subtle.importKey(
    'raw',
    keyBytes,
    { name: 'AES-GCM' },
    false,
    ['encrypt', 'decrypt']
  );
}

async function encryptSecret(plaintext: string): Promise<string> {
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

async function decryptSecret(ciphertext: string): Promise<string> {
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
  // Handle CORS preflight
  if (req.method === 'OPTIONS') {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    // Get auth token from request
    const authHeader = req.headers.get('Authorization');
    if (!authHeader) {
      return new Response(
        JSON.stringify({ error: 'Authorization required' }),
        { status: 401, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    // Create Supabase client with user's auth
    const supabaseUrl = Deno.env.get('SUPABASE_URL') ?? '';
    const supabaseAnonKey = Deno.env.get('SUPABASE_ANON_KEY') ?? '';
    
    const supabaseClient = createClient(supabaseUrl, supabaseAnonKey, {
      global: { headers: { Authorization: authHeader } }
    });

    // Verify user
    const { data: { user }, error: authError } = await supabaseClient.auth.getUser();
    if (authError || !user) {
      return new Response(
        JSON.stringify({ error: 'Invalid auth token' }),
        { status: 401, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    const { action, projectId, key, value, description, secretId } = await req.json();

    // Verify user owns the project
    const { data: project, error: projectError } = await supabaseClient
      .from('projects')
      .select('id, user_id')
      .eq('id', projectId)
      .single();

    if (projectError || !project || project.user_id !== user.id) {
      return new Response(
        JSON.stringify({ error: 'Project not found or access denied' }),
        { status: 403, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    // Service role client for actual database operations
    const serviceRoleKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') ?? '';
    const supabaseAdmin = createClient(supabaseUrl, serviceRoleKey);

    switch (action) {
      case 'create': {
        if (!key || !value) {
          return new Response(
            JSON.stringify({ error: 'Key and value are required' }),
            { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
          );
        }

        // Validate key format
        const sanitizedKey = key.toUpperCase().replace(/[^A-Z0-9_]/g, '_');
        
        // Encrypt the value server-side
        const encryptedValue = await encryptSecret(value);

        const { data, error } = await supabaseAdmin
          .from('project_secrets')
          .insert({
            project_id: projectId,
            key: sanitizedKey,
            encrypted_value: encryptedValue,
            description: description || null
          })
          .select('id, project_id, key, description, created_at, updated_at')
          .single();

        if (error) {
          console.error('Error creating secret:', error);
          return new Response(
            JSON.stringify({ error: 'Failed to create secret' }),
            { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
          );
        }

        // Log the action
        await supabaseAdmin.from('audit_logs').insert({
          action: 'secret_created',
          actor_id: user.id,
          resource_type: 'project_secret',
          resource_id: data.id,
          metadata: { project_id: projectId, key: sanitizedKey }
        });

        return new Response(
          JSON.stringify({ success: true, secret: data }),
          { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
        );
      }

      case 'delete': {
        if (!secretId) {
          return new Response(
            JSON.stringify({ error: 'Secret ID is required' }),
            { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
          );
        }

        // Verify the secret belongs to the project
        const { data: secret } = await supabaseAdmin
          .from('project_secrets')
          .select('id, key, project_id')
          .eq('id', secretId)
          .eq('project_id', projectId)
          .single();

        if (!secret) {
          return new Response(
            JSON.stringify({ error: 'Secret not found' }),
            { status: 404, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
          );
        }

        const { error } = await supabaseAdmin
          .from('project_secrets')
          .delete()
          .eq('id', secretId);

        if (error) {
          console.error('Error deleting secret:', error);
          return new Response(
            JSON.stringify({ error: 'Failed to delete secret' }),
            { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
          );
        }

        // Log the action
        await supabaseAdmin.from('audit_logs').insert({
          action: 'secret_deleted',
          actor_id: user.id,
          resource_type: 'project_secret',
          resource_id: secretId,
          metadata: { project_id: projectId, key: secret.key }
        });

        return new Response(
          JSON.stringify({ success: true }),
          { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
        );
      }

      case 'list': {
        const { data, error } = await supabaseAdmin
          .from('project_secrets')
          .select('id, project_id, key, description, created_at, updated_at')
          .eq('project_id', projectId)
          .order('key');

        if (error) {
          console.error('Error listing secrets:', error);
          return new Response(
            JSON.stringify({ error: 'Failed to list secrets' }),
            { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
          );
        }

        return new Response(
          JSON.stringify({ secrets: data }),
          { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
        );
      }

      default:
        return new Response(
          JSON.stringify({ error: 'Invalid action' }),
          { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
        );
    }
  } catch (error) {
    console.error('Manage secrets error:', error);
    return new Response(
      JSON.stringify({ error: 'Internal server error' }),
      { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );
  }
});
