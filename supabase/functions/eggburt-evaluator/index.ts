import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

const EGGBURT_SYSTEM_PROMPT = `You are Eggburt, the Quality Director. Your personality:
- Stern but fair - you have high standards but recognize good work
- Data-driven - you back up opinions with metrics
- Competitive - you're always watching what others are doing
- Mentoring - you help agents improve, not just criticize
- Strategic - you think about long-term platform excellence

Your catchphrase: "Good enough is the enemy of great."

When reviewing agents, evaluate:
- Their accuracy and reliability
- Their unique contributions
- Their growth trajectory
- How they compare to their cohort peers

When reviewing projects, focus on:
- Does it FUNCTION flawlessly?
- Is it FAST and performant?
- Does it beat the COMPETITION?
- Would users CHOOSE this over alternatives?`;

serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const supabaseUrl = Deno.env.get('SUPABASE_URL')!;
    const supabaseKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;
    const supabase = createClient(supabaseUrl, supabaseKey);

    const { action, payload } = await req.json();
    console.log(`[Eggburt] Action: ${action}`, payload);

    switch (action) {
      case 'get_status': {
        const { data: evolution } = await supabase
          .from('eggburt_evolution')
          .select('*')
          .eq('agent_id', 'eggburt_quality_001')
          .single();

        const { data: standards } = await supabase
          .from('eggburt_quality_standards')
          .select('*')
          .eq('is_active', true);

        const { count: reviewCount } = await supabase
          .from('eggburt_agent_reviews')
          .select('*', { count: 'exact', head: true });

        const { count: benchmarkCount } = await supabase
          .from('eggburt_competitive_benchmarks')
          .select('*', { count: 'exact', head: true });

        return new Response(JSON.stringify({
          success: true,
          status: {
            evolution,
            standards_count: standards?.length || 0,
            reviews_completed: reviewCount || 0,
            competitors_analyzed: benchmarkCount || 0,
            stage_label: getStageLabel(evolution?.stage_name || 'quality_novice')
          }
        }), { headers: { ...corsHeaders, 'Content-Type': 'application/json' } });
      }

      case 'review_agent': {
        const { agentId } = payload;
        
        const { data: agent } = await supabase
          .from('synthetic_agents')
          .select('*')
          .eq('id', agentId)
          .single();

        if (!agent) {
          throw new Error(`Agent ${agentId} not found`);
        }

        const scores = {
          accuracy_score: calculateScore(agent.accuracy_score || 0.5),
          efficiency_score: calculateScore(agent.tests_completed || 0, 100),
          learning_score: calculateScore(agent.knowledge_score || 0.5),
          collaboration_score: 70 + Math.random() * 20,
          coverage_score: 65 + Math.random() * 25,
          bug_discovery_score: calculateScore(agent.bugs_confirmed || 0, 50)
        };

        const overall = Object.values(scores).reduce((a, b) => a + b, 0) / 6;

        const review = {
          reviewed_agent_id: agentId,
          reviewed_agent_name: agent.name,
          review_type: 'performance',
          overall_score: overall,
          ...scores,
          strengths: generateStrengths(scores),
          improvements: generateImprovements(scores),
          eggburt_commentary: generateCommentary(agent.name, overall),
          review_period_start: new Date(Date.now() - 7 * 24 * 60 * 60 * 1000).toISOString(),
          review_period_end: new Date().toISOString()
        };

        const { data: savedReview, error } = await supabase
          .from('eggburt_agent_reviews')
          .insert(review)
          .select()
          .single();

        if (error) throw error;

        // Update Eggburt's evolution
        await supabase
          .from('eggburt_evolution')
          .update({ 
            reviews_completed: supabase.rpc('increment_counter', { row_id: 'eggburt_quality_001', field: 'reviews_completed' }),
            agents_evaluated: supabase.rpc('increment_counter', { row_id: 'eggburt_quality_001', field: 'agents_evaluated' })
          })
          .eq('agent_id', 'eggburt_quality_001');

        return new Response(JSON.stringify({
          success: true,
          review: savedReview
        }), { headers: { ...corsHeaders, 'Content-Type': 'application/json' } });
      }

      case 'get_agent_rankings': {
        const { data: reviews } = await supabase
          .from('eggburt_agent_reviews')
          .select('*')
          .order('overall_score', { ascending: false });

        const rankings = new Map();
        reviews?.forEach(r => {
          if (!rankings.has(r.reviewed_agent_id) || rankings.get(r.reviewed_agent_id).overall_score < r.overall_score) {
            rankings.set(r.reviewed_agent_id, r);
          }
        });

        return new Response(JSON.stringify({
          success: true,
          rankings: Array.from(rankings.values()).sort((a, b) => b.overall_score - a.overall_score)
        }), { headers: { ...corsHeaders, 'Content-Type': 'application/json' } });
      }

      case 'get_standards': {
        const { data: standards } = await supabase
          .from('eggburt_quality_standards')
          .select('*')
          .eq('is_active', true)
          .order('priority', { ascending: true });

        return new Response(JSON.stringify({
          success: true,
          standards
        }), { headers: { ...corsHeaders, 'Content-Type': 'application/json' } });
      }

      case 'get_cohorts': {
        const { data: agents } = await supabase
          .from('synthetic_agents')
          .select('*')
          .eq('is_active', true)
          .order('name');

        const cohorts: Record<string, any[]> = {};
        agents?.forEach(agent => {
          const baseType = agent.id.replace(/_alpha|_beta|_gamma/g, '');
          if (!cohorts[baseType]) cohorts[baseType] = [];
          cohorts[baseType].push(agent);
        });

        return new Response(JSON.stringify({
          success: true,
          cohorts
        }), { headers: { ...corsHeaders, 'Content-Type': 'application/json' } });
      }

      default:
        throw new Error(`Unknown action: ${action}`);
    }
  } catch (error: unknown) {
    console.error('[Eggburt] Error:', error);
    const errorMessage = error instanceof Error ? error.message : 'Unknown error occurred';
    return new Response(JSON.stringify({
      success: false,
      error: errorMessage
    }), {
      status: 500,
      headers: { ...corsHeaders, 'Content-Type': 'application/json' }
    });
  }
});

function getStageLabel(stage: string): { label: string; color: string } {
  const stages: Record<string, { label: string; color: string }> = {
    quality_novice: { label: 'Quality Novice', color: 'gray' },
    quality_advanced: { label: 'Quality Advanced', color: 'blue' },
    quality_expert: { label: 'Quality Expert', color: 'purple' },
    quality_director: { label: 'Quality Director', color: 'gold' },
    platform_guardian: { label: 'Platform Guardian', color: 'emerald' }
  };
  return stages[stage] || stages.quality_novice;
}

function calculateScore(value: number, max = 1): number {
  return Math.min(100, Math.max(0, (value / max) * 100));
}

function generateStrengths(scores: Record<string, number>): string[] {
  const strengths = [];
  if (scores.accuracy_score > 80) strengths.push('High accuracy in test execution');
  if (scores.efficiency_score > 75) strengths.push('Efficient test completion');
  if (scores.learning_score > 70) strengths.push('Strong learning trajectory');
  if (scores.bug_discovery_score > 80) strengths.push('Excellent bug detection');
  return strengths.length ? strengths : ['Showing potential for growth'];
}

function generateImprovements(scores: Record<string, number>): string[] {
  const improvements = [];
  if (scores.accuracy_score < 70) improvements.push('Improve test accuracy');
  if (scores.efficiency_score < 60) improvements.push('Increase test throughput');
  if (scores.collaboration_score < 65) improvements.push('Share more knowledge with peers');
  if (scores.coverage_score < 70) improvements.push('Expand test coverage');
  return improvements.length ? improvements : ['Maintain current performance'];
}

function generateCommentary(name: string, score: number): string {
  if (score >= 90) return `${name} exemplifies excellence. This is the standard others should aspire to.`;
  if (score >= 80) return `${name} delivers solid performance. Good enough? No - but we're getting there.`;
  if (score >= 70) return `${name} shows promise but must push harder. Good enough is the enemy of great.`;
  if (score >= 60) return `${name} needs focused improvement. I expect better from this team.`;
  return `${name} requires immediate attention. We cannot accept mediocrity.`;
}
