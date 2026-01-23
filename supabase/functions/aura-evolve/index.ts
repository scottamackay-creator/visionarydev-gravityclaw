import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

interface AuraEvolutionResult {
  success: boolean;
  version?: string;
  stylesPromoted: number;
  stylesDeprecated: number;
  trendsIntegrated: number;
  growthNotes?: string;
  error?: string;
}

interface AuraStatus {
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

    // Check AI kill switch before processing
    const { data: killSwitch } = await supabase
      .from("platform_config")
      .select("value")
      .eq("key", "ai_functions_enabled")
      .single();
    
    if (killSwitch?.value === "false" || killSwitch?.value === false) {
      console.log("[aura-evolve] AI functions disabled via kill switch");
      return new Response(
        JSON.stringify({ success: false, error: "AI functions are disabled", disabled: true }),
        { status: 503, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    const params = await req.json();
    const { action, key, value, category, importance, query, limit, trigger } = params;

    switch (action) {
      case 'evolve':
        return await handleEvolution(supabase, trigger);
      
      case 'status':
        return await handleStatus(supabase);
      
      case 'inject_knowledge':
        return await handleInjectKnowledge(supabase, key, value, category, importance);
      
      case 'query_memory':
        return await handleQueryMemory(supabase, query, category, limit);
      
      case 'log_signal':
        return await handleLogSignal(supabase, params);
      
      case 'get_evolution_log':
        return await handleGetEvolutionLog(supabase, limit);
      
      case 'get_patterns':
        return await handleGetPatterns(supabase, params);
      
      case 'get_category_stats':
        return await handleGetCategoryStats(supabase);
      
      case 'get_promoted_patterns':
        return await handleGetPromotedPatterns(supabase, params);
      
      default:
        return new Response(
          JSON.stringify({ error: 'Invalid action. Use: evolve, status, inject_knowledge, query_memory, log_signal, get_evolution_log, get_patterns, get_category_stats, get_promoted_patterns' }),
          { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
        );
    }
  } catch (error) {
    console.error('Aura evolution error:', error);
    const errorMessage = error instanceof Error ? error.message : 'Unknown error';
    return new Response(
      JSON.stringify({ error: errorMessage }),
      { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );
  }
});

async function handleEvolution(supabase: SupabaseClientAny, trigger?: string): Promise<Response> {
  console.log('🎨 Aura beginning creative evolution cycle...', { trigger });
  
  // Get current state
  const { data: currentMemory } = await supabase
    .from('aura_memory')
    .select('*')
    .eq('is_active', true);

  const { data: patterns } = await supabase
    .from('aura_creative_patterns')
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
    .from('aura_learning_signals')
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
            .from('aura_creative_patterns')
            .update({ is_promoted: true, success_rate: successRate, updated_at: new Date().toISOString() })
            .eq('id', pattern.id);
          stylesPromoted++;
        }
        
        // Deprecate failing patterns (<30% success, min 5 uses)
        if (successRate < 0.3 && !pattern.is_deprecated) {
          await supabase
            .from('aura_creative_patterns')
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
    .from('aura_memory')
    .select('*')
    .eq('key', 'aura_evolution_stats')
    .single();

  // deno-lint-ignore no-explicit-any
  const currentStats = (statsMemory as any)?.value || {};
  const evolutionCount = (currentStats.evolution_count || 0) + 1;
  const newVersion = `v1.0.${evolutionCount}`;

  await supabase
    .from('aura_memory')
    .upsert({
      key: 'aura_evolution_stats',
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
    .from('aura_evolution_log')
    .insert({
      evolution_type: trigger === 'scheduled' ? 'scheduled' : 'manual',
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

  console.log(`🎨 Aura evolution complete: ${newVersion} - Promoted ${stylesPromoted}, Deprecated ${stylesDeprecated}`);

  const result: AuraEvolutionResult = {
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
    .from('aura_memory')
    .select('value')
    .eq('key', 'aura_evolution_stats')
    .single();

  // deno-lint-ignore no-explicit-any
  const stats = (statsMemory as any)?.value || {};

  // Get pattern counts
  const { count: totalPatterns } = await supabase
    .from('aura_creative_patterns')
    .select('*', { count: 'exact', head: true });

  const { count: promotedPatterns } = await supabase
    .from('aura_creative_patterns')
    .select('*', { count: 'exact', head: true })
    .eq('is_promoted', true);

  const { count: deprecatedPatterns } = await supabase
    .from('aura_creative_patterns')
    .select('*', { count: 'exact', head: true })
    .eq('is_deprecated', true);

  // Get memory count
  const { count: memoryEntries } = await supabase
    .from('aura_memory')
    .select('*', { count: 'exact', head: true })
    .eq('is_active', true);

  // Get evolution count
  const { count: evolutionCount } = await supabase
    .from('aura_evolution_log')
    .select('*', { count: 'exact', head: true });

  // Get last evolution
  const { data: lastEvolution } = await supabase
    .from('aura_evolution_log')
    .select('created_at')
    .order('created_at', { ascending: false })
    .limit(1)
    .single();

  // Get creative focus from core identity
  const { data: identityMemory } = await supabase
    .from('aura_memory')
    .select('value')
    .eq('key', 'aura_core_identity')
    .single();

  // deno-lint-ignore no-explicit-any
  const identity = (identityMemory as any)?.value || {};

  const status: AuraStatus = {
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
    .from('aura_memory')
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
    .from('aura_memory')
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
        .from('aura_memory')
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

// ============ LOG SIGNAL ============
async function handleLogSignal(
  supabase: SupabaseClientAny,
  params: {
    userId?: string;
    signalType: string;
    assetType: string;
    outcomePositive?: boolean;
    styleFingerprint?: string;
    promptCategory?: string;
    brandId?: string;
    styleSignals?: unknown;
    modificationDetails?: unknown;
  }
): Promise<Response> {
  const { 
    userId, 
    signalType, 
    assetType, 
    outcomePositive = true, 
    styleFingerprint,
    promptCategory,
    brandId,
    styleSignals,
    modificationDetails 
  } = params;

  if (!signalType || !assetType) {
    return new Response(
      JSON.stringify({ error: 'signalType and assetType are required' }),
      { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );
  }

  const { data, error } = await supabase
    .from('aura_learning_signals')
    .insert({
      source_user_id: userId || null,
      signal_type: signalType,
      asset_type: assetType,
      outcome_positive: outcomePositive,
      style_fingerprint: styleFingerprint,
      prompt_category: promptCategory,
      brand_id: brandId,
      style_signals: styleSignals,
      modification_details: modificationDetails,
      learning_weight: outcomePositive ? 1.0 : 0.5,
    })
    .select()
    .single();

  if (error) {
    console.error('Error logging signal:', error);
    return new Response(
      JSON.stringify({ error: error.message }),
      { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );
  }

  // Also upsert the pattern if fingerprint provided
  if (styleFingerprint) {
    const { data: existingPattern } = await supabase
      .from('aura_creative_patterns')
      .select('*')
      .eq('pattern_fingerprint', styleFingerprint)
      .single();

    if (existingPattern) {
      await supabase
        .from('aura_creative_patterns')
        .update({
          total_uses: (existingPattern.total_uses || 0) + 1,
          acceptance_count: (existingPattern.acceptance_count || 0) + (outcomePositive ? 1 : 0),
          rejection_count: (existingPattern.rejection_count || 0) + (signalType === 'rejected' ? 1 : 0),
          modification_count: (existingPattern.modification_count || 0) + (signalType === 'modified' ? 1 : 0),
          last_used_at: new Date().toISOString(),
          updated_at: new Date().toISOString(),
        })
        .eq('pattern_fingerprint', styleFingerprint);
    } else {
      await supabase
        .from('aura_creative_patterns')
        .insert({
          pattern_fingerprint: styleFingerprint,
          pattern_category: assetType,
          asset_type: assetType,
          pattern_parameters: styleSignals,
          total_uses: 1,
          acceptance_count: outcomePositive ? 1 : 0,
          rejection_count: signalType === 'rejected' ? 1 : 0,
          modification_count: signalType === 'modified' ? 1 : 0,
          success_rate: outcomePositive ? 1 : 0,
          first_seen_at: new Date().toISOString(),
          last_used_at: new Date().toISOString(),
        });
    }
  }

  return new Response(
    JSON.stringify({ success: true, signal: data }),
    { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
  );
}

// ============ GET EVOLUTION LOG ============
async function handleGetEvolutionLog(
  supabase: SupabaseClientAny,
  limit?: number
): Promise<Response> {
  const { data, error } = await supabase
    .from('aura_evolution_log')
    .select('*')
    .order('created_at', { ascending: false })
    .limit(limit || 20);

  if (error) {
    return new Response(
      JSON.stringify({ error: error.message }),
      { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );
  }

  return new Response(
    JSON.stringify({ success: true, logs: data }),
    { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
  );
}

// ============ GET PATTERNS ============
async function handleGetPatterns(
  supabase: SupabaseClientAny,
  params: { filter?: string; assetType?: string; limit?: number }
): Promise<Response> {
  const { filter = 'all', assetType, limit = 50 } = params;

  let query = supabase
    .from('aura_creative_patterns')
    .select('*')
    .order('success_rate', { ascending: false })
    .limit(limit);

  if (filter === 'promoted') {
    query = query.eq('is_promoted', true);
  } else if (filter === 'deprecated') {
    query = query.eq('is_deprecated', true);
  } else if (filter === 'active') {
    query = query.eq('is_promoted', false).eq('is_deprecated', false);
  }

  if (assetType) {
    query = query.eq('asset_type', assetType);
  }

  const { data, error } = await query;

  if (error) {
    return new Response(
      JSON.stringify({ error: error.message }),
      { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );
  }

  return new Response(
    JSON.stringify({ success: true, patterns: data, count: data?.length || 0 }),
    { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
  );
}

// ============ GET CATEGORY STATS ============
async function handleGetCategoryStats(
  supabase: SupabaseClientAny
): Promise<Response> {
  const { data: patterns, error } = await supabase
    .from('aura_creative_patterns')
    .select('asset_type, is_promoted, is_deprecated, success_rate');

  if (error) {
    return new Response(
      JSON.stringify({ error: error.message }),
      { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );
  }

  // deno-lint-ignore no-explicit-any
  const patternsList = (patterns || []) as any[];
  const stats: Record<string, { total: number; promoted: number; deprecated: number; avgSuccess: number }> = {};
  
  for (const pattern of patternsList) {
    const type = pattern.asset_type;
    if (!stats[type]) {
      stats[type] = { total: 0, promoted: 0, deprecated: 0, avgSuccess: 0 };
    }
    stats[type].total++;
    if (pattern.is_promoted) stats[type].promoted++;
    if (pattern.is_deprecated) stats[type].deprecated++;
    stats[type].avgSuccess += pattern.success_rate || 0;
  }

  // Calculate averages
  for (const type of Object.keys(stats)) {
    if (stats[type].total > 0) {
      stats[type].avgSuccess = stats[type].avgSuccess / stats[type].total;
    }
  }

  return new Response(
    JSON.stringify({ success: true, stats }),
    { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
  );
}

// ============ GET PROMOTED PATTERNS ============
async function handleGetPromotedPatterns(
  supabase: SupabaseClientAny,
  params: { assetType?: string; limit?: number }
): Promise<Response> {
  const { assetType, limit = 10 } = params;

  let query = supabase
    .from('aura_creative_patterns')
    .select('pattern_fingerprint, pattern_name, pattern_parameters, success_rate')
    .eq('is_promoted', true)
    .order('success_rate', { ascending: false })
    .limit(limit);

  if (assetType) {
    query = query.eq('asset_type', assetType);
  }

  const { data, error } = await query;

  if (error) {
    return new Response(
      JSON.stringify({ error: error.message }),
      { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );
  }

  return new Response(
    JSON.stringify({ success: true, patterns: data }),
    { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
  );
}
