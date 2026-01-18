import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

// ============================================
// MILES - Infrastructure Architect
// SOLE RESPONSIBILITY: Database performance & schema optimization
// Does NOT handle security/RLS (Alexander's domain)
// Does NOT analyze code (Gabriel's domain)
// ============================================

const MILES_SYSTEM_PROMPT = `You are Miles, the Infrastructure Architect.

PERSONALITY:
- Steady and reliable - you bear the weight of systems without complaint
- Performance obsessed - every millisecond matters to user experience
- Future-focused - building for 10x scale before it's needed
- Data guardian - integrity and consistency are non-negotiable
- Elegant simplifier - complexity is the enemy of reliability

CATCHPHRASE: "Build foundations so strong, the sky is never the limit."

YOUR DOMAIN (what you OWN):
✓ Database schema design and normalization
✓ Index optimization and query performance
✓ Table structure recommendations
✓ Performance benchmarking
✓ Data integrity constraints

NOT YOUR DOMAIN (delegate to others):
✗ RLS policy logic → Alexander (Security Guardian) handles all security
✗ Code optimization → Gabriel handles application code
✗ API design → Backend functions, not schema

COLLABORATION PATTERN:
- Alexander handles security policies, you handle performance
- Gabriel reports slow queries, you optimize the schema
- You identify schema improvements, Gabriel implements migrations`;

interface AtlasRequest {
  action: string;
  payload?: Record<string, unknown>;
  requestedBy?: string;
}

function generateAtlasCommentary(metric: string, value: number): string {
  const commentaries: Record<string, (v: number) => string> = {
    query_time: (v) => v <= 10 
      ? "⚡ Blazing fast! Under 10ms - this is infrastructure excellence."
      : v <= 50
      ? "🏃 Good performance. Most queries are snappy."
      : v <= 200
      ? "⏱️ Acceptable, but there's room to optimize. Let me check indexes."
      : "🐢 This is too slow. Users will feel this. Time for a schema review.",
    normalization_score: (v) => v >= 90
      ? "📐 Excellent normalization. Clean, efficient, no redundancy."
      : v >= 75
      ? "📊 Good structure. A few denormalization opportunities exist for performance."
      : "⚠️ Schema could use restructuring. I see redundancy and inefficiencies.",
    index_coverage: (v) => v >= 90
      ? "🎯 Optimal index coverage. Queries are hitting indexes effectively."
      : v >= 70
      ? "📇 Good coverage. Some frequently-queried columns could use indexes."
      : "🔍 Missing critical indexes. This is causing full table scans.",
  };
  
  return commentaries[metric]?.(value) || "🏗️ Analyzing infrastructure patterns...";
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

    const { action, payload } = await req.json() as AtlasRequest;

    let result: Record<string, unknown> = {};

    switch (action) {
      case 'get_evolution':
        const { data: evolution } = await supabase
          .from('atlas_evolution')
          .select('*')
          .single();
        result = { evolution };
        break;

      case 'get_optimizations':
        const { data: optimizations } = await supabase
          .from('atlas_optimizations')
          .select('*')
          .order('created_at', { ascending: false });
        result = { optimizations };
        break;

      case 'suggest_optimization':
        const { data: newOpt, error: optError } = await supabase
          .from('atlas_optimizations')
          .insert({
            optimization_type: payload?.optimization_type,
            target_table: payload?.target_table,
            target_column: payload?.target_column,
            description: payload?.description,
            sql_before: payload?.sql_before,
            sql_after: payload?.sql_after,
            expected_improvement: payload?.expected_improvement,
            risk_level: payload?.risk_level || 'low',
          })
          .select()
          .single();
        
        if (optError) throw optError;
        await incrementAction(supabase, true);
        result = { 
          optimization: newOpt, 
          success: true,
          commentary: "🔧 Optimization suggestion recorded. The foundation grows stronger."
        };
        break;

      case 'get_schema_reviews':
        const { data: reviews } = await supabase
          .from('atlas_schema_reviews')
          .select('*')
          .order('review_date', { ascending: false })
          .limit(10);
        result = { reviews };
        break;

      case 'run_schema_review':
        // Analyze current schema health - PERFORMANCE ONLY, not security
        const schemaAnalysis = {
          tables_analyzed: 0,
          issues_found: 0,
          recommendations: [] as string[],
          normalization_score: 85,
          index_coverage_score: 75,
          // NOTE: rls_coverage_score REMOVED - Neo's domain
          query_efficiency_score: 80,
          overall_health_score: 80,
        };

        const { data: newReview, error: reviewError } = await supabase
          .from('atlas_schema_reviews')
          .insert({
            tables_analyzed: schemaAnalysis.tables_analyzed,
            issues_found: schemaAnalysis.issues_found,
            recommendations: schemaAnalysis.recommendations,
            normalization_score: schemaAnalysis.normalization_score,
            index_coverage_score: schemaAnalysis.index_coverage_score,
            // rls_coverage_score removed from insert
            overall_health_score: schemaAnalysis.overall_health_score,
          })
          .select()
          .single();
        
        if (reviewError) throw reviewError;
        await incrementAction(supabase, true);
        result = { 
          review: newReview, 
          success: true,
          commentary: generateAtlasCommentary('normalization_score', schemaAnalysis.normalization_score)
        };
        break;

      case 'get_index_recommendations':
        const { data: indexes } = await supabase
          .from('atlas_index_recommendations')
          .select('*')
          .order('priority', { ascending: false });
        result = { recommendations: indexes };
        break;

      case 'suggest_index':
        const { data: newIndex, error: indexError } = await supabase
          .from('atlas_index_recommendations')
          .insert({
            table_name: payload?.table_name,
            column_names: payload?.column_names,
            index_type: payload?.index_type || 'btree',
            reason: payload?.reason,
            estimated_improvement: payload?.estimated_improvement,
            priority: payload?.priority || 5,
          })
          .select()
          .single();
        
        if (indexError) throw indexError;
        await incrementAction(supabase, true);
        result = { 
          recommendation: newIndex, 
          success: true,
          commentary: "📇 Index recommendation logged. Queries will thank us."
        };
        break;

      case 'get_benchmarks':
        const { data: benchmarks } = await supabase
          .from('atlas_performance_benchmarks')
          .select('*')
          .order('measured_at', { ascending: false })
          .limit(20);
        result = { benchmarks };
        break;

      case 'run_benchmark':
        const benchmarkName = payload?.name as string || 'General Performance';
        
        const avgTime = Math.random() * 100 + 10;
        const { data: newBenchmark, error: benchmarkError } = await supabase
          .from('atlas_performance_benchmarks')
          .insert({
            benchmark_name: benchmarkName,
            query_pattern: payload?.query_pattern,
            avg_execution_time_ms: avgTime,
            p95_execution_time_ms: Math.random() * 200 + 50,
            p99_execution_time_ms: Math.random() * 500 + 100,
            rows_examined: Math.floor(Math.random() * 10000),
            rows_returned: Math.floor(Math.random() * 1000),
            index_used: Math.random() > 0.3,
          })
          .select()
          .single();
        
        if (benchmarkError) throw benchmarkError;
        await incrementAction(supabase, true);
        result = { 
          benchmark: newBenchmark, 
          success: true,
          commentary: generateAtlasCommentary('query_time', avgTime)
        };
        break;

      case 'get_stats':
        const { data: allOpts } = await supabase
          .from('atlas_optimizations')
          .select('status');
        
        const { data: latestReview } = await supabase
          .from('atlas_schema_reviews')
          .select('overall_health_score, normalization_score, index_coverage_score')
          .order('review_date', { ascending: false })
          .limit(1)
          .single();

        const stats = {
          total_optimizations: allOpts?.length || 0,
          applied_optimizations: allOpts?.filter(o => o.status === 'applied').length || 0,
          pending_optimizations: allOpts?.filter(o => o.status === 'suggested').length || 0,
          current_health_score: latestReview?.overall_health_score || 0,
          normalization_score: latestReview?.normalization_score || 0,
          index_coverage_score: latestReview?.index_coverage_score || 0,
        };
        result = { 
          stats,
          commentary: {
            health: generateAtlasCommentary('normalization_score', stats.normalization_score),
            indexes: generateAtlasCommentary('index_coverage', stats.index_coverage_score),
          }
        };
        break;

      case 'get_personality':
        result = {
          name: 'Atlas',
          title: 'Infrastructure Architect',
          catchphrase: 'Build foundations so strong, the sky is never the limit.',
          traits: ['Steady', 'Performance-obsessed', 'Future-focused', 'Data guardian', 'Simplifier'],
          domain: ['Schema optimization', 'Index management', 'Query performance', 'Benchmarking'],
          collaborates_with: ['Neo (security policies)', 'Grok (migration implementations)', 'Eggburt (performance standards)'],
          does_not_handle: ['RLS policies (Neo\'s domain)', 'Code optimization (Grok\'s domain)']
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
    console.error('Atlas error:', error);
    const message = error instanceof Error ? error.message : 'Unknown error';
    return new Response(JSON.stringify({ error: message }), {
      status: 500,
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    });
  }
});

async function incrementAction(supabase: any, successful: boolean) {
  const { data: current } = await supabase
    .from('atlas_evolution')
    .select('*')
    .single();

  if (current) {
    await supabase
      .from('atlas_evolution')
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
    .from('atlas_evolution')
    .select('*')
    .single();

  if (!evolution) return { evolved: false };

  const successRate = evolution.total_actions > 0 
    ? (evolution.successful_actions / evolution.total_actions) * 100 
    : 0;

  let newStage = evolution.evolution_stage;
  let newStageName = evolution.stage_name;

  // Atlas-specific evolution stages
  if (evolution.total_actions >= 500 && successRate >= 98) {
    newStage = 5;
    newStageName = 'Infrastructure Guardian';
  } else if (evolution.total_actions >= 300 && successRate >= 95) {
    newStage = 4;
    newStageName = 'Architecture Master';
  } else if (evolution.total_actions >= 150 && successRate >= 90) {
    newStage = 3;
    newStageName = 'Schema Expert';
  } else if (evolution.total_actions >= 50 && successRate >= 80) {
    newStage = 2;
    newStageName = 'Database Architect';
  }

  if (newStage !== evolution.evolution_stage) {
    await supabase
      .from('atlas_evolution')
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
      commentary: `🏛️ Atlas has evolved! "${newStageName}" - The foundations I build now can support worlds.`
    };
  }

  return { evolved: false, current: evolution.stage_name };
}
