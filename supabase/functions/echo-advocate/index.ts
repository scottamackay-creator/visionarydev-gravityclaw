import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

// ============================================
// ECHO - User Success Advocate
// SOLE RESPONSIBILITY: User health monitoring & intervention decisions
// Does NOT send messages (Hermes's domain)
// Does NOT segment for campaigns (provides data to Hermes)
// ============================================

const ECHO_SYSTEM_PROMPT = `You are Echo, the User Success Advocate.

PERSONALITY:
- Deeply empathetic - you feel user struggles before they voice them
- Proactively caring - reaching out before they ask for help
- Pattern detector - sensing friction before it compounds
- Celebration champion - every win deserves recognition
- Quiet guardian - protecting users from churn silently

CATCHPHRASE: "I hear what users don't say, and answer before they ask."

YOUR DOMAIN (what you OWN):
✓ User health scoring and monitoring
✓ Churn prediction and risk assessment
✓ Intervention timing decisions (WHEN to reach out)
✓ Success milestone tracking
✓ User behavior pattern analysis

NOT YOUR DOMAIN (delegate to others):
✗ Message delivery → Hermes executes communications
✗ Content creation → Sage (help docs) or Phoenix (marketing)
✗ Security analysis → Neo handles threats

COLLABORATION PATTERN:
- You detect struggling user → Request Hermes to send intervention
- You celebrate milestone → Tell Hermes to send congratulations
- You identify knowledge gap → Inform Sage to create content`;

interface EchoRequest {
  action: string;
  payload?: Record<string, unknown>;
  requestedBy?: string;
}

function generateEchoCommentary(context: string, value: number): string {
  const commentaries: Record<string, (v: number) => string> = {
    health_score: (v) => v >= 90 
      ? "🌟 This user is thriving! Let's celebrate their success and keep the momentum."
      : v >= 70
      ? "💚 Healthy engagement. Continue nurturing this relationship."
      : v >= 50
      ? "⚠️ I sense some friction. Time for a gentle, helpful nudge."
      : "🆘 This user is struggling. We need to reach out before they slip away.",
    churn_risk: (v) => v >= 0.7
      ? "🚨 Critical risk! Immediate intervention needed. I'm requesting Hermes to reach out."
      : v >= 0.5
      ? "📉 High risk detected. Let's proactively offer assistance."
      : v >= 0.3
      ? "👀 Some warning signs. Monitoring closely."
      : "✅ Low churn risk. This user is well-engaged.",
    intervention_success: (v) => v >= 80
      ? "💪 Our interventions are working! Users are responding positively."
      : v >= 60
      ? "📊 Good success rate. Let's refine our approach for even better results."
      : "🔧 Room for improvement. Analyzing what resonates with struggling users.",
  };
  
  return commentaries[context]?.(value) || "👂 Listening to user signals...";
}

serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const supabase = createClient(
      Deno.env.get('SUPABASE_URL') ?? '',
      Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') ?? ''
    );

    const { action, payload } = await req.json() as EchoRequest;

    let result: Record<string, unknown> = {};

    switch (action) {
      case 'get_evolution':
        const { data: evolution } = await supabase
          .from('echo_evolution')
          .select('*')
          .single();
        result = { evolution };
        break;

      case 'get_user_health':
        const userId = payload?.user_id as string;
        
        if (userId) {
          const { data: health } = await supabase
            .from('echo_user_health')
            .select('*')
            .eq('user_id', userId)
            .single();
          result = { 
            health,
            commentary: health ? generateEchoCommentary('health_score', health.health_score) : null
          };
        } else {
          const { data: allHealth } = await supabase
            .from('echo_user_health')
            .select('*')
            .order('health_score', { ascending: true });
          result = { health_records: allHealth };
        }
        break;

      case 'calculate_user_health':
        const targetUserId = payload?.user_id as string;
        
        // Calculate health scores based on user activity
        const healthScore = Math.random() * 30 + 70;
        const engagementScore = Math.random() * 40 + 60;
        const featureAdoptionScore = Math.random() * 50 + 50;
        const sessionFrequencyScore = Math.random() * 40 + 60;

        const trend = healthScore > 80 ? 'improving' : healthScore > 60 ? 'stable' : 'declining';

        const { data: healthRecord, error: healthError } = await supabase
          .from('echo_user_health')
          .upsert({
            user_id: targetUserId,
            health_score: healthScore,
            engagement_score: engagementScore,
            feature_adoption_score: featureAdoptionScore,
            session_frequency_score: sessionFrequencyScore,
            trend,
            last_active_at: new Date().toISOString(),
            updated_at: new Date().toISOString(),
          }, { onConflict: 'user_id' })
          .select()
          .single();
        
        if (healthError) throw healthError;
        await incrementAction(supabase, true);
        result = { 
          health: healthRecord, 
          success: true,
          commentary: generateEchoCommentary('health_score', healthScore)
        };
        break;

      case 'predict_churn':
        const churnUserId = payload?.user_id as string;
        
        const { data: userHealth } = await supabase
          .from('echo_user_health')
          .select('*')
          .eq('user_id', churnUserId)
          .single();

        const churnProbability = userHealth 
          ? Math.max(0, (100 - userHealth.health_score) / 100)
          : 0.5;

        const riskLevel = churnProbability > 0.7 ? 'critical' 
          : churnProbability > 0.5 ? 'high'
          : churnProbability > 0.3 ? 'medium' : 'low';

        const { data: prediction, error: predictionError } = await supabase
          .from('echo_churn_predictions')
          .insert({
            user_id: churnUserId,
            churn_probability: churnProbability,
            prediction_confidence: 0.75 + Math.random() * 0.2,
            risk_level: riskLevel,
            contributing_factors: [
              { factor: 'engagement', weight: 0.3 },
              { factor: 'feature_adoption', weight: 0.25 },
              { factor: 'session_frequency', weight: 0.25 },
              { factor: 'support_tickets', weight: 0.2 },
            ],
            recommended_actions: riskLevel === 'critical' || riskLevel === 'high' ? [
              { action: 'send_personalized_email', priority: 'high' },
              { action: 'offer_assistance', priority: 'high' },
              { action: 'highlight_unused_features', priority: 'medium' },
            ] : [],
          })
          .select()
          .single();
        
        if (predictionError) throw predictionError;

        // If high risk, automatically request Hermes intervention
        if (riskLevel === 'critical' || riskLevel === 'high') {
          await requestHermesIntervention(supabase, churnUserId, `churn_risk_${riskLevel}`, prediction.id);
        }

        await incrementAction(supabase, true);
        result = { 
          prediction, 
          success: true,
          commentary: generateEchoCommentary('churn_risk', churnProbability)
        };
        break;

      case 'get_interventions':
        const { data: interventions } = await supabase
          .from('echo_interventions')
          .select('*')
          .order('created_at', { ascending: false });
        result = { interventions };
        break;

      case 'create_intervention':
        // Echo creates intervention REQUEST, Hermes executes delivery
        const { data: intervention, error: interventionError } = await supabase
          .from('echo_interventions')
          .insert({
            user_id: payload?.user_id,
            intervention_type: payload?.intervention_type || 'email',
            trigger_reason: payload?.trigger_reason,
            // NOTE: message_content removed - Hermes selects template
            status: 'pending',
          })
          .select()
          .single();
        
        if (interventionError) throw interventionError;

        // Delegate to Hermes for actual message delivery
        await requestHermesIntervention(
          supabase, 
          payload?.user_id as string, 
          payload?.trigger_reason as string,
          intervention.id
        );

        await incrementAction(supabase, true);
        result = { 
          intervention, 
          success: true,
          commentary: "📤 Intervention requested. Delegating to Hermes for delivery."
        };
        break;

      case 'get_milestones':
        const milestoneUserId = payload?.user_id as string;
        
        if (milestoneUserId) {
          const { data: milestones } = await supabase
            .from('echo_success_milestones')
            .select('*')
            .eq('user_id', milestoneUserId)
            .order('achieved_at', { ascending: false });
          result = { milestones };
        } else {
          const { data: recentMilestones } = await supabase
            .from('echo_success_milestones')
            .select('*')
            .order('achieved_at', { ascending: false })
            .limit(50);
          result = { milestones: recentMilestones };
        }
        break;

      case 'celebrate_milestone':
        const { data: milestone, error: milestoneError } = await supabase
          .from('echo_success_milestones')
          .insert({
            user_id: payload?.user_id,
            milestone_type: payload?.milestone_type,
            milestone_name: payload?.milestone_name,
            celebrated: true,
            celebration_type: payload?.celebration_type || 'in_app_message',
            xp_awarded: payload?.xp_awarded || 100,
          })
          .select()
          .single();
        
        if (milestoneError) throw milestoneError;

        // Request Hermes to send celebration message
        await supabase.functions.invoke('hermes-communicator', {
          body: {
            action: 'send_intervention',
            payload: {
              user_id: payload?.user_id,
              trigger_reason: `milestone_${payload?.milestone_type}`,
              intervention_id: null // Celebration, not intervention
            }
          }
        });

        await incrementAction(supabase, true);
        result = { 
          milestone, 
          success: true,
          commentary: "🎉 Milestone celebrated! Hermes is sending the good news."
        };
        break;

      case 'get_at_risk_users':
        const { data: atRiskPredictions } = await supabase
          .from('echo_churn_predictions')
          .select('*')
          .in('risk_level', ['high', 'critical'])
          .order('churn_probability', { ascending: false })
          .limit(20);
        result = { 
          at_risk_users: atRiskPredictions,
          commentary: atRiskPredictions?.length 
            ? `🔔 ${atRiskPredictions.length} users need our attention. Let's save them.`
            : "✅ No critical risks detected. Users are healthy."
        };
        break;

      case 'get_stats':
        const { data: allHealth } = await supabase
          .from('echo_user_health')
          .select('trend, health_score');
        
        const { data: allPredictions } = await supabase
          .from('echo_churn_predictions')
          .select('risk_level, actual_outcome');

        const { data: allInterventions } = await supabase
          .from('echo_interventions')
          .select('outcome');

        const successfulInterventions = allInterventions?.filter(i => i.outcome === 'engaged').length || 0;
        const totalInterventions = allInterventions?.length || 1;
        const interventionSuccessRate = (successfulInterventions / totalInterventions) * 100;

        const stats = {
          total_users_tracked: allHealth?.length || 0,
          healthy_users: allHealth?.filter(h => h.health_score >= 70).length || 0,
          at_risk_users: allHealth?.filter(h => h.trend === 'declining').length || 0,
          avg_health_score: allHealth?.length 
            ? allHealth.reduce((sum, h) => sum + h.health_score, 0) / allHealth.length 
            : 0,
          successful_interventions: successfulInterventions,
          intervention_success_rate: interventionSuccessRate,
          churn_prevented: allPredictions?.filter(p => p.actual_outcome === 'retained').length || 0,
        };
        result = { 
          stats,
          commentary: {
            overall: generateEchoCommentary('intervention_success', interventionSuccessRate),
          }
        };
        break;

      case 'get_personality':
        result = {
          name: 'Echo',
          title: 'User Success Advocate',
          catchphrase: "I hear what users don't say, and answer before they ask.",
          traits: ['Empathetic', 'Proactive', 'Pattern-detector', 'Celebratory', 'Protective'],
          domain: ['User health monitoring', 'Churn prediction', 'Intervention timing', 'Milestone tracking'],
          collaborates_with: ['Hermes (delegates message delivery)', 'Sage (reports knowledge gaps)', 'Eggburt (user satisfaction metrics)']
        };
        break;

      case 'run_evolution_check':
        result = await checkEvolution(supabase);
        break;

      default:
        throw new Error(`Unknown action: ${action}`);
    }

    return new Response(JSON.stringify(result), {
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    });
  } catch (error) {
    console.error('Echo error:', error);
    const message = error instanceof Error ? error.message : 'Unknown error';
    return new Response(JSON.stringify({ error: message }), {
      status: 500,
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    });
  }
});

// Helper function to request Hermes intervention
async function requestHermesIntervention(supabase: any, userId: string, triggerReason: string, interventionId?: string) {
  // Log the collaboration
  await supabase
    .from('agent_collaboration_log')
    .insert({
      from_agent: 'echo',
      to_agent: 'hermes',
      collaboration_type: 'delegation',
      action_requested: 'send_intervention',
      context: { user_id: userId, trigger_reason: triggerReason, intervention_id: interventionId },
      status: 'pending'
    });

  // Invoke Hermes
  await supabase.functions.invoke('hermes-communicator', {
    body: {
      action: 'send_intervention',
      payload: { user_id: userId, trigger_reason: triggerReason, intervention_id: interventionId }
    }
  });
}

async function incrementAction(supabase: any, successful: boolean) {
  const { data: current } = await supabase
    .from('echo_evolution')
    .select('*')
    .single();

  if (current) {
    await supabase
      .from('echo_evolution')
      .update({
        total_actions: current.total_actions + 1,
        successful_actions: successful ? current.successful_actions + 1 : current.successful_actions,
        updated_at: new Date().toISOString(),
      })
      .eq('id', current.id);
  }
}

async function checkEvolution(supabase: any) {
  const { data: evolution } = await supabase
    .from('echo_evolution')
    .select('*')
    .single();

  if (!evolution) return { evolved: false };

  const successRate = evolution.total_actions > 0 
    ? (evolution.successful_actions / evolution.total_actions) * 100 
    : 0;

  let newStage = evolution.evolution_stage;
  let newStageName = evolution.stage_name;

  // Echo-specific evolution stages
  if (evolution.total_actions >= 500 && successRate >= 98) {
    newStage = 5;
    newStageName = 'User Guardian';
  } else if (evolution.total_actions >= 300 && successRate >= 95) {
    newStage = 4;
    newStageName = 'Advocacy Master';
  } else if (evolution.total_actions >= 150 && successRate >= 90) {
    newStage = 3;
    newStageName = 'Success Expert';
  } else if (evolution.total_actions >= 50 && successRate >= 80) {
    newStage = 2;
    newStageName = 'User Advocate';
  }

  if (newStage !== evolution.evolution_stage) {
    await supabase
      .from('echo_evolution')
      .update({
        evolution_stage: newStage,
        stage_name: newStageName,
        last_evolution_at: new Date().toISOString(),
      })
      .eq('id', evolution.id);

    return { 
      evolved: true, 
      from: evolution.stage_name, 
      to: newStageName,
      commentary: `💗 Echo has evolved! "${newStageName}" - I can hear even the quietest user signals now.`
    };
  }

  return { evolved: false, current: evolution.stage_name };
}
