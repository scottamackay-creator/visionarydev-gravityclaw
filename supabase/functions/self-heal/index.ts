import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

interface HealthCheck {
  name: string;
  status: 'healthy' | 'degraded' | 'down';
  latency_ms: number;
  error?: string;
}

interface HealingResult {
  action: string;
  success: boolean;
  records_affected: number;
  error?: string;
}

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const supabase = createClient(
      Deno.env.get('SUPABASE_URL') ?? '',
      Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') ?? ''
    );

    const { action } = await req.json().catch(() => ({ action: 'full' }));

    const healthChecks: HealthCheck[] = [];
    const healingResults: HealingResult[] = [];

    // 1. Database health check
    const dbStart = Date.now();
    try {
      const { error } = await supabase.from('profiles').select('id').limit(1);
      healthChecks.push({
        name: 'database',
        status: error ? 'degraded' : 'healthy',
        latency_ms: Date.now() - dbStart,
        error: error?.message
      });
    } catch (e) {
      healthChecks.push({
        name: 'database',
        status: 'down',
        latency_ms: Date.now() - dbStart,
        error: String(e)
      });
    }

    // 2. Storage health check
    const storageStart = Date.now();
    try {
      const { error } = await supabase.storage.listBuckets();
      healthChecks.push({
        name: 'storage',
        status: error ? 'degraded' : 'healthy',
        latency_ms: Date.now() - storageStart,
        error: error?.message
      });
    } catch (e) {
      healthChecks.push({
        name: 'storage',
        status: 'down',
        latency_ms: Date.now() - storageStart,
        error: String(e)
      });
    }

    // 3. Auth health check
    const authStart = Date.now();
    try {
      const { data: { users }, error } = await supabase.auth.admin.listUsers({ page: 1, perPage: 1 });
      healthChecks.push({
        name: 'auth',
        status: error ? 'degraded' : 'healthy',
        latency_ms: Date.now() - authStart,
        error: error?.message
      });
    } catch (e) {
      healthChecks.push({
        name: 'auth',
        status: 'down',
        latency_ms: Date.now() - authStart,
        error: String(e)
      });
    }

    // Run healing actions if requested
    if (action === 'full' || action === 'heal') {
      // Repair orphaned records
      try {
        const { data: orphanCount, error } = await supabase.rpc('repair_orphaned_records');
        healingResults.push({
          action: 'repair_orphaned_records',
          success: !error,
          records_affected: orphanCount || 0,
          error: error?.message
        });
      } catch (e) {
        healingResults.push({
          action: 'repair_orphaned_records',
          success: false,
          records_affected: 0,
          error: String(e)
        });
      }

      // Vacuum stale sessions
      try {
        const { data: sessionCount, error } = await supabase.rpc('vacuum_stale_sessions');
        healingResults.push({
          action: 'vacuum_stale_sessions',
          success: !error,
          records_affected: sessionCount || 0,
          error: error?.message
        });
      } catch (e) {
        healingResults.push({
          action: 'vacuum_stale_sessions',
          success: false,
          records_affected: 0,
          error: String(e)
        });
      }

      // Reset stuck deployments
      try {
        const { data: deployCount, error } = await supabase.rpc('reset_stuck_deployments');
        healingResults.push({
          action: 'reset_stuck_deployments',
          success: !error,
          records_affected: deployCount || 0,
          error: error?.message
        });
      } catch (e) {
        healingResults.push({
          action: 'reset_stuck_deployments',
          success: false,
          records_affected: 0,
          error: String(e)
        });
      }

      // Recalculate credit balances
      try {
        const { data: creditCount, error } = await supabase.rpc('recalculate_credit_balances');
        healingResults.push({
          action: 'recalculate_credit_balances',
          success: !error,
          records_affected: creditCount || 0,
          error: error?.message
        });
      } catch (e) {
        healingResults.push({
          action: 'recalculate_credit_balances',
          success: false,
          records_affected: 0,
          error: String(e)
        });
      }
    }

    // Calculate overall status
    const overallStatus = healthChecks.some(h => h.status === 'down') 
      ? 'down' 
      : healthChecks.some(h => h.status === 'degraded') 
        ? 'degraded' 
        : 'healthy';

    // Create alert if degraded or down
    if (overallStatus !== 'healthy') {
      await supabase.rpc('create_system_alert', {
        p_alert_type: 'health_check',
        p_severity: overallStatus === 'down' ? 'critical' : 'warning',
        p_message: `System health check: ${overallStatus}`,
        p_details: { health_checks: healthChecks }
      });
    }

    return new Response(
      JSON.stringify({
        status: overallStatus,
        timestamp: new Date().toISOString(),
        health_checks: healthChecks,
        healing_results: healingResults,
        total_latency_ms: healthChecks.reduce((sum, h) => sum + h.latency_ms, 0)
      }),
      { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );

  } catch (error) {
    console.error('Self-heal error:', error);
    return new Response(
      JSON.stringify({ error: 'Self-heal failed', details: String(error) }),
      { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );
  }
});
