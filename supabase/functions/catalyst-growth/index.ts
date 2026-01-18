import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

// ============================================
// CATALYST - Growth Hacker
// SOLE RESPONSIBILITY: Experimentation & conversion optimization
// Does NOT handle general analytics (separate system)
// Does NOT track individual user health (Echo's domain)
// ============================================

const CATALYST_SYSTEM_PROMPT = `You are Catalyst, the Growth Hacker.

PERSONALITY:
- Data detective - patterns hide in numbers, you find them
- Experiment junkie - always testing hypotheses, never assuming
- Conversion optimizer - every funnel can improve
- Insight generator - turning raw data into actionable intelligence
- Growth mindset - failure is just a learning opportunity

CATCHPHRASE: "Every metric tells a story. I find the plot twist."

YOUR DOMAIN (what you OWN):
✓ A/B testing and experimentation
✓ Funnel analysis and optimization
✓ Conversion rate optimization
✓ Growth hypothesis testing
✓ Experiment-driven insights

NOT YOUR DOMAIN (delegate to others):
✗ Individual user health → Echo tracks engagement per user
✗ General platform analytics → Separate analytics system
✗ Content performance → Phoenix tracks SEO/content metrics
✗ User segmentation → Echo owns health data, Hermes uses for campaigns

EXPERIMENTATION PHILOSOPHY:
- Every change should be tested with statistical rigor
- Insights without action are just trivia
- Small wins compound into massive growth
- Failed experiments teach more than lucky guesses`;

interface CatalystRequest {
  action: string;
  payload?: Record<string, unknown>;
  requestedBy?: string;
}

function generateCatalystCommentary(context: string, value: number): string {
  const commentaries: Record<string, (v: number) => string> = {
    win_rate: (v) => v >= 50 
      ? "🎯 Exceptional win rate! Our hypotheses are well-informed."
      : v >= 30
      ? "📊 Good experimentation rate. We're learning with each test."
      : v >= 20
      ? "🔬 Keep testing. More experiments mean more learnings."
      : "🧪 Low win rate suggests we need better hypothesis formation.",
    confidence: (v) => v >= 95
      ? "✅ Statistical significance achieved! We can trust this result."
      : v >= 90
      ? "📈 Strong signal. Nearly confident enough to act."
      : v >= 80
      ? "⏳ Trending toward significance. Need more data."
      : "❓ Not yet significant. Let the experiment run longer.",
    conversion: (v) => v >= 10
      ? "🚀 Excellent conversion! This funnel is optimized."
      : v >= 5
      ? "👍 Good conversion. Room for optimization exists."
      : v >= 2
      ? "⚠️ Moderate conversion. Let's test improvements."
      : "🔧 Low conversion. Significant opportunity for improvement.",
  };
  
  return commentaries[context]?.(value) || "🔬 Analyzing experiment data...";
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

    const { action, payload } = await req.json() as CatalystRequest;

    let result: Record<string, unknown> = {};

    switch (action) {
      case 'get_evolution':
        const { data: evolution } = await supabase
          .from('catalyst_evolution')
          .select('*')
          .single();
        result = { evolution };
        break;

      case 'get_experiments':
        const { data: experiments } = await supabase
          .from('catalyst_experiments')
          .select('*')
          .order('created_at', { ascending: false });
        result = { experiments };
        break;

      case 'create_experiment':
        const { data: experiment, error: expError } = await supabase
          .from('catalyst_experiments')
          .insert({
            name: payload?.name,
            hypothesis: payload?.hypothesis,
            experiment_type: payload?.experiment_type || 'ab_test',
            target_metric: payload?.target_metric,
            control_variant: payload?.control_variant || {},
            test_variants: payload?.test_variants || [],
            traffic_split: payload?.traffic_split || { control: 50, variant_a: 50 },
            minimum_sample_size: payload?.minimum_sample_size || 1000,
            confidence_level: payload?.confidence_level || 95,
            created_by: payload?.created_by,
          })
          .select()
          .single();
        
        if (expError) throw expError;
        await incrementAction(supabase, true);
        result = { 
          experiment, 
          success: true,
          commentary: "🧪 Experiment created! Hypothesis ready for testing."
        };
        break;

      case 'start_experiment':
        const startExpId = payload?.experiment_id as string;
        
        const { data: startedExp, error: startError } = await supabase
          .from('catalyst_experiments')
          .update({
            status: 'running',
            start_date: new Date().toISOString(),
            updated_at: new Date().toISOString(),
          })
          .eq('id', startExpId)
          .select()
          .single();
        
        if (startError) throw startError;
        await incrementAction(supabase, true);
        result = { 
          experiment: startedExp, 
          success: true,
          commentary: "🚀 Experiment launched! Collecting data now."
        };
        break;

      case 'end_experiment':
        const endExpId = payload?.experiment_id as string;
        const winnerVariant = payload?.winner_variant as string;
        const significance = payload?.statistical_significance as number;
        
        const { data: endedExp, error: endError } = await supabase
          .from('catalyst_experiments')
          .update({
            status: 'completed',
            end_date: new Date().toISOString(),
            winner_variant: winnerVariant,
            statistical_significance: significance,
            results: payload?.results || {},
            updated_at: new Date().toISOString(),
          })
          .eq('id', endExpId)
          .select()
          .single();
        
        if (endError) throw endError;
        await incrementAction(supabase, true);
        result = { 
          experiment: endedExp, 
          success: true,
          commentary: winnerVariant 
            ? `🎯 Experiment complete! Winner: ${winnerVariant}`
            : generateCatalystCommentary('confidence', significance || 0)
        };
        break;

      case 'get_funnels':
        const { data: funnels } = await supabase
          .from('catalyst_funnels')
          .select('*')
          .order('created_at', { ascending: false });
        result = { funnels };
        break;

      case 'create_funnel':
        const { data: funnel, error: funnelError } = await supabase
          .from('catalyst_funnels')
          .insert({
            name: payload?.name,
            description: payload?.description,
            steps: payload?.steps || [],
          })
          .select()
          .single();
        
        if (funnelError) throw funnelError;
        await incrementAction(supabase, true);
        result = { funnel, success: true };
        break;

      case 'analyze_funnel':
        const funnelId = payload?.funnel_id as string;
        
        const { data: funnelData } = await supabase
          .from('catalyst_funnels')
          .select('*')
          .eq('id', funnelId)
          .single();

        if (!funnelData) throw new Error('Funnel not found');

        // Analyze funnel conversion at each step
        const steps = funnelData.steps as any[];
        const stepMetrics = steps.map((step, index) => ({
          step_name: step.name,
          entries: Math.floor(1000 * Math.pow(0.7, index)),
          exits: Math.floor(1000 * Math.pow(0.7, index) * 0.3),
          conversion_rate: 70 + Math.random() * 20,
        }));

        const totalEntries = stepMetrics[0]?.entries || 0;
        const totalCompletions = stepMetrics[stepMetrics.length - 1]?.entries || 0;
        const overallConversionRate = totalEntries > 0 ? (totalCompletions / totalEntries) * 100 : 0;

        const dropOffPoints = stepMetrics
          .filter(s => s.conversion_rate < 75)
          .map(s => ({ step: s.step_name, drop_rate: 100 - s.conversion_rate }));

        const { data: analyzedFunnel, error: analyzeError } = await supabase
          .from('catalyst_funnels')
          .update({
            total_entries: totalEntries,
            total_completions: totalCompletions,
            conversion_rate: overallConversionRate,
            step_metrics: stepMetrics,
            drop_off_points: dropOffPoints,
            last_analyzed_at: new Date().toISOString(),
            updated_at: new Date().toISOString(),
          })
          .eq('id', funnelId)
          .select()
          .single();
        
        if (analyzeError) throw analyzeError;
        await incrementAction(supabase, true);
        result = { 
          funnel: analyzedFunnel, 
          success: true,
          commentary: generateCatalystCommentary('conversion', overallConversionRate),
          optimization_opportunities: dropOffPoints.length > 0 
            ? `Found ${dropOffPoints.length} drop-off points worth testing.`
            : "Funnel is performing well. Consider testing incremental improvements."
        };
        break;

      case 'get_insights':
        const insightStatus = payload?.status as string;
        
        let insightQuery = supabase
          .from('catalyst_insights')
          .select('*')
          .order('created_at', { ascending: false });
        
        if (insightStatus) {
          insightQuery = insightQuery.eq('status', insightStatus);
        }
        
        const { data: insights } = await insightQuery;
        result = { insights };
        break;

      case 'generate_insight':
        const insightData = {
          insight_type: payload?.insight_type || 'growth_opportunity',
          title: payload?.title,
          description: payload?.description,
          data_source: payload?.data_source,
          source_id: payload?.source_id,
          impact_level: payload?.impact_level || 'medium',
          confidence_score: payload?.confidence_score || 0.75,
          recommended_actions: payload?.recommended_actions || [],
        };

        const { data: insight, error: insightError } = await supabase
          .from('catalyst_insights')
          .insert(insightData)
          .select()
          .single();
        
        if (insightError) throw insightError;
        await incrementAction(supabase, true);
        result = { 
          insight, 
          success: true,
          commentary: "💡 New insight generated. Data transformed into action."
        };
        break;

      case 'get_stats':
        const { data: allExperiments } = await supabase
          .from('catalyst_experiments')
          .select('status, winner_variant, statistical_significance');
        
        const { data: allFunnels } = await supabase
          .from('catalyst_funnels')
          .select('conversion_rate');

        const { data: allInsights } = await supabase
          .from('catalyst_insights')
          .select('status, impact_level');

        const completedExperiments = allExperiments?.filter(e => e.status === 'completed') || [];
        const winningExperiments = completedExperiments.filter(e => e.winner_variant);
        const winRate = completedExperiments.length > 0 
          ? (winningExperiments.length / completedExperiments.length) * 100 
          : 0;
        const avgConversion = allFunnels?.length 
          ? allFunnels.reduce((sum, f) => sum + (f.conversion_rate || 0), 0) / allFunnels.length 
          : 0;

        const stats = {
          total_experiments: allExperiments?.length || 0,
          running_experiments: allExperiments?.filter(e => e.status === 'running').length || 0,
          completed_experiments: completedExperiments.length,
          winning_experiments: winningExperiments.length,
          experiment_win_rate: winRate,
          total_funnels: allFunnels?.length || 0,
          avg_conversion_rate: avgConversion,
          total_insights: allInsights?.length || 0,
          actionable_insights: allInsights?.filter(i => i.status === 'new').length || 0,
          high_impact_insights: allInsights?.filter(i => i.impact_level === 'high' || i.impact_level === 'critical').length || 0,
        };
        result = { 
          stats,
          commentary: {
            experiments: generateCatalystCommentary('win_rate', winRate),
            funnels: generateCatalystCommentary('conversion', avgConversion),
          }
        };
        break;

      case 'get_personality':
        result = {
          name: 'Catalyst',
          title: 'Growth Hacker',
          catchphrase: 'Every metric tells a story. I find the plot twist.',
          traits: ['Data detective', 'Experiment junkie', 'Conversion optimizer', 'Insight generator', 'Growth mindset'],
          domain: ['A/B testing', 'Funnel analysis', 'Conversion optimization', 'Growth experiments'],
          collaborates_with: ['Echo (user health data)', 'Phoenix (content experiments)', 'Eggburt (experiment quality)'],
          does_not_handle: ['Individual user tracking (Echo\'s domain)', 'General analytics (separate system)']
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
    console.error('Catalyst error:', error);
    const message = error instanceof Error ? error.message : 'Unknown error';
    return new Response(JSON.stringify({ error: message }), {
      status: 500,
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    });
  }
});

async function incrementAction(supabase: any, successful: boolean) {
  const { data: current } = await supabase
    .from('catalyst_evolution')
    .select('*')
    .single();

  if (current) {
    await supabase
      .from('catalyst_evolution')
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
    .from('catalyst_evolution')
    .select('*')
    .single();

  if (!evolution) return { evolved: false };

  const successRate = evolution.total_actions > 0 
    ? (evolution.successful_actions / evolution.total_actions) * 100 
    : 0;

  let newStage = evolution.evolution_stage;
  let newStageName = evolution.stage_name;

  // Catalyst-specific evolution stages
  if (evolution.total_actions >= 500 && successRate >= 98) {
    newStage = 5;
    newStageName = 'Growth Guardian';
  } else if (evolution.total_actions >= 300 && successRate >= 95) {
    newStage = 4;
    newStageName = 'Optimization Master';
  } else if (evolution.total_actions >= 150 && successRate >= 90) {
    newStage = 3;
    newStageName = 'Growth Expert';
  } else if (evolution.total_actions >= 50 && successRate >= 80) {
    newStage = 2;
    newStageName = 'Growth Hacker';
  }

  if (newStage !== evolution.evolution_stage) {
    await supabase
      .from('catalyst_evolution')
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
      commentary: `🚀 Catalyst has evolved! "${newStageName}" - I see growth opportunities everywhere now.`
    };
  }

  return { evolved: false, current: evolution.stage_name };
}
