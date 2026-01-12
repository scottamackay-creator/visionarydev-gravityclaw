import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";
import { checkRateLimit, getClientIP, rateLimitResponse } from "../_shared/rate-limiter.ts";

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

// Simple hash function for token comparison
async function hashPassphrase(passphrase: string): Promise<string> {
  const encoder = new TextEncoder();
  const data = encoder.encode(passphrase);
  const hashBuffer = await crypto.subtle.digest('SHA-256', data);
  const hashArray = Array.from(new Uint8Array(hashBuffer));
  return hashArray.map(b => b.toString(16).padStart(2, '0')).join('');
}

serve(async (req) => {
  // Handle CORS preflight
  if (req.method === 'OPTIONS') {
    return new Response(null, { headers: corsHeaders });
  }

  // Strict rate limiting for brute force protection
  const clientIP = getClientIP(req);
  const rateCheck = await checkRateLimit(clientIP, 'emergency-auth', 'free', false);
  if (!rateCheck.allowed) {
    console.log(`Rate limit exceeded for emergency auth from IP: ${clientIP}`);
    return rateLimitResponse(rateCheck);
  }

  try {
    const { passphrase } = await req.json();

    if (!passphrase || typeof passphrase !== 'string') {
      return new Response(
        JSON.stringify({ success: false, error: 'Passphrase required' }),
        { headers: { ...corsHeaders, 'Content-Type': 'application/json' }, status: 400 }
      );
    }

    // Create Supabase client with service role
    const supabase = createClient(
      Deno.env.get('SUPABASE_URL') ?? '',
      Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') ?? ''
    );

    // Hash the provided passphrase
    const tokenHash = await hashPassphrase(passphrase);

    // Check for valid token
    const { data: token, error: tokenError } = await supabase
      .from('admin_emergency_tokens')
      .select('*')
      .eq('token_hash', tokenHash)
      .gt('expires_at', new Date().toISOString())
      .is('used_at', null)
      .single();

    if (tokenError || !token) {
      // Log failed attempt
      await supabase.from('security_events').insert({
        event_type: 'access_violation',
        severity: 'high',
        details: {
          action: 'emergency_auth_failed',
          source: 'secret_vault',
          ip: req.headers.get('x-forwarded-for') || 'unknown',
        },
      });

      return new Response(
        JSON.stringify({ success: false, error: 'Invalid or expired passphrase' }),
        { headers: { ...corsHeaders, 'Content-Type': 'application/json' }, status: 401 }
      );
    }

    // Check IP binding if set
    const clientIP = req.headers.get('x-forwarded-for')?.split(',')[0]?.trim() || 'unknown';
    if (token.bound_ip && token.bound_ip !== clientIP) {
      return new Response(
        JSON.stringify({ success: false, error: 'Access denied from this location' }),
        { headers: { ...corsHeaders, 'Content-Type': 'application/json' }, status: 403 }
      );
    }

    // Mark token as used if single-use
    if (token.is_single_use) {
      await supabase
        .from('admin_emergency_tokens')
        .update({ used_at: new Date().toISOString() })
        .eq('id', token.id);
    }

    // Generate session token (valid for 1 hour)
    const sessionExpiry = new Date(Date.now() + 60 * 60 * 1000);
    const sessionToken = crypto.randomUUID();

    // Log successful access
    await supabase.from('security_events').insert({
      event_type: 'auth_anomaly',
      severity: 'medium',
      user_id: token.admin_id,
      details: {
        action: 'emergency_auth_success',
        source: 'secret_vault',
        ip: clientIP,
        token_description: token.description,
      },
    });

    return new Response(
      JSON.stringify({
        success: true,
        adminId: token.admin_id,
        token: sessionToken,
        expiresAt: sessionExpiry.toISOString(),
      }),
      { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );
  } catch (err) {
    console.error('Emergency auth error:', err);
    return new Response(
      JSON.stringify({ success: false, error: 'Authentication failed' }),
      { headers: { ...corsHeaders, 'Content-Type': 'application/json' }, status: 500 }
    );
  }
});
