import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

interface LexEvolveRequest {
  action: "evolve" | "log_signal" | "query_memory" | "inject_knowledge" | "status";
  data?: Record<string, unknown>;
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const authHeader = req.headers.get("Authorization");
    if (!authHeader) {
      return new Response(
        JSON.stringify({ error: "Missing authorization header" }),
        { status: 401, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    const supabaseUrl = Deno.env.get("SUPABASE_URL")!;
    const supabaseServiceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
    const supabaseAnonKey = Deno.env.get("SUPABASE_ANON_KEY")!;

    const userClient = createClient(supabaseUrl, supabaseAnonKey, {
      global: { headers: { Authorization: authHeader } },
    });

    const adminClient = createClient(supabaseUrl, supabaseServiceKey);

    const { data: { user }, error: userError } = await userClient.auth.getUser();
    if (userError || !user) {
      return new Response(
        JSON.stringify({ error: "Unauthorized" }),
        { status: 401, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    const body: LexEvolveRequest = await req.json();
    const { action, data } = body;

    switch (action) {
      case "evolve":
        return await runEvolution(adminClient);
      
      case "log_signal":
        return await logLearningSignal(adminClient, user.id, data);
      
      case "query_memory":
        return await queryMemory(adminClient, data);
      
      case "inject_knowledge":
        return await injectKnowledge(adminClient, data);
      
      case "status":
        return await getEvolutionStatus(adminClient);
      
      default:
        return new Response(
          JSON.stringify({ error: "Invalid action" }),
          { status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" } }
        );
    }
  } catch (error) {
    console.error("Lex Evolve error:", error);
    return new Response(
      JSON.stringify({ error: "An error occurred during evolution" }),
      { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  }
});

// deno-lint-ignore no-explicit-any
async function runEvolution(supabase: any) {
  console.log("🧬 Lex Evolution cycle starting...");
  
  const sevenDaysAgo = new Date();
  sevenDaysAgo.setDate(sevenDaysAgo.getDate() - 7);

  // Get recent learning signals
  const { data: signals } = await supabase
    .from("lex_learning_signals")
    .select("*")
    .gte("created_at", sevenDaysAgo.toISOString())
    .order("created_at", { ascending: false });

  // Get current patterns
  const { data: patterns } = await supabase
    .from("lex_compliance_patterns")
    .select("*")
    .eq("is_deprecated", false);

  // Analyze signals to update patterns
  const patternUpdates: Record<string, { accepted: number; rejected: number }> = {};
  
  for (const signal of signals || []) {
    const fingerprint = `${signal.regulation_code || "general"}_${signal.finding_type || "unknown"}`;
    if (!patternUpdates[fingerprint]) {
      patternUpdates[fingerprint] = { accepted: 0, rejected: 0 };
    }
    if (signal.outcome_positive) {
      patternUpdates[fingerprint].accepted += signal.learning_weight || 1;
    } else {
      patternUpdates[fingerprint].rejected += signal.learning_weight || 1;
    }
  }

  let patternsPromoted = 0;
  let patternsDeprecated = 0;

  // Update or create patterns based on signals
  for (const [fingerprint, counts] of Object.entries(patternUpdates)) {
    const total = counts.accepted + counts.rejected;
    const successRate = total > 0 ? counts.accepted / total : 0.5;

    const existingPattern = (patterns || []).find(
      (p: { pattern_fingerprint: string }) => p.pattern_fingerprint === fingerprint
    );

    if (existingPattern) {
      const newAcceptance = existingPattern.acceptance_count + Math.round(counts.accepted);
      const newRejection = existingPattern.rejection_count + Math.round(counts.rejected);
      const newTotal = newAcceptance + newRejection;
      const newSuccessRate = newTotal > 0 ? newAcceptance / newTotal : 0.5;

      // Promote patterns with >80% success rate and >10 uses
      const shouldPromote = newSuccessRate >= 0.8 && newTotal >= 10 && !existingPattern.is_promoted;
      // Deprecate patterns with <20% success rate and >10 uses
      const shouldDeprecate = newSuccessRate <= 0.2 && newTotal >= 10;

      if (shouldPromote) patternsPromoted++;
      if (shouldDeprecate) patternsDeprecated++;

      await supabase
        .from("lex_compliance_patterns")
        .update({
          acceptance_count: newAcceptance,
          rejection_count: newRejection,
          success_rate: newSuccessRate,
          total_uses: existingPattern.total_uses + 1,
          is_promoted: existingPattern.is_promoted || shouldPromote,
          is_deprecated: shouldDeprecate,
          last_used_at: new Date().toISOString(),
        })
        .eq("id", existingPattern.id);
    } else if (total >= 3) {
      // Create new pattern if we have enough data
      await supabase
        .from("lex_compliance_patterns")
        .insert({
          pattern_fingerprint: fingerprint,
          pattern_name: fingerprint.replace(/_/g, " "),
          pattern_type: "finding",
          regulation_codes: fingerprint.includes("_") ? [fingerprint.split("_")[0]] : [],
          total_uses: Math.round(total),
          acceptance_count: Math.round(counts.accepted),
          rejection_count: Math.round(counts.rejected),
          success_rate: successRate,
        });
    }
  }

  // Generate version tag
  const versionTag = `lex-${new Date().toISOString().slice(0, 10)}-${Date.now().toString(36)}`;

  // Get before state
  const { data: memoryCount } = await supabase
    .from("lex_memory")
    .select("id", { count: "exact" });

  const { data: patternCount } = await supabase
    .from("lex_compliance_patterns")
    .select("id", { count: "exact" });

  // Log evolution
  await supabase.from("lex_evolution_log").insert({
    evolution_type: "triggered",
    trigger: "manual",
    version_tag: versionTag,
    before_state: {
      memory_entries: memoryCount?.length || 0,
      patterns: patternCount?.length || 0,
      signals_analyzed: (signals || []).length,
    },
    after_state: {
      patterns_promoted: patternsPromoted,
      patterns_deprecated: patternsDeprecated,
    },
    patterns_promoted: patternsPromoted,
    patterns_deprecated: patternsDeprecated,
    growth_notes: `Analyzed ${(signals || []).length} learning signals. Promoted ${patternsPromoted} patterns, deprecated ${patternsDeprecated}.`,
  });

  console.log(`✅ Evolution complete: v${versionTag}`);

  return new Response(
    JSON.stringify({
      success: true,
      version_tag: versionTag,
      patterns_promoted: patternsPromoted,
      patterns_deprecated: patternsDeprecated,
      signals_analyzed: (signals || []).length,
    }),
    { headers: { ...corsHeaders, "Content-Type": "application/json" } }
  );
}

// deno-lint-ignore no-explicit-any
async function logLearningSignal(supabase: any, userId: string, data: any) {
  const { signalType, regulationCode, findingType, outcomePositive, projectId, context } = data || {};

  if (!signalType) {
    return new Response(
      JSON.stringify({ error: "Signal type is required" }),
      { status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  }

  const { error } = await supabase.from("lex_learning_signals").insert({
    source_user_id: userId,
    source_project_id: projectId || null,
    signal_type: signalType,
    regulation_code: regulationCode || null,
    finding_type: findingType || null,
    outcome_positive: outcomePositive ?? true,
    learning_weight: 1.0,
    context: context || null,
  });

  if (error) throw error;

  console.log(`📊 Learning signal logged: ${signalType} for ${regulationCode || "general"}`);

  return new Response(
    JSON.stringify({ success: true }),
    { headers: { ...corsHeaders, "Content-Type": "application/json" } }
  );
}

// deno-lint-ignore no-explicit-any
async function queryMemory(supabase: any, data: any) {
  const { key, category, limit = 50 } = data || {};

  let query = supabase
    .from("lex_memory")
    .select("*")
    .eq("is_active", true)
    .order("importance", { ascending: false })
    .limit(limit);

  if (key) {
    query = query.ilike("key", `%${key}%`);
  }
  if (category) {
    query = query.eq("category", category);
  }

  const { data: memories, error } = await query;
  if (error) throw error;

  return new Response(
    JSON.stringify({ success: true, memories }),
    { headers: { ...corsHeaders, "Content-Type": "application/json" } }
  );
}

// deno-lint-ignore no-explicit-any
async function injectKnowledge(supabase: any, data: any) {
  const { key, value, category, importance = 5 } = data || {};

  if (!key || !value || !category) {
    return new Response(
      JSON.stringify({ error: "Key, value, and category are required" }),
      { status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  }

  // Upsert knowledge entry
  const { error } = await supabase
    .from("lex_memory")
    .upsert({
      key,
      value,
      category,
      importance,
      updated_at: new Date().toISOString(),
    }, { onConflict: "key" });

  if (error) throw error;

  console.log(`💉 Knowledge injected: ${key}`);

  return new Response(
    JSON.stringify({ success: true }),
    { headers: { ...corsHeaders, "Content-Type": "application/json" } }
  );
}

// deno-lint-ignore no-explicit-any
async function getEvolutionStatus(supabase: any) {
  // Get latest evolution
  const { data: latestEvolution } = await supabase
    .from("lex_evolution_log")
    .select("*")
    .order("created_at", { ascending: false })
    .limit(1)
    .single();

  // Get counts
  const { count: evolutionCount } = await supabase
    .from("lex_evolution_log")
    .select("*", { count: "exact", head: true });

  const { count: memoryCount } = await supabase
    .from("lex_memory")
    .select("*", { count: "exact", head: true })
    .eq("is_active", true);

  const { count: signalCount } = await supabase
    .from("lex_learning_signals")
    .select("*", { count: "exact", head: true });

  const { data: patternStats } = await supabase
    .from("lex_compliance_patterns")
    .select("is_promoted, is_deprecated");

  const promoted = (patternStats || []).filter((p: { is_promoted: boolean }) => p.is_promoted).length;
  const deprecated = (patternStats || []).filter((p: { is_deprecated: boolean }) => p.is_deprecated).length;

  return new Response(
    JSON.stringify({
      success: true,
      stats: {
        total_evolutions: evolutionCount || 0,
        latest_version: latestEvolution?.version_tag || null,
        patterns_promoted: promoted,
        patterns_deprecated: deprecated,
        knowledge_entries: memoryCount || 0,
        learning_signals_count: signalCount || 0,
      },
      latest_evolution: latestEvolution,
    }),
    { headers: { ...corsHeaders, "Content-Type": "application/json" } }
  );
}
