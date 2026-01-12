import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

interface SecurityFinding {
  type: string;
  severity: 'info' | 'warning' | 'critical';
  message: string;
  details?: Record<string, any>;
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

    const findings: SecurityFinding[] = [];
    const scanStartTime = new Date();

    // Create scan record
    const { data: scan, error: scanError } = await supabase
      .from('security_scans')
      .insert({
        scan_type: 'scheduled',
        status: 'running',
        triggered_by: 'system'
      })
      .select()
      .single();

    if (scanError) {
      throw new Error(`Failed to create scan record: ${scanError.message}`);
    }

    // 1. Check for brute force attempts (5+ failed logins in 1 hour)
    const oneHourAgo = new Date(Date.now() - 60 * 60 * 1000).toISOString();
    const { data: bruteForceAttempts } = await supabase
      .from('security_events')
      .select('source_ip, count')
      .eq('event_type', 'brute_force')
      .gte('created_at', oneHourAgo);

    if (bruteForceAttempts && bruteForceAttempts.length > 0) {
      findings.push({
        type: 'brute_force',
        severity: 'warning',
        message: `${bruteForceAttempts.length} potential brute force sources detected`,
        details: { sources: bruteForceAttempts.slice(0, 10) }
      });
    }

    // 2. Check for suspicious rate limit hits
    const { data: rateLimitHits } = await supabase
      .from('rate_limits')
      .select('identifier, endpoint, blocked_until')
      .not('blocked_until', 'is', null)
      .gt('blocked_until', new Date().toISOString());

    if (rateLimitHits && rateLimitHits.length > 5) {
      findings.push({
        type: 'rate_limit_abuse',
        severity: 'warning',
        message: `${rateLimitHits.length} entities currently rate-limited`,
        details: { blocked_entities: rateLimitHits.slice(0, 10) }
      });
    }

    // 3. Check for mass data changes (suspicious bulk operations)
    const { data: recentChanges } = await supabase
      .from('control_room_changes')
      .select('admin_id, change_type, created_at')
      .gte('created_at', oneHourAgo);

    const changesByAdmin: Record<string, number> = {};
    recentChanges?.forEach(change => {
      changesByAdmin[change.admin_id] = (changesByAdmin[change.admin_id] || 0) + 1;
    });

    Object.entries(changesByAdmin).forEach(([adminId, count]) => {
      if (count > 50) {
        findings.push({
          type: 'mass_changes',
          severity: 'warning',
          message: `Admin ${adminId.slice(0, 8)}... made ${count} changes in the last hour`,
          details: { admin_id: adminId, change_count: count }
        });
      }
    });

    // 4. Check for unresolved critical security events
    const { data: unresolvedCritical } = await supabase
      .from('security_events')
      .select('id, event_type, created_at')
      .eq('severity', 'critical')
      .eq('resolved', false)
      .order('created_at', { ascending: false })
      .limit(10);

    if (unresolvedCritical && unresolvedCritical.length > 0) {
      findings.push({
        type: 'unresolved_critical',
        severity: 'critical',
        message: `${unresolvedCritical.length} unresolved critical security events`,
        details: { events: unresolvedCritical }
      });
    }

    // 5. Check for expired blocked entities that should be cleaned up
    const { data: expiredBlocks } = await supabase
      .from('blocked_entities')
      .select('id')
      .lt('expires_at', new Date().toISOString());

    if (expiredBlocks && expiredBlocks.length > 0) {
      // Clean up expired blocks
      await supabase
        .from('blocked_entities')
        .delete()
        .lt('expires_at', new Date().toISOString());

      findings.push({
        type: 'cleanup',
        severity: 'info',
        message: `Cleaned up ${expiredBlocks.length} expired block entries`
      });
    }

    // 6. Check for anomalous login patterns
    const { data: recentLogins } = await supabase
      .from('audit_logs')
      .select('actor_id, actor_ip, created_at')
      .eq('action', 'login')
      .gte('created_at', oneHourAgo);

    const loginsByIp: Record<string, Set<string>> = {};
    recentLogins?.forEach(login => {
      if (login.actor_ip) {
        if (!loginsByIp[login.actor_ip]) {
          loginsByIp[login.actor_ip] = new Set();
        }
        if (login.actor_id) {
          loginsByIp[login.actor_ip].add(login.actor_id);
        }
      }
    });

    Object.entries(loginsByIp).forEach(([ip, users]) => {
      if (users.size > 5) {
        findings.push({
          type: 'credential_sharing',
          severity: 'warning',
          message: `IP ${ip} associated with ${users.size} different accounts`,
          details: { ip, account_count: users.size }
        });
      }
    });

    // Calculate severity summary
    const criticalCount = findings.filter(f => f.severity === 'critical').length;
    const warningCount = findings.filter(f => f.severity === 'warning').length;

    // Update scan record
    await supabase
      .from('security_scans')
      .update({
        status: 'completed',
        completed_at: new Date().toISOString(),
        findings_count: findings.length,
        summary: `${criticalCount} critical, ${warningCount} warnings, ${findings.length - criticalCount - warningCount} info`
      })
      .eq('id', scan.id);

    // Create alerts for critical findings
    for (const finding of findings.filter(f => f.severity === 'critical')) {
      await supabase.rpc('create_system_alert', {
        p_alert_type: finding.type,
        p_severity: 'critical',
        p_message: finding.message,
        p_details: finding.details
      });
    }

    // Log audit
    await supabase.rpc('log_audit', {
      p_action: 'security_scan_completed',
      p_resource_type: 'security_scan',
      p_resource_id: scan.id,
      p_metadata: { 
        findings_count: findings.length,
        duration_ms: Date.now() - scanStartTime.getTime()
      }
    });

    return new Response(
      JSON.stringify({
        success: true,
        scan_id: scan.id,
        findings_count: findings.length,
        findings,
        summary: {
          critical: criticalCount,
          warning: warningCount,
          info: findings.length - criticalCount - warningCount
        },
        duration_ms: Date.now() - scanStartTime.getTime()
      }),
      { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );

  } catch (error) {
    console.error('Security scan error:', error);
    return new Response(
      JSON.stringify({ error: 'Security scan failed', details: String(error) }),
      { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );
  }
});
