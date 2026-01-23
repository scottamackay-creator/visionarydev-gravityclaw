import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

// This function runs nightly to aggregate learning data and update insights
Deno.serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const supabaseUrl = Deno.env.get("SUPABASE_URL")!;
    const supabaseServiceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
    const supabase = createClient(supabaseUrl, supabaseServiceKey);

    // Check AI kill switch before processing
    const { data: killSwitch } = await supabase
      .from("platform_config")
      .select("value")
      .eq("key", "ai_functions_enabled")
      .single();
    
    if (killSwitch?.value === "false" || killSwitch?.value === false) {
      console.log("[grok-daily-digest] AI functions disabled via kill switch");
      return new Response(
        JSON.stringify({ success: false, error: "AI functions are disabled", disabled: true }),
        { status: 503, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    const today = new Date().toISOString().split('T')[0];
    const yesterday = new Date(Date.now() - 24 * 60 * 60 * 1000).toISOString().split('T')[0];

    // 1. Count total interactions from yesterday
    const { count: totalInteractions } = await supabase
      .from('grok_learning_signals')
      .select('*', { count: 'exact', head: true })
      .gte('created_at', yesterday)
      .lt('created_at', today);

    // 2. Get patterns discovered (new unique fingerprints)
    const { data: newPatterns } = await supabase
      .from('grok_pattern_success')
      .select('id')
      .gte('first_seen_at', yesterday)
      .lt('first_seen_at', today);

    const patternsDiscovered = newPatterns?.length || 0;

    // 3. Count patterns promoted today
    const { data: promotedPatterns } = await supabase
      .from('grok_pattern_success')
      .select('id, pattern_name, pattern_category, success_rate')
      .eq('is_promoted', true)
      .order('success_rate', { ascending: false })
      .limit(10);

    const patternsPromoted = promotedPatterns?.filter(p => p.success_rate >= 0.9).length || 0;

    // 4. Count patterns deprecated today
    const { data: deprecatedPatterns } = await supabase
      .from('grok_pattern_success')
      .select('id')
      .eq('is_deprecated', true);

    const patternsDeprecated = deprecatedPatterns?.length || 0;

    // 5. Get top performing patterns
    const { data: topPatterns } = await supabase
      .from('grok_pattern_success')
      .select('pattern_name, pattern_category, success_rate, total_uses')
      .gte('total_uses', 5)
      .order('success_rate', { ascending: false })
      .limit(5);

    // 6. Get trending categories
    const { data: categoryData } = await supabase
      .from('grok_learning_signals')
      .select('prompt_category')
      .gte('created_at', yesterday)
      .lt('created_at', today);

    const categoryCounts: Record<string, number> = {};
    categoryData?.forEach(item => {
      if (item.prompt_category) {
        categoryCounts[item.prompt_category] = (categoryCounts[item.prompt_category] || 0) + 1;
      }
    });

    const trendingCategories = Object.entries(categoryCounts)
      .sort((a, b) => b[1] - a[1])
      .slice(0, 5)
      .map(([category, count]) => ({ category, count }));

    // 7. Get common issues (patterns with low success)
    const { data: issuePatterns } = await supabase
      .from('grok_pattern_success')
      .select('pattern_name, pattern_category, success_rate, total_uses')
      .gte('total_uses', 3)
      .lte('success_rate', 0.5)
      .order('success_rate', { ascending: true })
      .limit(5);

    // 8. Store daily insights
    await supabase
      .from('grok_daily_insights')
      .upsert({
        insight_date: today,
        total_interactions: totalInteractions || 0,
        patterns_discovered: patternsDiscovered,
        patterns_promoted: patternsPromoted,
        patterns_deprecated: patternsDeprecated,
        top_patterns: topPatterns || [],
        trending_categories: trendingCategories,
        common_issues: issuePatterns || [],
      }, {
        onConflict: 'insight_date',
      });

    // 9. Auto-promote high-performing patterns
    const { data: candidatesForPromotion } = await supabase
      .from('grok_pattern_success')
      .select('id, pattern_name, success_rate, total_uses, min_uses_for_promotion')
      .eq('is_promoted', false)
      .eq('is_deprecated', false)
      .gte('success_rate', 0.9);

    let promoted = 0;
    if (candidatesForPromotion) {
      for (const pattern of candidatesForPromotion) {
        if (pattern.total_uses >= pattern.min_uses_for_promotion) {
          await supabase
            .from('grok_pattern_success')
            .update({ is_promoted: true })
            .eq('id', pattern.id);
          promoted++;
        }
      }
    }

    // 10. Check for patterns to deprecate
    const { data: candidatesForDeprecation } = await supabase
      .from('grok_pattern_success')
      .select('id')
      .eq('is_deprecated', false)
      .lte('success_rate', 0.3)
      .gte('total_uses', 5);

    let deprecated = 0;
    if (candidatesForDeprecation) {
      for (const pattern of candidatesForDeprecation) {
        await supabase
          .from('grok_pattern_success')
          .update({ is_deprecated: true })
          .eq('id', pattern.id);
        deprecated++;
      }
    }

    return new Response(
      JSON.stringify({
        success: true,
        date: today,
        summary: {
          totalInteractions: totalInteractions || 0,
          patternsDiscovered,
          patternsPromoted: promoted,
          patternsDeprecated: deprecated,
          topPatternsCount: topPatterns?.length || 0,
          trendingCategoriesCount: trendingCategories.length,
          issuesIdentified: issuePatterns?.length || 0,
        },
      }),
      { headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );

  } catch (error) {
    console.error('Error in grok-daily-digest:', error);
    return new Response(
      JSON.stringify({ error: error instanceof Error ? error.message : 'Unknown error' }),
      { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  }
});
