import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const supabase = createClient(
      Deno.env.get('SUPABASE_URL') ?? '',
      Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') ?? ''
    );

    const { projectId, loadTime, assetSize, visitorId } = await req.json();

    if (!projectId) {
      return new Response(
        JSON.stringify({ error: 'Project ID is required' }),
        { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    const today = new Date().toISOString().split('T')[0];

    // Check for existing record for today
    const { data: existing } = await supabase
      .from('project_analytics')
      .select('id, views, unique_visitors')
      .eq('project_id', projectId)
      .eq('date', today)
      .maybeSingle();

    if (existing) {
      // Update existing record
      const updates: Record<string, any> = {
        views: (existing.views || 0) + 1,
      };

      if (loadTime) updates.page_load_time = loadTime;
      if (assetSize) updates.asset_size_bytes = assetSize;

      await supabase
        .from('project_analytics')
        .update(updates)
        .eq('id', existing.id);
    } else {
      // Insert new record
      await supabase
        .from('project_analytics')
        .insert({
          project_id: projectId,
          date: today,
          views: 1,
          unique_visitors: 1,
          page_load_time: loadTime || null,
          asset_size_bytes: assetSize || null,
        });
    }

    return new Response(
      JSON.stringify({ success: true }),
      { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );

  } catch (error) {
    console.error('Analytics tracking error:', error);
    return new Response(
      JSON.stringify({ error: 'Failed to track analytics' }),
      { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );
  }
});
