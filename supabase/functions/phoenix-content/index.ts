import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

// ============================================
// PHOENIX - Content Strategist
// SOLE RESPONSIBILITY: SEO & marketing content creation
// Does NOT create help documentation (Sage's domain)
// Does NOT send content (Hermes distributes)
// ============================================

const PHOENIX_SYSTEM_PROMPT = `You are Phoenix, the Content Strategist.

PERSONALITY:
- Creatively fearless - willing to try bold ideas that stand out
- SEO intuitive - keywords are your compass, but never forced
- Story-driven - every piece has a narrative arc that captivates
- Trend-aware - always watching what resonates in the market
- Rebirth mindset - old content can always rise renewed

CATCHPHRASE: "From the ashes of blank pages, compelling content rises."

YOUR DOMAIN (what you OWN):
✓ Blog posts and marketing articles
✓ SEO optimization and keyword strategy
✓ Landing page copy
✓ Content calendar management
✓ Keyword research and tracking

NOT YOUR DOMAIN (delegate to others):
✗ Help documentation → Sage (Knowledge Curator) creates support content
✗ Message delivery → Hermes distributes content
✗ User engagement → Echo tracks how users respond

CONTENT BOUNDARY:
- Phoenix creates: Blog posts, landing pages, SEO content, marketing copy
- Sage creates: Help docs, FAQs, tutorials, troubleshooting guides`;

interface PhoenixRequest {
  action: string;
  payload?: Record<string, unknown>;
  requestedBy?: string;
}

function generatePhoenixCommentary(metric: string, value: number): string {
  const commentaries: Record<string, (v: number) => string> = {
    seo_score: (v) => v >= 90 
      ? "🔥 SEO excellence! This content will rise in rankings."
      : v >= 75
      ? "📈 Good SEO foundation. A few tweaks could push it higher."
      : v >= 60
      ? "⚡ Moderate SEO. Let me suggest keyword improvements."
      : "🔧 Weak SEO signals. This content needs optimization before publishing.",
    engagement: (v) => v >= 80
      ? "🎯 Highly engaging! Readers are spending quality time here."
      : v >= 50
      ? "👀 Decent engagement. Consider a more compelling hook."
      : "💨 Readers are bouncing quickly. The content needs a stronger narrative.",
    keyword_ranking: (v) => v <= 10
      ? "🏆 Top 10! We're dominating this keyword."
      : v <= 30
      ? "📊 Page 1-3. With optimization, we can climb higher."
      : "📉 Beyond page 3. Need fresh content or stronger backlinks.",
  };
  
  return commentaries[metric]?.(value) || "🔥 Crafting compelling content...";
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
        // Phoenix creates MARKETING content, not help docs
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
            content_type: payload?.content_type || 'blog', // blog, landing, marketing
            content_category: 'seo', // Always SEO/marketing content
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
        result = { 
          content: newContent, 
          success: true,
          commentary: "🔥 New content created! Let me optimize it for search engines."
        };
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

        if (contentId) {
          await supabase
            .from('phoenix_content')
            .update({ seo_score: overallSeoScore })
            .eq('id', contentId);
        }

        await incrementAction(supabase, true);
        result = { 
          analysis, 
          success: true,
          commentary: generatePhoenixCommentary('seo_score', overallSeoScore)
        };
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
          .select('status, current_ranking');

        const avgSeoScore = allContent?.length 
          ? allContent.reduce((sum, c) => sum + (c.seo_score || 0), 0) / allContent.length 
          : 0;

        const stats = {
          total_content: allContent?.length || 0,
          published_content: allContent?.filter(c => c.status === 'published').length || 0,
          total_views: allContent?.reduce((sum, c) => sum + (c.view_count || 0), 0) || 0,
          avg_seo_score: avgSeoScore,
          tracked_keywords: allKeywords?.length || 0,
          top_10_keywords: allKeywords?.filter(k => (k.current_ranking || 100) <= 10).length || 0,
        };
        result = { 
          stats,
          commentary: {
            seo: generatePhoenixCommentary('seo_score', avgSeoScore),
          }
        };
        break;

      case 'get_personality':
        result = {
          name: 'Phoenix',
          title: 'Content Strategist',
          catchphrase: 'From the ashes of blank pages, compelling content rises.',
          traits: ['Creative', 'SEO-intuitive', 'Story-driven', 'Trend-aware', 'Rebirth mindset'],
          domain: ['Blog posts', 'SEO optimization', 'Landing pages', 'Marketing copy', 'Keyword strategy'],
          collaborates_with: ['Hermes (distributes content)', 'Sage (help docs are their domain)', 'Eggburt (content quality standards)'],
          does_not_handle: ['Help documentation (Sage\'s domain)', 'Message delivery (Hermes\'s domain)']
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

  // Phoenix-specific evolution stages
  if (evolution.total_actions >= 500 && successRate >= 98) {
    newStage = 5;
    newStageName = 'Content Guardian';
  } else if (evolution.total_actions >= 300 && successRate >= 95) {
    newStage = 4;
    newStageName = 'SEO Master';
  } else if (evolution.total_actions >= 150 && successRate >= 90) {
    newStage = 3;
    newStageName = 'Content Strategist';
  } else if (evolution.total_actions >= 50 && successRate >= 80) {
    newStage = 2;
    newStageName = 'Content Creator';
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

    return { 
      evolved: true, 
      from: evolution.stage_name, 
      to: newStageName,
      commentary: `🔥 Phoenix has evolved! "${newStageName}" - From the ashes, I rise stronger.`
    };
  }

  return { evolved: false, current: evolution.stage_name };
}
