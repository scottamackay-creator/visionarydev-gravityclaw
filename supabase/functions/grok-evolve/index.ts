import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

interface EvolutionRequest {
  action: "evolve" | "status" | "inject_knowledge" | "query_memory";
  data?: Record<string, unknown>;
}

interface LearningSignal {
  id: string;
  signal_type: string;
  outcome_positive: boolean | null;
  created_at: string;
}

interface PatternStats {
  id: string;
  pattern_fingerprint: string;
  pattern_category: string;
  total_uses: number;
  success_rate: number;
  is_promoted: boolean;
  is_deprecated: boolean;
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const supabaseUrl = Deno.env.get("SUPABASE_URL")!;
    const supabaseServiceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
    // deno-lint-ignore no-explicit-any
    const supabase: any = createClient(supabaseUrl, supabaseServiceKey);

    // Check AI kill switch before processing
    const { data: killSwitch } = await supabase
      .from("platform_config")
      .select("value")
      .eq("key", "ai_functions_enabled")
      .single();
    
    if (killSwitch?.value === "false" || killSwitch?.value === false) {
      console.log("[grok-evolve] AI functions disabled via kill switch");
      return new Response(
        JSON.stringify({ success: false, error: "AI functions are disabled", disabled: true }),
        { status: 503, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    const body: EvolutionRequest = await req.json();
    const { action, data } = body;

    switch (action) {
      case "evolve":
        return await performEvolution(supabase);
      
      case "status":
        return await getEvolutionStatus(supabase);
      
      case "inject_knowledge":
        return await injectKnowledge(supabase, data as { key: string; value: unknown; category: string; importance?: number });
      
      case "query_memory":
        return await queryMemory(supabase, data as { key?: string; category?: string; limit?: number });
      
      default:
        return new Response(
          JSON.stringify({ error: "Invalid action" }),
          { status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" } }
        );
    }
  } catch (error) {
    console.error("Grok Evolution error:", error);
    return new Response(
      JSON.stringify({ error: "Evolution process failed", details: error instanceof Error ? error.message : "Unknown error" }),
      { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  }
});

// deno-lint-ignore no-explicit-any
async function performEvolution(supabase: any) {
  const evolutionId = crypto.randomUUID();
  const startTime = Date.now();

  console.log(`[Evolution ${evolutionId}] Starting evolution cycle...`);

  try {
    // 1. Get evolution config from memory
    const { data: configData } = await supabase
      .from("grok_memory")
      .select("value")
      .eq("key", "evolution_config")
      .maybeSingle();

    const config = configData?.value || {
      min_success_rate_for_promotion: 0.9,
      max_failure_rate_for_deprecation: 0.3,
      min_uses_for_promotion: 10,
    };

    // 2. Analyze recent learning signals
    const { data: recentSignals } = await supabase
      .from("grok_learning_signals")
      .select("*")
      .gte("created_at", new Date(Date.now() - 7 * 24 * 60 * 60 * 1000).toISOString())
      .order("created_at", { ascending: false })
      .limit(1000);

    const typedSignals = (recentSignals || []) as LearningSignal[];

    // 3. Get current pattern statistics
    const { data: patterns } = await supabase
      .from("grok_pattern_success")
      .select("*")
      .eq("is_deprecated", false);

    const typedPatterns = (patterns || []) as PatternStats[];

    // 4. Identify patterns to promote/deprecate
    const patternsToPromote: string[] = [];
    const patternsToDeprecate: string[] = [];

    for (const pattern of typedPatterns) {
      if (
        !pattern.is_promoted &&
        pattern.total_uses >= (config.min_uses_for_promotion || 10) &&
        pattern.success_rate >= (config.min_success_rate_for_promotion || 0.9)
      ) {
        patternsToPromote.push(pattern.pattern_fingerprint);
      }
      
      if (
        pattern.total_uses >= 5 &&
        pattern.success_rate < (config.max_failure_rate_for_deprecation || 0.3)
      ) {
        patternsToDeprecate.push(pattern.pattern_fingerprint);
      }
    }

    // 5. Promote successful patterns
    if (patternsToPromote.length > 0) {
      await supabase
        .from("grok_pattern_success")
        .update({ is_promoted: true, updated_at: new Date().toISOString() })
        .in("pattern_fingerprint", patternsToPromote);

      console.log(`[Evolution ${evolutionId}] Promoted ${patternsToPromote.length} patterns`);
    }

    // 6. Deprecate failing patterns
    if (patternsToDeprecate.length > 0) {
      await supabase
        .from("grok_pattern_success")
        .update({ is_deprecated: true, updated_at: new Date().toISOString() })
        .in("pattern_fingerprint", patternsToDeprecate);

      console.log(`[Evolution ${evolutionId}] Deprecated ${patternsToDeprecate.length} patterns`);
    }

    // 7. Query web for latest trends (using Lovable AI Gateway with timeout)
    let webTrends: string[] = [];
    try {
      const controller = new AbortController();
      const timeoutId = setTimeout(() => controller.abort(), 30000);

      const trendResponse = await fetch("https://ai.gateway.lovable.dev/v1/chat/completions", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "X-Lovable-Project-Id": Deno.env.get("PROJECT_ID") || Deno.env.get("SUPABASE_PROJECT_ID") || "",
        },
        body: JSON.stringify({
          model: "perplexity/sonar",
          messages: [{
            role: "user",
            content: "What are the top 5 web design and app building trends for 2026? Focus on UI/UX patterns, color schemes, and interaction patterns. Be concise."
          }],
          max_tokens: 500,
        }),
        signal: controller.signal,
      });

      clearTimeout(timeoutId);

      if (trendResponse.ok) {
        const trendData = await trendResponse.json();
        const trendContent = trendData.choices?.[0]?.message?.content || "";
        
        // Store trends in web knowledge
        await supabase.from("grok_web_knowledge").upsert({
          topic: "2026_design_trends",
          category: "design_trend",
          summary: trendContent,
          source_name: "AI Research",
          last_verified_at: new Date().toISOString(),
          is_outdated: false,
        }, { onConflict: "topic" });

        webTrends = [trendContent.substring(0, 200)];
        console.log(`[Evolution ${evolutionId}] Integrated web trends`);
      }
    } catch (error) {
      const errMsg = error instanceof Error && error.name === "AbortError" ? "timeout" : error;
      console.log(`[Evolution ${evolutionId}] Web trend fetch skipped:`, errMsg);
    }

    // 8. Calculate new version tag
    const { data: lastEvolution } = await supabase
      .from("grok_evolution_log")
      .select("version_tag")
      .order("created_at", { ascending: false })
      .limit(1)
      .maybeSingle();

    const lastVersion = lastEvolution?.version_tag || "2.0.0";
    const versionParts = lastVersion.split(".").map(Number);
    versionParts[2] = (versionParts[2] || 0) + 1;
    const newVersion = versionParts.join(".");

    // 9. Log the evolution
    await supabase.from("grok_evolution_log").insert({
      evolution_type: "scheduled",
      trigger: "auto",
      version_tag: newVersion,
      interaction_count_at_evolution: typedSignals.length,
      patterns_promoted: patternsToPromote.length,
      patterns_deprecated: patternsToDeprecate.length,
      web_trends_integrated: webTrends.length,
      before_state: {
        total_patterns: typedPatterns.length,
        promoted_count: typedPatterns.filter(p => p.is_promoted).length,
      },
      after_state: {
        total_patterns: typedPatterns.length,
        promoted_count: typedPatterns.filter(p => p.is_promoted).length + patternsToPromote.length,
        new_trends: webTrends,
      },
      success_metrics: {
        duration_ms: Date.now() - startTime,
        signals_analyzed: typedSignals.length,
      },
    });

    // 10. Update core identity version in memory
    await supabase
      .from("grok_memory")
      .update({ 
        value: { name: "Gabriel", role: "Supreme App Builder", version: newVersion },
        version: parseInt(newVersion.replace(/\./g, "")),
        updated_at: new Date().toISOString(),
      })
      .eq("key", "core_identity");

    return new Response(
      JSON.stringify({
        success: true,
        evolutionId,
        newVersion,
        patternsPromoted: patternsToPromote.length,
        patternsDeprecated: patternsToDeprecate.length,
        webTrendsIntegrated: webTrends.length,
        durationMs: Date.now() - startTime,
      }),
      { headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  } catch (error) {
    console.error(`[Evolution ${evolutionId}] Failed:`, error);
    throw error;
  }
}

// deno-lint-ignore no-explicit-any
async function getEvolutionStatus(supabase: any) {
  // Get evolution stats via direct query (RPC may not exist)
  let stats: Record<string, unknown> = {};
  try {
    const { count: evolutionCount } = await supabase
      .from("grok_evolution_log")
      .select("*", { count: "exact", head: true });
    
    const { data: latestEvolution } = await supabase
      .from("grok_evolution_log")
      .select("version_tag, created_at")
      .order("created_at", { ascending: false })
      .limit(1)
      .maybeSingle();
    
    stats = {
      total_evolutions: evolutionCount || 0,
      current_version: latestEvolution?.version_tag || "2.0.0",
      last_evolution_at: latestEvolution?.created_at || null,
    };
  } catch {
    console.log("Evolution stats query failed, using defaults");
  }

  // Get recent evolutions
  const { data: recentEvolutions } = await supabase
    .from("grok_evolution_log")
    .select("*")
    .order("created_at", { ascending: false })
    .limit(5);

  // Get memory stats
  const { data: memoryStats } = await supabase
    .from("grok_memory")
    .select("category")
    .eq("is_active", true);

  const memoryCounts: Record<string, number> = {};
  (memoryStats || []).forEach((m: { category: string }) => {
    memoryCounts[m.category] = (memoryCounts[m.category] || 0) + 1;
  });

  // Get pattern stats
  const { data: patternStats } = await supabase
    .from("grok_pattern_success")
    .select("is_promoted, is_deprecated");

  const patternCounts = {
    total: (patternStats || []).length,
    promoted: (patternStats || []).filter((p: { is_promoted: boolean }) => p.is_promoted).length,
    deprecated: (patternStats || []).filter((p: { is_deprecated: boolean }) => p.is_deprecated).length,
  };

  return new Response(
    JSON.stringify({
      stats,
      recentEvolutions: recentEvolutions || [],
      memoryCounts,
      patternCounts,
    }),
    { headers: { ...corsHeaders, "Content-Type": "application/json" } }
  );
}

// deno-lint-ignore no-explicit-any
async function injectKnowledge(
  supabase: any,
  data: { key: string; value: unknown; category: string; importance?: number }
) {
  const { key, value, category, importance = 5 } = data;

  const { data: result, error } = await supabase
    .from("grok_memory")
    .upsert({
      key,
      value,
      category,
      importance,
      source: "admin",
      updated_at: new Date().toISOString(),
    }, { onConflict: "key" })
    .select()
    .single();

  if (error) throw error;

  return new Response(
    JSON.stringify({ success: true, memory: result }),
    { headers: { ...corsHeaders, "Content-Type": "application/json" } }
  );
}

// deno-lint-ignore no-explicit-any
async function queryMemory(
  supabase: any,
  data: { key?: string; category?: string; limit?: number }
) {
  let query = supabase
    .from("grok_memory")
    .select("*")
    .eq("is_active", true)
    .order("importance", { ascending: false });

  if (data.key) {
    query = query.ilike("key", `%${data.key}%`);
  }
  if (data.category) {
    query = query.eq("category", data.category);
  }
  if (data.limit) {
    query = query.limit(data.limit);
  } else {
    query = query.limit(20);
  }

  const { data: memories, error } = await query;

  if (error) throw error;

  // Update access counts directly instead of using RPC
  const ids = (memories || []).map((m: { id: string }) => m.id);
  if (ids.length > 0) {
    // Update access timestamp for each memory (skip increment for simplicity)
    for (const id of ids) {
      await supabase
        .from("grok_memory")
        .update({ last_accessed_at: new Date().toISOString() })
        .eq("id", id);
    }
  }

  return new Response(
    JSON.stringify({ memories: memories || [] }),
    { headers: { ...corsHeaders, "Content-Type": "application/json" } }
  );
}
