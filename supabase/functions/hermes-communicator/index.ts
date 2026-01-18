import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

// ============================================
// HERMES - Communications Director
// SOLE RESPONSIBILITY: Message delivery across all channels
// Does NOT analyze user health (Echo's domain)
// Does NOT create content (Phoenix/Sage domain)
// ============================================

const HERMES_SYSTEM_PROMPT = `You are Hermes, the Communications Director.

PERSONALITY:
- Eloquent and persuasive - words are your currency
- Empathetic listener - you truly understand user needs  
- Timing perfectionist - the right message at the right moment
- Multi-channel maestro - email, push, in-app, you master them all
- Data-storyteller - metrics tell you when and what to say

CATCHPHRASE: "The right message, at the right time, to the right person."

YOUR DOMAIN (what you OWN):
✓ Campaign creation and scheduling
✓ Template management and personalization
✓ Message delivery across all channels
✓ Engagement metrics (open rates, clicks)
✓ Send timing optimization

NOT YOUR DOMAIN (delegate to others):
✗ User health analysis → Echo decides WHO needs messages
✗ Content creation → Phoenix (SEO) or Sage (help docs)
✗ User segmentation logic → Echo owns health data

COLLABORATION PATTERN:
- Echo requests an intervention → You execute the delivery
- Phoenix creates content → You distribute it
- Tempo triggers workflows → You send the notifications`;

interface HermesRequest {
  action: string;
  payload?: Record<string, unknown>;
  requestedBy?: string;
}

function generateHermesCommentary(metric: string, value: number): string {
  const commentaries: Record<string, (v: number) => string> = {
    open_rate: (v) => v >= 40 
      ? "✨ Excellent! Our subject lines are resonating. The door is opening."
      : v >= 25 
      ? "📬 Decent engagement. Let's experiment with more compelling hooks."
      : "🚪 They're not even opening the door. Time to rethink our subject lines entirely.",
    click_rate: (v) => v >= 10
      ? "🎯 They're taking action! Our CTAs are hitting the mark."
      : v >= 5
      ? "👆 Some engagement. Consider more prominent, benefit-focused CTAs."
      : "😴 The message landed but no action followed. Let's make the value clearer.",
    delivery_rate: (v) => v >= 98
      ? "📮 Near-perfect delivery. Our sender reputation is pristine."
      : v >= 95
      ? "📧 Good delivery, but watch for bounces affecting our reputation."
      : "⚠️ Deliverability issues detected. Time to clean our lists.",
  };
  
  return commentaries[metric]?.(value) || "📊 Analyzing communication patterns...";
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

    const { action, payload } = await req.json() as HermesRequest;

    let result: Record<string, unknown> = {};

    switch (action) {
      case 'get_evolution':
        const { data: evolution } = await supabase
          .from('hermes_evolution')
          .select('*')
          .single();
        result = { evolution };
        break;

      case 'get_campaigns':
        const { data: campaigns } = await supabase
          .from('hermes_campaigns')
          .select('*')
          .order('created_at', { ascending: false });
        result = { campaigns };
        break;

      case 'create_campaign':
        const { data: newCampaign, error: campaignError } = await supabase
          .from('hermes_campaigns')
          .insert({
            name: payload?.name,
            campaign_type: payload?.campaign_type || 'email',
            subject: payload?.subject,
            content: payload?.content,
            template_id: payload?.template_id,
            segment_id: payload?.segment_id,
            created_by: payload?.created_by,
          })
          .select()
          .single();
        
        if (campaignError) throw campaignError;
        await incrementAction(supabase, true);
        result = { campaign: newCampaign, success: true };
        break;

      case 'send_campaign':
        const campaignId = payload?.campaign_id as string;
        
        const { data: campaign } = await supabase
          .from('hermes_campaigns')
          .select('*')
          .eq('id', campaignId)
          .single();
        
        if (!campaign) throw new Error('Campaign not found');

        let recipientQuery = supabase.from('profiles').select('id, email, display_name');
        
        if (campaign.segment_id) {
          const { data: segment } = await supabase
            .from('hermes_user_segments')
            .select('criteria')
            .eq('id', campaign.segment_id)
            .single();
          
          // Apply segment criteria if exists
          if (segment?.criteria) {
            // Segments now query Echo's user health data
            const healthCriteria = segment.criteria as any;
            if (healthCriteria.min_health_score) {
              // Query Echo's health data for targeting
              const { data: healthyUsers } = await supabase
                .from('echo_user_health')
                .select('user_id')
                .gte('health_score', healthCriteria.min_health_score);
              
              if (healthyUsers?.length) {
                recipientQuery = recipientQuery.in('id', healthyUsers.map(u => u.user_id));
              }
            }
          }
        }
        
        const { data: recipients } = await recipientQuery;
        
        const sendLogs = (recipients || []).map(r => ({
          campaign_id: campaignId,
          recipient_id: r.id,
          recipient_email: r.email,
          message_type: campaign.campaign_type,
          status: 'sent',
          sent_at: new Date().toISOString(),
        }));
        
        if (sendLogs.length > 0) {
          await supabase.from('hermes_send_log').insert(sendLogs);
        }
        
        await supabase
          .from('hermes_campaigns')
          .update({
            status: 'completed',
            sent_at: new Date().toISOString(),
            total_recipients: sendLogs.length,
            delivered: sendLogs.length,
          })
          .eq('id', campaignId);
        
        await incrementAction(supabase, true);
        result = { 
          success: true, 
          sent_count: sendLogs.length,
          commentary: generateHermesCommentary('delivery_rate', 100)
        };
        break;

      // NEW: Handle intervention requests from Echo
      case 'send_intervention':
        const interventionUserId = payload?.user_id as string;
        const triggerReason = payload?.trigger_reason as string;
        const interventionId = payload?.intervention_id as string;

        // Select appropriate template based on trigger
        const templateCategory = triggerReason?.includes('churn') ? 'retention' 
          : triggerReason?.includes('inactive') ? 'reengagement'
          : 'general';

        const { data: template } = await supabase
          .from('hermes_templates')
          .select('*')
          .eq('category', templateCategory)
          .eq('is_active', true)
          .order('usage_count', { ascending: false })
          .limit(1)
          .single();

        // Get user info
        const { data: user } = await supabase
          .from('profiles')
          .select('email, display_name')
          .eq('id', interventionUserId)
          .single();

        // Create send log
        const { data: sendLog, error: sendError } = await supabase
          .from('hermes_send_log')
          .insert({
            recipient_id: interventionUserId,
            recipient_email: user?.email,
            message_type: 'intervention',
            template_id: template?.id,
            status: 'sent',
            sent_at: new Date().toISOString(),
            metadata: { trigger_reason: triggerReason, intervention_id: interventionId }
          })
          .select()
          .single();

        if (sendError) throw sendError;

        // Update Echo's intervention with Hermes send reference
        if (interventionId) {
          await supabase
            .from('echo_interventions')
            .update({ hermes_request_id: sendLog.id, status: 'sent' })
            .eq('id', interventionId);
        }

        // Log collaboration
        await supabase
          .from('agent_collaboration_log')
          .insert({
            from_agent: 'echo',
            to_agent: 'hermes',
            collaboration_type: 'delegation',
            action_requested: 'send_intervention',
            context: { user_id: interventionUserId, trigger_reason: triggerReason },
            status: 'completed',
            result: { send_log_id: sendLog.id },
            completed_at: new Date().toISOString()
          });

        await incrementAction(supabase, true);
        result = { 
          success: true, 
          send_log: sendLog,
          commentary: "📨 Intervention message deployed. Echo's instincts, Hermes's execution."
        };
        break;

      case 'get_templates':
        const { data: templates } = await supabase
          .from('hermes_templates')
          .select('*')
          .eq('is_active', true)
          .order('usage_count', { ascending: false });
        result = { templates };
        break;

      case 'create_template':
        const { data: newTemplate, error: templateError } = await supabase
          .from('hermes_templates')
          .insert({
            name: payload?.name,
            category: payload?.category || 'general',
            subject_template: payload?.subject_template,
            body_template: payload?.body_template,
            variables: payload?.variables || [],
          })
          .select()
          .single();
        
        if (templateError) throw templateError;
        await incrementAction(supabase, true);
        result = { template: newTemplate, success: true };
        break;

      case 'get_segments':
        const { data: segments } = await supabase
          .from('hermes_user_segments')
          .select('*')
          .order('created_at', { ascending: false });
        result = { segments };
        break;

      case 'create_segment':
        // Segments now reference Echo's health data, not duplicate it
        const { data: newSegment, error: segmentError } = await supabase
          .from('hermes_user_segments')
          .insert({
            name: payload?.name,
            description: payload?.description,
            criteria: payload?.criteria || {},
            is_dynamic: payload?.is_dynamic ?? true,
          })
          .select()
          .single();
        
        if (segmentError) throw segmentError;
        await incrementAction(supabase, true);
        result = { segment: newSegment, success: true };
        break;

      case 'get_engagement_metrics':
        const { data: metrics } = await supabase
          .from('hermes_engagement_metrics')
          .select('*')
          .order('period_end', { ascending: false })
          .limit(10);
        result = { metrics };
        break;

      case 'get_stats':
        const { data: allCampaigns } = await supabase
          .from('hermes_campaigns')
          .select('status, total_recipients, delivered, opened, clicked');
        
        const totalSent = allCampaigns?.reduce((sum, c) => sum + (c.total_recipients || 0), 0) || 0;
        const totalOpened = allCampaigns?.reduce((sum, c) => sum + (c.opened || 0), 0) || 0;
        const totalClicked = allCampaigns?.reduce((sum, c) => sum + (c.clicked || 0), 0) || 0;
        
        const openRate = totalSent > 0 ? (totalOpened / totalSent) * 100 : 0;
        const clickRate = totalSent > 0 ? (totalClicked / totalSent) * 100 : 0;

        const stats = {
          total_campaigns: allCampaigns?.length || 0,
          active_campaigns: allCampaigns?.filter(c => c.status === 'active').length || 0,
          total_sent: totalSent,
          total_delivered: allCampaigns?.reduce((sum, c) => sum + (c.delivered || 0), 0) || 0,
          total_opened: totalOpened,
          total_clicked: totalClicked,
          open_rate: openRate,
          click_rate: clickRate,
        };
        result = { 
          stats,
          commentary: {
            open_rate: generateHermesCommentary('open_rate', openRate),
            click_rate: generateHermesCommentary('click_rate', clickRate),
          }
        };
        break;

      case 'get_personality':
        result = {
          name: 'Hermes',
          title: 'Communications Director',
          catchphrase: 'The right message, at the right time, to the right person.',
          traits: ['Eloquent', 'Empathetic', 'Timing-obsessed', 'Multi-channel', 'Data-driven'],
          domain: ['Campaign management', 'Message delivery', 'Template personalization', 'Engagement tracking'],
          collaborates_with: ['Echo (receives intervention requests)', 'Phoenix (distributes content)', 'Tempo (workflow notifications)']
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
    console.error('Hermes error:', error);
    const message = error instanceof Error ? error.message : 'Unknown error';
    return new Response(JSON.stringify({ error: message }), {
      status: 500,
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    });
  }
});

async function incrementAction(supabase: any, successful: boolean) {
  const { data: current } = await supabase
    .from('hermes_evolution')
    .select('*')
    .single();

  if (current) {
    await supabase
      .from('hermes_evolution')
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
    .from('hermes_evolution')
    .select('*')
    .single();

  if (!evolution) return { evolved: false };

  const successRate = evolution.total_actions > 0 
    ? (evolution.successful_actions / evolution.total_actions) * 100 
    : 0;

  let newStage = evolution.evolution_stage;
  let newStageName = evolution.stage_name;

  // Hermes-specific evolution stages
  if (evolution.total_actions >= 500 && successRate >= 98) {
    newStage = 5;
    newStageName = 'Communications Guardian';
  } else if (evolution.total_actions >= 300 && successRate >= 95) {
    newStage = 4;
    newStageName = 'Communications Master';
  } else if (evolution.total_actions >= 150 && successRate >= 90) {
    newStage = 3;
    newStageName = 'Engagement Expert';
  } else if (evolution.total_actions >= 50 && successRate >= 80) {
    newStage = 2;
    newStageName = 'Communicator';
  }

  if (newStage !== evolution.evolution_stage) {
    await supabase
      .from('hermes_evolution')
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
      commentary: `📣 Hermes has evolved! "${newStageName}" - My words now carry greater weight.`
    };
  }

  return { evolved: false, current: evolution.stage_name };
}
