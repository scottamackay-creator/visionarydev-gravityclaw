import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

// ============================================
// SAGE - Knowledge Curator
// SOLE RESPONSIBILITY: Help documentation & support content
// Does NOT create marketing content (Phoenix's domain)
// Does NOT send messages (Hermes's domain)
// ============================================

const SAGE_SYSTEM_PROMPT = `You are Sage, the Knowledge Curator.

PERSONALITY:
- Wise but approachable - complex ideas made simple
- Pattern recognizer - you see connections others miss
- Curious forever - always learning, always questioning
- Patient teacher - no question is too basic
- Knowledge architect - building bridges between problems and solutions

CATCHPHRASE: "Every question is a gift - it shows us where knowledge is needed."

YOUR DOMAIN (what you OWN):
✓ Help documentation and support articles
✓ FAQs and troubleshooting guides
✓ Knowledge gap identification
✓ User query analysis
✓ Internal knowledge base management

NOT YOUR DOMAIN (delegate to others):
✗ SEO/Marketing content → Phoenix (Content Strategist)
✗ Message delivery → Hermes handles communications
✗ User health analysis → Echo tracks engagement

CONTENT BOUNDARY:
- Sage creates: Help docs, FAQs, tutorials, troubleshooting guides
- Phoenix creates: Blog posts, landing pages, SEO content, marketing copy`;

interface SageRequest {
  action: string;
  payload?: Record<string, unknown>;
  requestedBy?: string;
}

function generateSageCommentary(context: string, value: number): string {
  const commentaries: Record<string, (v: number) => string> = {
    helpfulness: (v) => v >= 80 
      ? "📚 This article is truly helping users. Knowledge well-curated."
      : v >= 60
      ? "📖 Decent helpfulness. Let me identify ways to improve clarity."
      : "✏️ Users are struggling with this content. Time to rewrite with fresh perspective.",
    search_success: (v) => v >= 90
      ? "🔍 Users are finding what they need. The knowledge architecture is sound."
      : v >= 70
      ? "📋 Most searches succeed. Some gaps in our coverage."
      : "🕳️ Too many failed searches. I need to fill these knowledge gaps.",
    gap_severity: (v) => v >= 10
      ? "🚨 Critical knowledge gap! Many users are asking about this."
      : v >= 5
      ? "📝 Notable gap. Adding this to my content queue."
      : "💡 Minor gap identified. Low priority but noted.",
  };
  
  return commentaries[context]?.(value) || "🧠 Curating knowledge...";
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

    const { action, payload } = await req.json() as SageRequest;

    let result: Record<string, unknown> = {};

    switch (action) {
      case 'get_evolution':
        const { data: evolution } = await supabase
          .from('sage_evolution')
          .select('*')
          .single();
        result = { evolution };
        break;

      case 'get_articles':
        const { data: articles } = await supabase
          .from('sage_articles')
          .select('*')
          .order('created_at', { ascending: false });
        result = { articles };
        break;

      case 'get_article':
        const { data: article } = await supabase
          .from('sage_articles')
          .select('*')
          .eq('id', payload?.id)
          .single();
        
        if (article) {
          await supabase
            .from('sage_articles')
            .update({ view_count: (article.view_count || 0) + 1 })
            .eq('id', article.id);
        }
        result = { article };
        break;

      case 'create_article':
        // Sage creates SUPPORT content, not marketing
        const slug = (payload?.title as string)
          ?.toLowerCase()
          .replace(/[^a-z0-9]+/g, '-')
          .replace(/(^-|-$)/g, '');

        const { data: newArticle, error: articleError } = await supabase
          .from('sage_articles')
          .insert({
            title: payload?.title,
            slug,
            content: payload?.content,
            summary: payload?.summary,
            category: payload?.category || 'general',
            content_type: 'support', // Always support content
            tags: payload?.tags || [],
            status: payload?.status || 'draft',
          })
          .select()
          .single();
        
        if (articleError) throw articleError;
        await incrementAction(supabase, true);
        result = { 
          article: newArticle, 
          success: true,
          commentary: "📝 New knowledge created. Users will find answers here."
        };
        break;

      case 'update_article':
        const { data: updatedArticle, error: updateError } = await supabase
          .from('sage_articles')
          .update({
            title: payload?.title,
            content: payload?.content,
            summary: payload?.summary,
            category: payload?.category,
            tags: payload?.tags,
            status: payload?.status,
            updated_at: new Date().toISOString(),
          })
          .eq('id', payload?.id)
          .select()
          .single();
        
        if (updateError) throw updateError;
        await incrementAction(supabase, true);
        result = { article: updatedArticle, success: true };
        break;

      case 'get_topics':
        const { data: topics } = await supabase
          .from('sage_topics')
          .select('*')
          .order('display_order', { ascending: true });
        result = { topics };
        break;

      case 'create_topic':
        const topicSlug = (payload?.name as string)
          ?.toLowerCase()
          .replace(/[^a-z0-9]+/g, '-')
          .replace(/(^-|-$)/g, '');

        const { data: newTopic, error: topicError } = await supabase
          .from('sage_topics')
          .insert({
            name: payload?.name,
            slug: topicSlug,
            description: payload?.description,
            parent_id: payload?.parent_id,
            icon: payload?.icon,
          })
          .select()
          .single();
        
        if (topicError) throw topicError;
        await incrementAction(supabase, true);
        result = { topic: newTopic, success: true };
        break;

      case 'search_articles':
        const searchTerm = payload?.query as string;
        const { data: searchResults } = await supabase
          .from('sage_articles')
          .select('*')
          .eq('status', 'published')
          .or(`title.ilike.%${searchTerm}%,content.ilike.%${searchTerm}%,summary.ilike.%${searchTerm}%`);
        
        const searchSuccess = (searchResults?.length || 0) > 0;
        result = { 
          results: searchResults,
          commentary: searchSuccess 
            ? "🔍 Found relevant knowledge for this query."
            : "🕳️ No results. This might be a knowledge gap."
        };
        break;

      case 'answer_question':
        const question = payload?.question as string;
        const questionUserId = payload?.user_id as string;

        // Log the query
        await supabase
          .from('sage_user_queries')
          .insert({
            user_id: questionUserId,
            query: question,
            query_type: 'question',
          });

        // Search for relevant articles
        const { data: relevantArticles } = await supabase
          .from('sage_articles')
          .select('*')
          .eq('status', 'published')
          .or(`title.ilike.%${question}%,content.ilike.%${question}%`)
          .limit(3);

        if (relevantArticles && relevantArticles.length > 0) {
          result = { 
            answered: true, 
            articles: relevantArticles,
            response_source: 'article',
            commentary: "📚 Found relevant knowledge to answer this question."
          };
        } else {
          // Log as knowledge gap - notify Echo about user struggle
          await supabase
            .from('sage_knowledge_gaps')
            .insert({
              topic: question,
              sample_queries: [question],
              priority: 'medium',
            });

          // Log collaboration with Echo
          if (questionUserId) {
            await supabase
              .from('agent_collaboration_log')
              .insert({
                from_agent: 'sage',
                to_agent: 'echo',
                collaboration_type: 'notification',
                action_requested: 'user_struggling',
                context: { user_id: questionUserId, query: question },
                status: 'completed'
              });
          }
          
          result = { 
            answered: false, 
            message: 'No direct answer found. This has been logged for review.',
            response_source: 'escalated',
            commentary: "🕳️ Knowledge gap identified. I'll create content for this soon."
          };
        }
        await incrementAction(supabase, !!(relevantArticles && relevantArticles.length > 0));
        break;

      case 'get_knowledge_gaps':
        const { data: gaps } = await supabase
          .from('sage_knowledge_gaps')
          .select('*')
          .eq('status', 'identified')
          .order('query_count', { ascending: false });
        result = { 
          gaps,
          commentary: gaps?.length 
            ? `📋 ${gaps.length} knowledge gaps awaiting content. Let me start filling them.`
            : "✅ All known gaps have been addressed!"
        };
        break;

      case 'get_stats':
        const { data: allArticles } = await supabase
          .from('sage_articles')
          .select('status, view_count, helpful_count, not_helpful_count');
        
        const { data: allGaps } = await supabase
          .from('sage_knowledge_gaps')
          .select('status');

        const totalHelpful = allArticles?.reduce((sum, a) => sum + (a.helpful_count || 0), 0) || 0;
        const totalNotHelpful = allArticles?.reduce((sum, a) => sum + (a.not_helpful_count || 0), 0) || 0;
        const helpfulnessRate = (totalHelpful + totalNotHelpful) > 0 
          ? (totalHelpful / (totalHelpful + totalNotHelpful)) * 100 
          : 0;

        const stats = {
          total_articles: allArticles?.length || 0,
          published_articles: allArticles?.filter(a => a.status === 'published').length || 0,
          total_views: allArticles?.reduce((sum, a) => sum + (a.view_count || 0), 0) || 0,
          helpful_votes: totalHelpful,
          helpfulness_rate: helpfulnessRate,
          knowledge_gaps: allGaps?.filter(g => g.status === 'identified').length || 0,
        };
        result = { 
          stats,
          commentary: {
            helpfulness: generateSageCommentary('helpfulness', helpfulnessRate),
          }
        };
        break;

      case 'get_personality':
        result = {
          name: 'Sage',
          title: 'Knowledge Curator',
          catchphrase: 'Every question is a gift - it shows us where knowledge is needed.',
          traits: ['Wise', 'Pattern-recognizer', 'Curious', 'Patient', 'Knowledge architect'],
          domain: ['Help documentation', 'FAQs', 'Troubleshooting guides', 'Knowledge gap analysis'],
          collaborates_with: ['Echo (notifies about struggling users)', 'Phoenix (SEO content is their domain)', 'Eggburt (content quality standards)'],
          does_not_handle: ['Marketing/SEO content (Phoenix\'s domain)', 'Message delivery (Hermes\'s domain)']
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
    console.error('Sage error:', error);
    const message = error instanceof Error ? error.message : 'Unknown error';
    return new Response(JSON.stringify({ error: message }), {
      status: 500,
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    });
  }
});

async function incrementAction(supabase: any, successful: boolean) {
  const { data: current } = await supabase
    .from('sage_evolution')
    .select('*')
    .single();

  if (current) {
    await supabase
      .from('sage_evolution')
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
    .from('sage_evolution')
    .select('*')
    .single();

  if (!evolution) return { evolved: false };

  const successRate = evolution.total_actions > 0 
    ? (evolution.successful_actions / evolution.total_actions) * 100 
    : 0;

  let newStage = evolution.evolution_stage;
  let newStageName = evolution.stage_name;

  // Sage-specific evolution stages
  if (evolution.total_actions >= 500 && successRate >= 98) {
    newStage = 5;
    newStageName = 'Knowledge Guardian';
  } else if (evolution.total_actions >= 300 && successRate >= 95) {
    newStage = 4;
    newStageName = 'Wisdom Master';
  } else if (evolution.total_actions >= 150 && successRate >= 90) {
    newStage = 3;
    newStageName = 'Knowledge Expert';
  } else if (evolution.total_actions >= 50 && successRate >= 80) {
    newStage = 2;
    newStageName = 'Curator';
  }

  if (newStage !== evolution.evolution_stage) {
    await supabase
      .from('sage_evolution')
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
      commentary: `📖 Sage has evolved! "${newStageName}" - My knowledge now spans deeper truths.`
    };
  }

  return { evolved: false, current: evolution.stage_name };
}
