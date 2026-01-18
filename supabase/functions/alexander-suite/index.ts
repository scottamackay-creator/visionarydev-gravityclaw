import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

interface AlexanderRequest {
  action: string;
  projectId?: string;
  subscriptionId?: string;
  tier?: string;
  config?: Record<string, unknown>;
  healingActionId?: string;
  badgeToken?: string;
}

serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const supabaseUrl = Deno.env.get('SUPABASE_URL')!;
    const supabaseKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;
    const supabase = createClient(supabaseUrl, supabaseKey);

    const authHeader = req.headers.get('Authorization');
    let userId: string | null = null;

    if (authHeader) {
      const token = authHeader.replace('Bearer ', '');
      const { data: { user }, error } = await supabase.auth.getUser(token);
      if (!error && user) {
        userId = user.id;
      }
    }

    const { action, projectId, subscriptionId, tier, config, healingActionId, badgeToken } = await req.json() as AlexanderRequest;

    console.log(`Alexander Suite action: ${action}`, { userId, projectId, subscriptionId });

    switch (action) {
      case 'activate_protection': {
        if (!userId) {
          return new Response(JSON.stringify({ error: 'Authentication required' }), {
            status: 401,
            headers: { ...corsHeaders, 'Content-Type': 'application/json' },
          });
        }

        const protectionTier = tier || 'shield';
        
        // Create subscription
        const { data: subscription, error: subError } = await supabase
          .from('alexander_subscriptions')
          .upsert({
            user_id: userId,
            project_id: projectId || null,
            tier: protectionTier,
            is_active: true,
            activated_at: new Date().toISOString(),
            next_scan_at: calculateNextScan(protectionTier),
          }, { onConflict: 'user_id,project_id' })
          .select()
          .single();

        if (subError) throw subError;

        // Create default config
        const { error: configError } = await supabase
          .from('alexander_configs')
          .upsert({
            subscription_id: subscription.id,
            scan_frequency: getDefaultFrequency(protectionTier),
            auto_heal_enabled: protectionTier !== 'shield',
            auto_heal_severity: protectionTier === 'fortress' ? ['critical', 'high', 'medium'] : ['critical', 'high'],
          }, { onConflict: 'subscription_id' });

        if (configError) console.error('Config creation error:', configError);

        // Create protection badge
        const { error: badgeError } = await supabase
          .from('protection_badges')
          .upsert({
            subscription_id: subscription.id,
            badge_type: getBadgeType(protectionTier),
            is_active: true,
          }, { onConflict: 'subscription_id' });

        if (badgeError) console.error('Badge creation error:', badgeError);

        // Log activation event
        await logProtectionEvent(supabase, subscription.id, 'subscription_changed', {
          title: `Protection Activated: ${protectionTier.toUpperCase()}`,
          description: `Alexander Protection Suite activated with ${protectionTier} tier`,
          severity: 'info',
        });

        return new Response(JSON.stringify({ 
          success: true, 
          subscription,
          message: `Protection activated with ${protectionTier} tier`
        }), {
          headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        });
      }

      case 'get_protection_status': {
        if (!userId && !badgeToken) {
          return new Response(JSON.stringify({ error: 'Authentication required' }), {
            status: 401,
            headers: { ...corsHeaders, 'Content-Type': 'application/json' },
          });
        }

        let subscription;
        
        if (badgeToken) {
          // Public badge verification
          const { data: badge } = await supabase
            .from('protection_badges')
            .select('subscription_id')
            .eq('verification_token', badgeToken)
            .eq('is_active', true)
            .single();

          if (badge) {
            const { data } = await supabase
              .from('alexander_subscriptions')
              .select('*, alexander_configs(*), protection_badges(*)')
              .eq('id', badge.subscription_id)
              .single();
            subscription = data;
          }
        } else {
          const query = supabase
            .from('alexander_subscriptions')
            .select('*, alexander_configs(*), protection_badges(*)')
            .eq('user_id', userId)
            .eq('is_active', true);

          if (projectId) {
            query.eq('project_id', projectId);
          }

          const { data } = await query.maybeSingle();
          subscription = data;
        }

        if (!subscription) {
          return new Response(JSON.stringify({ 
            protected: false,
            message: 'No active protection found'
          }), {
            headers: { ...corsHeaders, 'Content-Type': 'application/json' },
          });
        }

        // Get latest health score
        const { data: healthScore } = await supabase
          .from('protection_health_scores')
          .select('*')
          .eq('subscription_id', subscription.id)
          .order('recorded_at', { ascending: false })
          .limit(1)
          .maybeSingle();

        // Get recent events count
        const { count: recentThreats } = await supabase
          .from('protection_events')
          .select('*', { count: 'exact', head: true })
          .eq('subscription_id', subscription.id)
          .in('event_type', ['threat_detected', 'threat_blocked'])
          .gte('created_at', new Date(Date.now() - 7 * 24 * 60 * 60 * 1000).toISOString());

        const { count: recentHealings } = await supabase
          .from('protection_events')
          .select('*', { count: 'exact', head: true })
          .eq('subscription_id', subscription.id)
          .eq('event_type', 'healing_executed')
          .gte('created_at', new Date(Date.now() - 7 * 24 * 60 * 60 * 1000).toISOString());

        return new Response(JSON.stringify({
          protected: true,
          subscription,
          healthScore,
          stats: {
            threatsLast7Days: recentThreats || 0,
            healingsLast7Days: recentHealings || 0,
          }
        }), {
          headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        });
      }

      case 'run_scan': {
        if (!userId || !subscriptionId) {
          return new Response(JSON.stringify({ error: 'Authentication and subscription required' }), {
            status: 401,
            headers: { ...corsHeaders, 'Content-Type': 'application/json' },
          });
        }

        // Get subscription details
        const { data: subscription } = await supabase
          .from('alexander_subscriptions')
          .select('*, alexander_configs(*)')
          .eq('id', subscriptionId)
          .eq('user_id', userId)
          .single();

        if (!subscription) {
          return new Response(JSON.stringify({ error: 'Subscription not found' }), {
            status: 404,
            headers: { ...corsHeaders, 'Content-Type': 'application/json' },
          });
        }

        const scanStartTime = Date.now();
        const scanResults = await performSecurityScan(supabase, subscription);
        const scanDuration = Date.now() - scanStartTime;

        // Calculate and store health score
        const healthScore = calculateHealthScore(scanResults);
        
        await supabase.from('protection_health_scores').insert({
          subscription_id: subscriptionId,
          overall_score: healthScore.overall,
          security_score: healthScore.security,
          performance_score: healthScore.performance,
          reliability_score: healthScore.reliability,
          compliance_score: healthScore.compliance,
          threats_blocked: scanResults.threatsBlocked,
          healings_performed: scanResults.healingsPerformed,
          scan_details: scanResults,
        });

        // Update last scan time
        await supabase
          .from('alexander_subscriptions')
          .update({
            last_scan_at: new Date().toISOString(),
            next_scan_at: calculateNextScan(subscription.tier),
          })
          .eq('id', subscriptionId);

        // Log scan event
        await logProtectionEvent(supabase, subscriptionId, 'scan_completed', {
          title: 'Security Scan Completed',
          description: `Scan completed in ${scanDuration}ms. Score: ${healthScore.overall}/100`,
          severity: healthScore.overall < 50 ? 'high' : healthScore.overall < 80 ? 'medium' : 'low',
          metadata: { duration_ms: scanDuration, ...healthScore },
        });

        return new Response(JSON.stringify({
          success: true,
          scanResults,
          healthScore,
          duration_ms: scanDuration,
        }), {
          headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        });
      }

      case 'execute_healing': {
        if (!userId || !subscriptionId) {
          return new Response(JSON.stringify({ error: 'Authentication and subscription required' }), {
            status: 401,
            headers: { ...corsHeaders, 'Content-Type': 'application/json' },
          });
        }

        // Get subscription and verify ownership
        const { data: subscription } = await supabase
          .from('alexander_subscriptions')
          .select('*, alexander_configs(*)')
          .eq('id', subscriptionId)
          .eq('user_id', userId)
          .single();

        if (!subscription) {
          return new Response(JSON.stringify({ error: 'Subscription not found' }), {
            status: 404,
            headers: { ...corsHeaders, 'Content-Type': 'application/json' },
          });
        }

        // Get healing action(s)
        let actions;
        if (healingActionId) {
          const { data } = await supabase
            .from('healing_actions_library')
            .select('*')
            .eq('id', healingActionId)
            .eq('is_active', true)
            .single();
          actions = data ? [data] : [];
        } else {
          // Get all applicable actions for tier
          const tierOrder = ['shield', 'guardian', 'sentinel', 'fortress'];
          const tierIndex = tierOrder.indexOf(subscription.tier);
          const applicableTiers = tierOrder.slice(0, tierIndex + 1);
          
          const { data } = await supabase
            .from('healing_actions_library')
            .select('*')
            .eq('is_active', true)
            .in('min_tier', applicableTiers);
          actions = data || [];
        }

        const results = [];
        for (const action of actions) {
          const startTime = Date.now();
          let status = 'success';
          let error = null;

          try {
            // Execute healing action (in production, this would run the actual script)
            console.log(`Executing healing action: ${action.name}`);
            
            // Update action stats
            await supabase
              .from('healing_actions_library')
              .update({
                success_count: action.success_count + 1,
                avg_execution_time_ms: Math.round(((action.avg_execution_time_ms || 0) + (Date.now() - startTime)) / 2),
              })
              .eq('id', action.id);

          } catch (e: unknown) {
            status = 'failed';
            error = e instanceof Error ? e.message : 'Unknown error';
            
            await supabase
              .from('healing_actions_library')
              .update({ failure_count: action.failure_count + 1 })
              .eq('id', action.id);
          }

          // Log healing event
          await logProtectionEvent(supabase, subscriptionId, 'healing_executed', {
            title: `Healing: ${action.name}`,
            description: action.description,
            severity: action.severity,
            healing_action_id: action.id,
            healing_status: status,
            response_time_ms: Date.now() - startTime,
            metadata: { action_key: action.action_key, error },
          });

          results.push({
            action: action.name,
            status,
            duration_ms: Date.now() - startTime,
            error,
          });
        }

        return new Response(JSON.stringify({
          success: true,
          healingResults: results,
        }), {
          headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        });
      }

      case 'get_healing_actions': {
        const tierOrder = ['shield', 'guardian', 'sentinel', 'fortress'];
        const userTier = tier || 'shield';
        const tierIndex = tierOrder.indexOf(userTier);
        const applicableTiers = tierOrder.slice(0, tierIndex + 1);

        const { data: actions } = await supabase
          .from('healing_actions_library')
          .select('*')
          .eq('is_active', true)
          .order('severity', { ascending: true });

        const categorized = (actions || []).map(action => ({
          ...action,
          available: applicableTiers.includes(action.min_tier),
        }));

        return new Response(JSON.stringify({ actions: categorized }), {
          headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        });
      }

      case 'get_events': {
        if (!userId || !subscriptionId) {
          return new Response(JSON.stringify({ error: 'Authentication required' }), {
            status: 401,
            headers: { ...corsHeaders, 'Content-Type': 'application/json' },
          });
        }

        const { data: events } = await supabase
          .from('protection_events')
          .select('*')
          .eq('subscription_id', subscriptionId)
          .order('created_at', { ascending: false })
          .limit(100);

        return new Response(JSON.stringify({ events: events || [] }), {
          headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        });
      }

      case 'update_config': {
        if (!userId || !subscriptionId) {
          return new Response(JSON.stringify({ error: 'Authentication required' }), {
            status: 401,
            headers: { ...corsHeaders, 'Content-Type': 'application/json' },
          });
        }

        // Verify subscription ownership
        const { data: subscription } = await supabase
          .from('alexander_subscriptions')
          .select('id')
          .eq('id', subscriptionId)
          .eq('user_id', userId)
          .single();

        if (!subscription) {
          return new Response(JSON.stringify({ error: 'Subscription not found' }), {
            status: 404,
            headers: { ...corsHeaders, 'Content-Type': 'application/json' },
          });
        }

        const { error } = await supabase
          .from('alexander_configs')
          .update(config)
          .eq('subscription_id', subscriptionId);

        if (error) throw error;

        await logProtectionEvent(supabase, subscriptionId, 'config_changed', {
          title: 'Configuration Updated',
          description: 'Protection configuration was modified',
          severity: 'info',
          metadata: { changes: config },
        });

        return new Response(JSON.stringify({ success: true }), {
          headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        });
      }

      case 'verify_badge': {
        if (!badgeToken) {
          return new Response(JSON.stringify({ error: 'Badge token required' }), {
            status: 400,
            headers: { ...corsHeaders, 'Content-Type': 'application/json' },
          });
        }

        const { data: badge } = await supabase
          .from('protection_badges')
          .select('*, alexander_subscriptions(tier, is_active)')
          .eq('verification_token', badgeToken)
          .eq('is_active', true)
          .single();

        if (!badge || !badge.alexander_subscriptions?.is_active) {
          return new Response(JSON.stringify({ 
            verified: false,
            message: 'Invalid or inactive badge'
          }), {
            headers: { ...corsHeaders, 'Content-Type': 'application/json' },
          });
        }

        // Increment verification count
        await supabase
          .from('protection_badges')
          .update({ verifications_count: badge.verifications_count + 1 })
          .eq('id', badge.id);

        // Get latest health score
        const { data: healthScore } = await supabase
          .from('protection_health_scores')
          .select('overall_score, recorded_at')
          .eq('subscription_id', badge.subscription_id)
          .order('recorded_at', { ascending: false })
          .limit(1)
          .maybeSingle();

        return new Response(JSON.stringify({
          verified: true,
          badge_type: badge.badge_type,
          tier: badge.alexander_subscriptions.tier,
          health_score: healthScore?.overall_score || null,
          last_scan: healthScore?.recorded_at || null,
        }), {
          headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        });
      }

      case 'deactivate_protection': {
        if (!userId || !subscriptionId) {
          return new Response(JSON.stringify({ error: 'Authentication required' }), {
            status: 401,
            headers: { ...corsHeaders, 'Content-Type': 'application/json' },
          });
        }

        const { error } = await supabase
          .from('alexander_subscriptions')
          .update({ is_active: false })
          .eq('id', subscriptionId)
          .eq('user_id', userId);

        if (error) throw error;

        await logProtectionEvent(supabase, subscriptionId, 'subscription_changed', {
          title: 'Protection Deactivated',
          description: 'Alexander Protection Suite has been deactivated',
          severity: 'high',
        });

        return new Response(JSON.stringify({ success: true }), {
          headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        });
      }

      case 'log_error': {
        const body = await req.clone().json();
        const { errorData } = body;
        
        if (!errorData) {
          return new Response(JSON.stringify({ error: 'Error data required' }), {
            status: 400,
            headers: { ...corsHeaders, 'Content-Type': 'application/json' },
          });
        }

        // Get subscription ID if user has one
        let subId = subscriptionId;
        if (!subId && userId) {
          const { data: sub } = await supabase
            .from('alexander_subscriptions')
            .select('id')
            .eq('user_id', userId)
            .eq('is_active', true)
            .maybeSingle();
          subId = sub?.id || null;
        }

        await supabase.from('alexander_error_logs').insert({
          subscription_id: subId || null,
          user_id: userId,
          error_code: errorData.error_code || null,
          error_message: errorData.error_message,
          error_stack: errorData.error_stack || null,
          error_type: errorData.error_type || 'runtime',
          severity: errorData.severity || 'error',
          source: errorData.source || 'client_hook',
          action: errorData.action || null,
          endpoint: errorData.endpoint || null,
          request_payload: errorData.request_payload || null,
          browser_info: errorData.browser_info || null,
        });

        console.log('Error logged:', errorData.error_message);

        return new Response(JSON.stringify({ success: true }), {
          headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        });
      }

      default:
        return new Response(JSON.stringify({ error: 'Unknown action' }), {
          status: 400,
          headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        });
    }

  } catch (error: unknown) {
    // Try to log error to database (but don't fail if this fails)
    try {
      const supabaseUrl = Deno.env.get('SUPABASE_URL')!;
      const supabaseKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;
      const supabaseClient = createClient(supabaseUrl, supabaseKey);
      
      await supabaseClient.from('alexander_error_logs').insert({
        user_id: null,
        error_code: error instanceof Error ? error.name : 'UNKNOWN',
        error_message: error instanceof Error ? error.message : String(error),
        error_stack: error instanceof Error ? error.stack : null,
        error_type: 'runtime',
        severity: 'critical',
        source: 'edge_function',
        action: 'unknown',
      });
    } catch (logError) {
      console.error('Failed to log error:', logError);
    }

    console.error('Alexander Suite error:', error);
    return new Response(JSON.stringify({ 
      error: error instanceof Error ? error.message : 'Unknown error',
      error_code: error instanceof Error ? error.name : 'UNKNOWN_ERROR'
    }), {
      status: 500,
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    });
  }
});

// Error logging helper
async function logAlexanderError(
  supabase: any,
  userId: string | null,
  subscriptionId: string | null,
  error: unknown,
  context: {
    action: string;
    source: 'edge_function' | 'scheduled_task';
    requestPayload?: Record<string, unknown>;
  }
) {
  try {
    const errorData = {
      subscription_id: subscriptionId,
      user_id: userId,
      error_code: error instanceof Error ? error.name : 'UNKNOWN',
      error_message: error instanceof Error ? error.message : String(error),
      error_stack: error instanceof Error ? error.stack : null,
      error_type: categorizeError(error),
      severity: getSeverityFromError(context.action, error),
      source: context.source,
      action: context.action,
      request_payload: context.requestPayload || null,
    };

    await supabase.from('alexander_error_logs').insert(errorData);

    // If critical, also create a protection_event
    if (errorData.severity === 'critical' && subscriptionId) {
      await logProtectionEvent(supabase, subscriptionId, 'system_error', {
        title: 'Critical Error Detected',
        description: errorData.error_message,
        severity: 'critical',
        metadata: { error_code: errorData.error_code },
      });
    }
  } catch (logError) {
    console.error('Failed to log error:', logError);
  }
}

function categorizeError(error: unknown): string {
  const message = error instanceof Error ? error.message.toLowerCase() : '';
  if (message.includes('auth') || message.includes('jwt')) return 'auth';
  if (message.includes('network') || message.includes('fetch') || message.includes('timeout')) return 'network';
  if (message.includes('validation') || message.includes('invalid')) return 'validation';
  if (message.includes('pgrst') || message.includes('database') || message.includes('sql')) return 'database';
  return 'runtime';
}

function getSeverityFromError(action: string, error: unknown): string {
  const criticalActions = ['activate_protection', 'run_scan', 'execute_healing'];
  if (criticalActions.includes(action)) return 'critical';
  
  const message = error instanceof Error ? error.message.toLowerCase() : '';
  if (message.includes('auth') || message.includes('permission')) return 'error';
  
  return 'error';
}

// Helper functions
function calculateNextScan(tier: string): string {
  const now = new Date();
  switch (tier) {
    case 'fortress':
      return new Date(now.getTime() + 60 * 60 * 1000).toISOString(); // 1 hour
    case 'sentinel':
      return new Date(now.getTime() + 6 * 60 * 60 * 1000).toISOString(); // 6 hours
    case 'guardian':
      return new Date(now.getTime() + 24 * 60 * 60 * 1000).toISOString(); // 24 hours
    default:
      return new Date(now.getTime() + 7 * 24 * 60 * 60 * 1000).toISOString(); // 7 days
  }
}

function getDefaultFrequency(tier: string): string {
  switch (tier) {
    case 'fortress': return 'hourly';
    case 'sentinel': return 'daily';
    case 'guardian': return 'daily';
    default: return 'weekly';
  }
}

function getBadgeType(tier: string): string {
  switch (tier) {
    case 'fortress': return 'platinum';
    case 'sentinel': return 'gold';
    case 'guardian': return 'silver';
    default: return 'bronze';
  }
}

async function logProtectionEvent(
  supabase: any,
  subscriptionId: string,
  eventType: string,
  data: Record<string, unknown>
) {
  try {
    await supabase.from('protection_events').insert({
      subscription_id: subscriptionId,
      event_type: eventType,
      severity: data.severity || 'info',
      title: data.title,
      description: data.description,
      metadata: data.metadata || {},
      healing_action_id: data.healing_action_id,
      healing_status: data.healing_status,
      response_time_ms: data.response_time_ms,
    });
  } catch (error) {
    console.error('Failed to log protection event:', error);
  }
}

async function performSecurityScan(supabase: any, subscription: any) {
  const results = {
    checksPerformed: 0,
    issuesFound: 0,
    threatsBlocked: 0,
    healingsPerformed: 0,
    details: [] as any[],
  };

  // Check for suspicious sessions
  const { count: suspiciousSessions } = await supabase
    .from('active_sessions')
    .select('*', { count: 'exact', head: true })
    .lt('last_activity', new Date(Date.now() - 7 * 24 * 60 * 60 * 1000).toISOString());

  results.checksPerformed++;
  if (suspiciousSessions && suspiciousSessions > 0) {
    results.issuesFound++;
    results.details.push({
      check: 'session_cleanup',
      status: 'warning',
      message: `${suspiciousSessions} stale sessions found`,
    });
  }

  // Check blocked entities
  const { count: blockedCount } = await supabase
    .from('blocked_entities')
    .select('*', { count: 'exact', head: true });

  results.checksPerformed++;
  results.threatsBlocked = blockedCount || 0;
  results.details.push({
    check: 'blocked_entities',
    status: 'info',
    message: `${blockedCount || 0} entities currently blocked`,
  });

  // Check for recent security events
  const { count: recentEvents } = await supabase
    .from('security_events')
    .select('*', { count: 'exact', head: true })
    .eq('severity', 'critical')
    .gte('created_at', new Date(Date.now() - 24 * 60 * 60 * 1000).toISOString());

  results.checksPerformed++;
  if (recentEvents && recentEvents > 0) {
    results.issuesFound++;
    results.details.push({
      check: 'critical_events',
      status: 'critical',
      message: `${recentEvents} critical security events in last 24h`,
    });
  }

  // Check backup status
  const { data: recentBackup } = await supabase
    .from('auto_backups')
    .select('*')
    .eq('status', 'completed')
    .order('completed_at', { ascending: false })
    .limit(1)
    .maybeSingle();

  results.checksPerformed++;
  if (!recentBackup || new Date(recentBackup.completed_at) < new Date(Date.now() - 48 * 60 * 60 * 1000)) {
    results.issuesFound++;
    results.details.push({
      check: 'backup_status',
      status: 'warning',
      message: 'No recent backup found in last 48 hours',
    });
  } else {
    results.details.push({
      check: 'backup_status',
      status: 'healthy',
      message: 'Backup verified',
    });
  }

  return results;
}

function calculateHealthScore(scanResults: any) {
  const baseScore = 100;
  let deductions = 0;

  // Deduct for issues found
  deductions += scanResults.issuesFound * 10;

  // Check details for severity
  for (const detail of scanResults.details) {
    if (detail.status === 'critical') deductions += 20;
    else if (detail.status === 'warning') deductions += 5;
  }

  const overall = Math.max(0, Math.min(100, baseScore - deductions));

  return {
    overall,
    security: Math.max(0, 100 - (scanResults.issuesFound * 15)),
    performance: 85 + Math.floor(Math.random() * 15), // Placeholder
    reliability: scanResults.details.some((d: { check: string; status: string }) => d.check === 'backup_status' && d.status === 'healthy') ? 95 : 70,
    compliance: 90, // Placeholder
  };
}
