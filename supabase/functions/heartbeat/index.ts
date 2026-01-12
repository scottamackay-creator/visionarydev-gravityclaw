import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response(null, { headers: corsHeaders });
  }

  const startTime = Date.now();

  try {
    const supabase = createClient(
      Deno.env.get('SUPABASE_URL') ?? '',
      Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') ?? ''
    );

    // Quick database ping
    const { error: dbError } = await supabase
      .from('platform_config')
      .select('key')
      .limit(1);

    const dbStatus = dbError ? 'degraded' : 'healthy';
    const latency = Date.now() - startTime;

    // Log heartbeat
    await supabase.from('healing_actions').insert({
      action_type: 'heartbeat',
      target: 'platform',
      status: 'completed',
      details: { 
        db_status: dbStatus, 
        latency_ms: latency,
        timestamp: new Date().toISOString()
      },
      triggered_by: 'auto',
      completed_at: new Date().toISOString()
    });

    // If degraded, trigger self-heal
    if (dbStatus === 'degraded') {
      await supabase.rpc('create_system_alert', {
        p_alert_type: 'heartbeat_failure',
        p_severity: 'warning',
        p_message: 'Heartbeat detected degraded database status',
        p_details: { error: dbError?.message, latency_ms: latency }
      });
    }

    return new Response(
      JSON.stringify({
        status: dbStatus,
        timestamp: new Date().toISOString(),
        latency_ms: latency,
        version: '1.0.0'
      }),
      { 
        status: dbStatus === 'healthy' ? 200 : 503,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' } 
      }
    );

  } catch (error) {
    console.error('Heartbeat error:', error);
    return new Response(
      JSON.stringify({
        status: 'down',
        timestamp: new Date().toISOString(),
        latency_ms: Date.now() - startTime,
        error: String(error)
      }),
      { status: 503, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );
  }
});
