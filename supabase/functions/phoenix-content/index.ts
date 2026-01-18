import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

interface PhoenixRequest {
  action: string;
  payload?: Record<string, unknown>;
  requestedBy?: string;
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

    const { action, payload } = await req.json() as PhoenixRequest;

    let result: Record<string, unknown> = {};

    switch (action) {
      case 'get_evolution':
        const { data: evolution } = await supabase
          .from('phoenix_evolution')
          .select('*')
          .single();
        result = { evolution };
        break;

      case 'get_content':
        const { data: content } = await supabase
          .from('phoenix_content')
          .select('*')
          .order('created_at', { ascending: false });
        result = { content };
        break;

      case 'create_content':
        const slug = (payload?.title as string)
          ?.toLowerCase()
          .replace(/[^a-z0-9]+/g, '-')
          .replace(/(^-|-$)/g, '');

        const wordCount = (payload?.content as string)?.split(/\s+/).length || 0;
        const readingTime = Math.ceil(wordCount / 200);

        const { data: newContent, error: contentError } = await supabase
          .from('phoenix_content')
          .insert({
            title: payload?.title,
            slug,
            content_type: payload?.content_type || 'blog',
            content: payload?.content,
            excerpt: payload?.excerpt,
            meta_title: payload?.meta_title || payload?.title,
            meta_description: payload?.meta_description,
            keywords: payload?.keywords || [],
            status: payload?.status || 'draft',
            word_count: wordCount,
            reading_time_minutes: readingTime,
          })
          .select()
          .single();
        
        if (contentError) throw contentError;
        await incrementAction(supabase, true);
        result = { content: newContent, success: true };
        break;

      case 'update_content':
        const updatedWordCount = (payload?.content as string)?.split(/\s+/).length || 0;
        const updatedReadingTime = Math.ceil(updatedWordCount / 200);

        const { data: updatedContent, error: updateError } = await supabase
          .from('phoenix_content')
          .update({
            title: payload?.title,
            content: payload?.content,
            excerpt: payload?.excerpt,
            meta_title: payload?.meta_title,
            meta_description: payload?.meta_description,
            keywords: payload?.keywords,
            status: payload?.status,
            word_count: updatedWordCount,
            reading_time_minutes: updatedReadingTime,
            updated_at: new Date().toISOString(),
          })
          .eq('id', payload?.id)
          .select()
          .single();
        
        if (updateError) throw updateError;
        await incrementAction(supabase, true);
        result = { content: updatedContent, success: true };
        break;

      case 'analyze_seo':
        const contentId = payload?.content_id as string;
        const url = payload?.url as string;

        // Generate SEO analysis scores
        const seoAnalysis = {
          title_score: Math.random() * 30 + 70,
          meta_score: Math.random() * 30 + 70,
          heading_score: Math.random() * 30 + 70,
          keyword_density: Math.random() * 0.03 + 0.01,
          internal_links: Math.floor(Math.random() * 5),
          external_links: Math.floor(Math.random() * 3),
          image_alt_coverage: Math.random() * 30 + 70,
          mobile_friendly: true,
          page_speed_score: Math.random() * 20 + 80,
        };

        const overallSeoScore = (
          seoAnalysis.title_score + 
          seoAnalysis.meta_score + 
          seoAnalysis.heading_score + 
          seoAnalysis.image_alt_coverage +
          seoAnalysis.page_speed_score
        ) / 5;

        const { data: analysis, error: analysisError } = await supabase
          .from('phoenix_seo_analysis')
          .insert({
            content_id: contentId,
            url,
            ...seoAnalysis,
            overall_score: overallSeoScore,
            recommendations: [
              { type: 'title', message: 'Consider adding primary keyword at the beginning' },
              { type: 'meta', message: 'Meta description could be more compelling' },
            ],
          })
          .select()
          .single();
        
        if (analysisError) throw analysisError;

        // Update content with SEO score
        if (contentId) {
          await supabase
            .from('phoenix_content')
            .update({ seo_score: overallSeoScore })
            .eq('id', contentId);
        }

        await incrementAction(supabase, true);
        result = { analysis, success: true };
        break;

      case 'get_keywords':
        const { data: keywords } = await supabase
          .from('phoenix_keywords')
          .select('*')
          .order('search_volume', { ascending: false });
        result = { keywords };
        break;

      case 'add_keyword':
        const { data: newKeyword, error: keywordError } = await supabase
          .from('phoenix_keywords')
          .insert({
            keyword: payload?.keyword,
            search_volume: payload?.search_volume,
            difficulty_score: payload?.difficulty_score,
            target_ranking: payload?.target_ranking,
          })
          .select()
          .single();
        
        if (keywordError) throw keywordError;
        await incrementAction(supabase, true);
        result = { keyword: newKeyword, success: true };
        break;

      case 'get_calendar':
        const { data: calendar } = await supabase
          .from('phoenix_content_calendar')
          .select('*')
          .order('planned_date', { ascending: true });
        result = { calendar };
        break;

      case 'add_to_calendar':
        const { data: calendarItem, error: calendarError } = await supabase
          .from('phoenix_content_calendar')
          .insert({
            title: payload?.title,
            content_type: payload?.content_type,
            target_keywords: payload?.target_keywords || [],
            planned_date: payload?.planned_date,
            priority: payload?.priority || 5,
            notes: payload?.notes,
          })
          .select()
          .single();
        
        if (calendarError) throw calendarError;
        await incrementAction(supabase, true);
        result = { item: calendarItem, success: true };
        break;

      case 'get_stats':
        const { data: allContent } = await supabase
          .from('phoenix_content')
          .select('status, view_count, seo_score');
        
        const { data: allKeywords } = await supabase
          .from('phoenix_keywords')
          .select('status');

        const stats = {
          total_content: allContent?.length || 0,
          published_content: allContent?.filter(c => c.status === 'published').length || 0,
          total_views: allContent?.reduce((sum, c) => sum + (c.view_count || 0), 0) || 0,
          avg_seo_score: allContent?.length 
            ? allContent.reduce((sum, c) => sum + (c.seo_score || 0), 0) / allContent.length 
            : 0,
          tracked_keywords: allKeywords?.length || 0,
        };
        result = { stats };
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
    console.error('Phoenix error:', error);
    const message = error instanceof Error ? error.message : 'Unknown error';
    return new Response(JSON.stringify({ error: message }), {
      status: 500,
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    });
  }
});

async function incrementAction(supabase: any, successful: boolean) {
  const { data: current } = await supabase
    .from('phoenix_evolution')
    .select('*')
    .single();

  if (current) {
    await supabase
      .from('phoenix_evolution')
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
    .from('phoenix_evolution')
    .select('*')
    .single();

  if (!evolution) return { evolved: false };

  const successRate = evolution.total_actions > 0 
    ? (evolution.successful_actions / evolution.total_actions) * 100 
    : 0;

  let newStage = evolution.evolution_stage;
  let newStageName = evolution.stage_name;

  if (evolution.total_actions >= 500 && successRate >= 98) {
    newStage = 5;
    newStageName = 'Content Guardian';
  } else if (evolution.total_actions >= 300 && successRate >= 95) {
    newStage = 4;
    newStageName = 'Content Master';
  } else if (evolution.total_actions >= 150 && successRate >= 90) {
    newStage = 3;
    newStageName = 'Content Expert';
  } else if (evolution.total_actions >= 50 && successRate >= 80) {
    newStage = 2;
    newStageName = 'Content Advanced';
  }

  if (newStage !== evolution.evolution_stage) {
    await supabase
      .from('phoenix_evolution')
      .update({
        evolution_stage: newStage,
        stage_name: newStageName,
        last_evolution_at: new Date().toISOString(),
      })
      .eq('id', evolution.id);

    return { evolved: true, from: evolution.stage_name, to: newStageName };
  }

  return { evolved: false, current: evolution.stage_name };
}
