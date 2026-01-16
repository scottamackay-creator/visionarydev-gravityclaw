import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const supabaseUrl = Deno.env.get('SUPABASE_URL')!;
    const supabaseKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;
    const supabase = createClient(supabaseUrl, supabaseKey);

    const { action } = await req.json();
    
    const results: Record<string, unknown> = {};

    if (action === 'daily' || action === 'all') {
      // Trigger daily evolution
      const evolveResponse = await fetch(`${supabaseUrl}/functions/v1/grok-evolve`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${supabaseKey}`,
        },
        body: JSON.stringify({ action: 'evolve', trigger: 'scheduled' }),
      });
      results.evolution = await evolveResponse.json();

      // Generate daily digest
      const digestResponse = await fetch(`${supabaseUrl}/functions/v1/grok-daily-digest`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${supabaseKey}`,
        },
        body: JSON.stringify({ action: 'generate' }),
      });
      results.digest = await digestResponse.json();

      // Trigger Aura's daily evolution
      const auraEvolveResponse = await fetch(`${supabaseUrl}/functions/v1/aura-evolve`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${supabaseKey}`,
        },
        body: JSON.stringify({ action: 'evolve', trigger: 'scheduled' }),
      });
      results.auraEvolution = await auraEvolveResponse.json();

      // Log scheduled run
      await supabase.from('grok_evolution_log').insert({
        evolution_type: 'scheduled',
        trigger: 'scheduler',
        version_tag: `scheduled-${new Date().toISOString().split('T')[0]}`,
      });
    }

    if (action === 'health' || action === 'all') {
      // Get evolution stats
      const { data: stats } = await supabase.rpc('get_grok_evolution_stats');
      
      // Get pattern health
      const { data: patterns } = await supabase
        .from('grok_pattern_success')
        .select('*')
        .eq('is_promoted', true)
        .order('success_rate', { ascending: false })
        .limit(10);

      // Get memory health
      const { data: memoryStats } = await supabase
        .from('grok_memory')
        .select('category, is_active')
        .eq('is_active', true);

      results.health = {
        stats,
        topPatterns: patterns,
        memoryCategories: memoryStats?.reduce((acc: Record<string, number>, m) => {
          acc[m.category] = (acc[m.category] || 0) + 1;
          return acc;
        }, {}),
        timestamp: new Date().toISOString(),
      };
    }

    if (action === 'cleanup') {
      // Archive old patterns with low success rates
      const { data: deprecated } = await supabase
        .from('grok_pattern_success')
        .update({ is_deprecated: true })
        .lt('success_rate', 0.3)
        .gt('total_uses', 10)
        .eq('is_deprecated', false)
        .select();

      // Clean old learning signals (older than 30 days)
      const thirtyDaysAgo = new Date(Date.now() - 30 * 24 * 60 * 60 * 1000).toISOString();
      const { count: cleanedSignals } = await supabase
        .from('grok_learning_signals')
        .delete()
        .lt('created_at', thirtyDaysAgo);

      results.cleanup = {
        deprecatedPatterns: deprecated?.length || 0,
        cleanedSignals: cleanedSignals || 0,
      };
    }

    return new Response(JSON.stringify({
      success: true,
      action,
      results,
      executedAt: new Date().toISOString(),
    }), {
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    });

  } catch (error: unknown) {
    const errorMessage = error instanceof Error ? error.message : 'Unknown error';
    console.error('Scheduler error:', error);
    return new Response(JSON.stringify({
      success: false,
      error: errorMessage,
    }), {
      status: 500,
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    });
  }
});
