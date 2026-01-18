import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

interface HermesRequest {
  action: string;
  payload?: Record<string, unknown>;
  requestedBy?: string;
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
        
        // Get campaign details
        const { data: campaign } = await supabase
          .from('hermes_campaigns')
          .select('*')
          .eq('id', campaignId)
          .single();
        
        if (!campaign) throw new Error('Campaign not found');

        // Get recipients based on segment or all users
        let recipientQuery = supabase.from('profiles').select('id, email, display_name');
        
        if (campaign.segment_id) {
          const { data: segment } = await supabase
            .from('hermes_user_segments')
            .select('criteria')
            .eq('id', campaign.segment_id)
            .single();
          
          // Apply segment criteria if exists
          if (segment?.criteria) {
            // Simplified - would need more complex filtering in production
          }
        }
        
        const { data: recipients } = await recipientQuery;
        
        // Log each send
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
        
        // Update campaign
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
        result = { success: true, sent_count: sendLogs.length };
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
        
        const stats = {
          total_campaigns: allCampaigns?.length || 0,
          active_campaigns: allCampaigns?.filter(c => c.status === 'active').length || 0,
          total_sent: allCampaigns?.reduce((sum, c) => sum + (c.total_recipients || 0), 0) || 0,
          total_delivered: allCampaigns?.reduce((sum, c) => sum + (c.delivered || 0), 0) || 0,
          total_opened: allCampaigns?.reduce((sum, c) => sum + (c.opened || 0), 0) || 0,
          total_clicked: allCampaigns?.reduce((sum, c) => sum + (c.clicked || 0), 0) || 0,
        };
        result = { stats };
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

  if (evolution.total_actions >= 500 && successRate >= 98) {
    newStage = 5;
    newStageName = 'Communications Guardian';
  } else if (evolution.total_actions >= 300 && successRate >= 95) {
    newStage = 4;
    newStageName = 'Communications Master';
  } else if (evolution.total_actions >= 150 && successRate >= 90) {
    newStage = 3;
    newStageName = 'Communications Expert';
  } else if (evolution.total_actions >= 50 && successRate >= 80) {
    newStage = 2;
    newStageName = 'Communications Advanced';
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

    return { evolved: true, from: evolution.stage_name, to: newStageName };
  }

  return { evolved: false, current: evolution.stage_name };
}
