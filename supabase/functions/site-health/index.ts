import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

interface HealthCheckResult {
  status: 'healthy' | 'degraded' | 'down';
  checks: {
    database: { status: boolean; latency?: number; error?: string };
    storage: { status: boolean; latency?: number; error?: string };
    auth: { status: boolean; latency?: number; error?: string };
  };
  timestamp: string;
  details: Record<string, unknown>;
}

serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response(null, { headers: corsHeaders });
  }

  const startTime = Date.now();
  const result: HealthCheckResult = {
    status: 'healthy',
    checks: {
      database: { status: false },
      storage: { status: false },
      auth: { status: false },
    },
    timestamp: new Date().toISOString(),
    details: {},
  };

  try {
    const supabase = createClient(
      Deno.env.get('SUPABASE_URL') ?? '',
      Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') ?? ''
    );

    // Check database connectivity
    const dbStart = Date.now();
    try {
      const { error } = await supabase
        .from('profiles')
        .select('id')
        .limit(1);
      
      result.checks.database = {
        status: !error,
        latency: Date.now() - dbStart,
        error: error?.message,
      };
    } catch (err) {
      result.checks.database = {
        status: false,
        latency: Date.now() - dbStart,
        error: err instanceof Error ? err.message : 'Unknown error',
      };
    }

    // Check storage connectivity
    const storageStart = Date.now();
    try {
      const { error } = await supabase.storage
        .from('published-projects')
        .list('', { limit: 1 });
      
      result.checks.storage = {
        status: !error,
        latency: Date.now() - storageStart,
        error: error?.message,
      };
    } catch (err) {
      result.checks.storage = {
        status: false,
        latency: Date.now() - storageStart,
        error: err instanceof Error ? err.message : 'Unknown error',
      };
    }

    // Check auth service - verify auth.users table is accessible
    const authStart = Date.now();
    try {
      // Use admin API to verify auth service is responding
      const { data: { users }, error } = await supabase.auth.admin.listUsers({ perPage: 1 });
      
      result.checks.auth = {
        status: !error,
        latency: Date.now() - authStart,
        error: error?.message,
      };
    } catch (err) {
      result.checks.auth = {
        status: false,
        latency: Date.now() - authStart,
        error: err instanceof Error ? err.message : 'Unknown error',
      };
    }

    // Determine overall status
    const allChecks = Object.values(result.checks);
    const passedChecks = allChecks.filter(c => c.status).length;
    
    if (passedChecks === allChecks.length) {
      result.status = 'healthy';
    } else if (passedChecks > 0) {
      result.status = 'degraded';
    } else {
      result.status = 'down';
    }

    // Add additional details
    result.details = {
      totalLatency: Date.now() - startTime,
      checksRun: allChecks.length,
      checksPassed: passedChecks,
      environment: Deno.env.get('SUPABASE_URL')?.includes('localhost') ? 'local' : 'production',
    };

    // Get recent security events if table exists
    try {
      const { count: recentErrors } = await supabase
        .from('security_events')
        .select('*', { count: 'exact', head: true })
        .gte('created_at', new Date(Date.now() - 60 * 60 * 1000).toISOString())
        .in('severity', ['high', 'critical']);
      result.details.recentSecurityEvents = recentErrors || 0;
    } catch {
      result.details.recentSecurityEvents = 0;
    }

    return new Response(
      JSON.stringify(result),
      { 
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        status: result.status === 'down' ? 503 : 200,
      }
    );
  } catch (err) {
    console.error('Health check failed:', err);
    return new Response(
      JSON.stringify({
        status: 'down',
        checks: result.checks,
        timestamp: new Date().toISOString(),
        details: {
          error: err instanceof Error ? err.message : 'Unknown error',
          totalLatency: Date.now() - startTime,
        },
      }),
      { headers: { ...corsHeaders, 'Content-Type': 'application/json' }, status: 503 }
    );
  }
});
