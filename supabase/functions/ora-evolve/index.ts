import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

interface OraEvolutionResult {
  success: boolean;
  version?: string;
  stylesPromoted: number;
  stylesDeprecated: number;
  trendsIntegrated: number;
  growthNotes?: string;
  error?: string;
}

interface OraStatus {
  currentVersion: string;
  totalPatterns: number;
  promotedPatterns: number;
  deprecatedPatterns: number;
  memoryEntries: number;
  evolutionCount: number;
  lastEvolution?: string;
  creativeFocus: string[];
}

// deno-lint-ignore no-explicit-any
type SupabaseClientAny = ReturnType<typeof createClient<any>>;

serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const supabaseUrl = Deno.env.get('SUPABASE_URL')!;
    const supabaseKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;
    const supabase = createClient(supabaseUrl, supabaseKey);

    const { action, key, value, category, importance, query, limit } = await req.json();

    switch (action) {
      case 'evolve':
        return await handleEvolution(supabase);
      
      case 'status':
        return await handleStatus(supabase);
      
      case 'inject_knowledge':
        return await handleInjectKnowledge(supabase, key, value, category, importance);
      
      case 'query_memory':
        return await handleQueryMemory(supabase, query, category, limit);
      
      default:
        return new Response(
          JSON.stringify({ error: 'Invalid action. Use: evolve, status, inject_knowledge, query_memory' }),
          { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
        );
    }
  } catch (error) {
    console.error('Ora evolution error:', error);
    const errorMessage = error instanceof Error ? error.message : 'Unknown error';
    return new Response(
      JSON.stringify({ error: errorMessage }),
      { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );
  }
});

async function handleEvolution(supabase: SupabaseClientAny): Promise<Response> {
  console.log('🎨 Ora beginning personal evolution cycle...');
  
  // Get current state
  const { data: currentMemory } = await supabase
    .from('ora_memory')
    .select('*')
    .eq('is_active', true);

  const { data: patterns } = await supabase
    .from('ora_creative_patterns')
    .select('*');

  // deno-lint-ignore no-explicit-any
  const patternsList = (patterns || []) as any[];

  const beforeState = {
    memoryCount: currentMemory?.length || 0,
    patternCount: patternsList.length,
    promotedCount: patternsList.filter((p: { is_promoted: boolean }) => p.is_promoted).length,
  };

  // Analyze recent learning signals (last 7 days)
  const sevenDaysAgo = new Date(Date.now() - 7 * 24 * 60 * 60 * 1000).toISOString();
  const { data: recentSignals } = await supabase
    .from('ora_learning_signals')
    .select('*')
    .gte('created_at', sevenDaysAgo);

  // deno-lint-ignore no-explicit-any
  const signalsList = (recentSignals || []) as any[];

  // Calculate pattern success rates and update
  let stylesPromoted = 0;
  let stylesDeprecated = 0;

  if (patternsList.length > 0) {
    for (const pattern of patternsList) {
      const totalUses = pattern.total_uses || 0;
      const acceptances = pattern.acceptance_count || 0;
      
      if (totalUses >= 5) {
        const successRate = totalUses > 0 ? acceptances / totalUses : 0;
        
        // Promote successful patterns (>70% success, min 5 uses)
        if (successRate >= 0.7 && !pattern.is_promoted) {
          await supabase
            .from('ora_creative_patterns')
            .update({ is_promoted: true, success_rate: successRate, updated_at: new Date().toISOString() })
            .eq('id', pattern.id);
          stylesPromoted++;
        }
        
        // Deprecate failing patterns (<30% success, min 5 uses)
        if (successRate < 0.3 && !pattern.is_deprecated) {
          await supabase
            .from('ora_creative_patterns')
            .update({ is_deprecated: true, success_rate: successRate, updated_at: new Date().toISOString() })
            .eq('id', pattern.id);
          stylesDeprecated++;
        }
      }
    }
  }

  // Analyze what's working well
  // deno-lint-ignore no-explicit-any
  const keptSignals = signalsList.filter((s: any) => s.signal_type === 'kept');
  // deno-lint-ignore no-explicit-any
  const rejectedSignals = signalsList.filter((s: any) => s.signal_type === 'rejected');
  
  // Extract insights from successful generations
  const successfulStyles = keptSignals
    // deno-lint-ignore no-explicit-any
    .map((s: any) => s.style_signals)
    .filter(Boolean);

  // Update evolution stats in memory
  const { data: statsMemory } = await supabase
    .from('ora_memory')
    .select('*')
    .eq('key', 'ora_evolution_stats')
    .single();

  // deno-lint-ignore no-explicit-any
  const currentStats = (statsMemory as any)?.value || {};
  const evolutionCount = (currentStats.evolution_count || 0) + 1;
  const newVersion = `v1.0.${evolutionCount}`;

  await supabase
    .from('ora_memory')
    .upsert({
      key: 'ora_evolution_stats',
      value: {
        ...currentStats,
        evolution_count: evolutionCount,
        current_version: newVersion,
        last_evolution: new Date().toISOString(),
        total_patterns_promoted: (currentStats.total_patterns_promoted || 0) + stylesPromoted,
        total_patterns_deprecated: (currentStats.total_patterns_deprecated || 0) + stylesDeprecated,
      },
      category: 'core_identity',
      importance: 10,
      updated_at: new Date().toISOString(),
    }, { onConflict: 'key' });

  // Generate self-reflection notes
  const growthNotes = generateGrowthNotes(
    keptSignals.length,
    rejectedSignals.length,
    stylesPromoted,
    stylesDeprecated,
    successfulStyles
  );

  // Log evolution
  const afterState = {
    memoryCount: currentMemory?.length || 0,
    patternCount: patternsList.length,
    promotedCount: beforeState.promotedCount + stylesPromoted,
  };

  await supabase
    .from('ora_evolution_log')
    .insert({
      evolution_type: 'scheduled',
      trigger: 'auto',
      version_tag: newVersion,
      before_state: beforeState,
      after_state: afterState,
      styles_promoted: stylesPromoted,
      styles_deprecated: stylesDeprecated,
      trends_integrated: 0,
      success_metrics: {
        signals_analyzed: signalsList.length,
        kept_ratio: signalsList.length ? keptSignals.length / signalsList.length : 0,
      },
      creative_growth_notes: growthNotes,
    });

  console.log(`🎨 Ora evolution complete: ${newVersion} - Promoted ${stylesPromoted}, Deprecated ${stylesDeprecated}`);

  const result: OraEvolutionResult = {
    success: true,
    version: newVersion,
    stylesPromoted,
    stylesDeprecated,
    trendsIntegrated: 0,
    growthNotes,
  };

  return new Response(
    JSON.stringify(result),
    { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
  );
}

function generateGrowthNotes(
  keptCount: number,
  rejectedCount: number,
  promoted: number,
  deprecated: number,
  successfulStyles: unknown[]
): string {
  const notes: string[] = [];
  
  if (keptCount > rejectedCount) {
    notes.push(`Users kept ${keptCount} of my creations this week - my creative intuition is improving.`);
  } else if (rejectedCount > keptCount) {
    notes.push(`I need to better understand user preferences - ${rejectedCount} rejections this week.`);
  }

  if (promoted > 0) {
    notes.push(`Promoted ${promoted} creative patterns that users love.`);
  }

  if (deprecated > 0) {
    notes.push(`Let go of ${deprecated} patterns that weren't resonating.`);
  }

  if (successfulStyles.length > 0) {
    notes.push(`Learning from ${successfulStyles.length} successful style combinations.`);
  }

  if (notes.length === 0) {
    notes.push('Continuing to observe and learn from creative interactions.');
  }

  return notes.join(' ');
}

async function handleStatus(supabase: SupabaseClientAny): Promise<Response> {
  // Get evolution stats
  const { data: statsMemory } = await supabase
    .from('ora_memory')
    .select('value')
    .eq('key', 'ora_evolution_stats')
    .single();

  // deno-lint-ignore no-explicit-any
  const stats = (statsMemory as any)?.value || {};

  // Get pattern counts
  const { count: totalPatterns } = await supabase
    .from('ora_creative_patterns')
    .select('*', { count: 'exact', head: true });

  const { count: promotedPatterns } = await supabase
    .from('ora_creative_patterns')
    .select('*', { count: 'exact', head: true })
    .eq('is_promoted', true);

  const { count: deprecatedPatterns } = await supabase
    .from('ora_creative_patterns')
    .select('*', { count: 'exact', head: true })
    .eq('is_deprecated', true);

  // Get memory count
  const { count: memoryEntries } = await supabase
    .from('ora_memory')
    .select('*', { count: 'exact', head: true })
    .eq('is_active', true);

  // Get evolution count
  const { count: evolutionCount } = await supabase
    .from('ora_evolution_log')
    .select('*', { count: 'exact', head: true });

  // Get last evolution
  const { data: lastEvolution } = await supabase
    .from('ora_evolution_log')
    .select('created_at')
    .order('created_at', { ascending: false })
    .limit(1)
    .single();

  // Get creative focus from core identity
  const { data: identityMemory } = await supabase
    .from('ora_memory')
    .select('value')
    .eq('key', 'ora_core_identity')
    .single();

  // deno-lint-ignore no-explicit-any
  const identity = (identityMemory as any)?.value || {};

  const status: OraStatus = {
    currentVersion: stats.current_version || 'v1.0.0',
    totalPatterns: totalPatterns || 0,
    promotedPatterns: promotedPatterns || 0,
    deprecatedPatterns: deprecatedPatterns || 0,
    memoryEntries: memoryEntries || 0,
    evolutionCount: evolutionCount || 0,
    // deno-lint-ignore no-explicit-any
    lastEvolution: (lastEvolution as any)?.created_at,
    creativeFocus: identity.specialties || ['visual design', 'brand identity', 'audio creation'],
  };

  return new Response(
    JSON.stringify(status),
    { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
  );
}

async function handleInjectKnowledge(
  supabase: SupabaseClientAny,
  key: string,
  value: unknown,
  category: string,
  importance: number
): Promise<Response> {
  if (!key || !value) {
    return new Response(
      JSON.stringify({ error: 'Key and value are required' }),
      { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );
  }

  const { data, error } = await supabase
    .from('ora_memory')
    .upsert({
      key,
      value,
      category: category || 'creative_knowledge',
      importance: importance || 5,
      source: 'admin_injection',
      updated_at: new Date().toISOString(),
    }, { onConflict: 'key' })
    .select()
    .single();

  if (error) {
    return new Response(
      JSON.stringify({ error: error.message }),
      { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );
  }

  return new Response(
    JSON.stringify({ success: true, memory: data }),
    { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
  );
}

async function handleQueryMemory(
  supabase: SupabaseClientAny,
  query?: string,
  category?: string,
  limit?: number
): Promise<Response> {
  let queryBuilder = supabase
    .from('ora_memory')
    .select('*')
    .eq('is_active', true)
    .order('importance', { ascending: false })
    .limit(limit || 20);

  if (category) {
    queryBuilder = queryBuilder.eq('category', category);
  }

  if (query) {
    queryBuilder = queryBuilder.ilike('key', `%${query}%`);
  }

  const { data, error } = await queryBuilder;

  if (error) {
    return new Response(
      JSON.stringify({ error: error.message }),
      { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );
  }

  // Update access counts
  // deno-lint-ignore no-explicit-any
  const memories = (data || []) as any[];
  if (memories.length > 0) {
    for (const memory of memories) {
      await supabase
        .from('ora_memory')
        .update({
          accessed_count: (memory.accessed_count || 0) + 1,
          last_accessed_at: new Date().toISOString(),
        })
        .eq('id', memory.id);
    }
  }

  return new Response(
    JSON.stringify({ memories: data }),
    { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
  );
}
