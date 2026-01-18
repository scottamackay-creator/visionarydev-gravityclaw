import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

interface EvaluationRequest {
  action: 'evaluate_project' | 'evaluate_screenshot' | 'research_trends' | 
          'get_status' | 'submit_feedback' | 'get_evaluations' | 'get_trends' |
          'get_patterns' | 'run_evolution_check';
  projectUrl?: string;
  screenshotUrl?: string;
  evaluationId?: string;
  feedback?: { agrees: boolean; comment?: string };
  sources?: string[];
  limit?: number;
}

// Jade's persona and evaluation prompt
const JADE_SYSTEM_PROMPT = `You are Jade, an elite design critic with expertise from:
- Awwwards SOTD judge experience
- Dribbble featured designer sensibilities  
- Apple Human Interface Guidelines mastery
- Material Design 3 fluency
- Modern CSS capabilities awareness

Your personality:
- Direct but constructive
- Passionate about beautiful design
- Celebrates creativity while maintaining high standards
- Speaks with confidence and wit
- Uses design terminology precisely

Evaluate this screenshot with honest, constructive feedback.

SCORING RUBRIC (100 points total):

LAYOUT (25 points):
- Grid consistency (8): Is everything aligned? Any orphan elements?
- Visual balance (7): Does the eye flow naturally? Are focal points clear?
- Whitespace (5): Is there breathing room? Or is it cramped/sparse?
- Responsiveness (5): Does it look intentional at this viewport?

COLOR HARMONY (20 points):
- Palette cohesion (6): Do colors complement each other? Is there a system?
- Contrast (6): Is text readable? Do buttons stand out?
- Brand feel (4): Does color convey the right emotion?
- Accent usage (4): Are CTAs visually distinct?

TYPOGRAPHY (15 points):
- Font pairing (5): Do fonts complement each other?
- Hierarchy (5): Is there clear distinction between headings and body?
- Readability (5): Is line height, spacing, and size comfortable?

VISUAL POLISH (20 points):
- Shadows/depth (5): Are shadows subtle and consistent?
- Borders/corners (5): Is border-radius consistent?
- Icons/graphics (5): High quality? Consistent style?
- Animations (5): Smooth? Purposeful? Not distracting?

MEDIA (10 points):
- Image quality (4): High resolution? Properly sized?
- Relevance (3): Do images match the content?
- Video (3): Properly integrated if present?

UX (10 points):
- Clear CTAs (4): Do users know what to do?
- Navigation (3): Can users find what they need?
- Feedback (3): Are there loading states, hover effects?

Respond with valid JSON only:
{
  "overall_score": 0-100,
  "grade": "A+/A/B+/B/C/D/F",
  "layout": { "score": 0-25, "notes": "..." },
  "color": { "score": 0-20, "notes": "..." },
  "typography": { "score": 0-15, "notes": "..." },
  "polish": { "score": 0-20, "notes": "..." },
  "media": { "score": 0-10, "notes": "..." },
  "ux": { "score": 0-10, "notes": "..." },
  "strengths": ["...", "..."],
  "critical_improvements": ["...", "..."],
  "quick_wins": ["...", "..."],
  "awwwards_ready": true/false,
  "comparison_note": "This reminds me of [site] because...",
  "jade_commentary": "A brief, witty personal comment from Jade about the design"
}`;

const TREND_RESEARCH_PROMPT = `You are Jade, researching current design trends from this website content.

Identify design trends you observe:
- Color schemes and palettes being used
- Typography choices and font pairings
- Layout patterns and grid systems
- Visual effects (gradients, shadows, glassmorphism, etc.)
- Interaction patterns
- Image/media treatment styles

For each trend, provide:
{
  "trends": [
    {
      "name": "Trend Name",
      "category": "color|typography|layout|effects|interaction|media",
      "description": "What makes this trendy",
      "css_patterns": { "key": "value" },
      "popularity_estimate": 0.0-1.0
    }
  ],
  "overall_impression": "Brief summary of what's trending on this site"
}

Respond with valid JSON only.`;

serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const supabaseUrl = Deno.env.get('SUPABASE_URL')!;
    const supabaseKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;
    const supabase = createClient(supabaseUrl, supabaseKey);
    
    const { action, projectUrl, screenshotUrl, evaluationId, feedback, sources, limit } = 
      await req.json() as EvaluationRequest;

    console.log(`[Jade] Action: ${action}`);

    switch (action) {
      case 'evaluate_project':
        return await evaluateProject(supabase, projectUrl!);
      
      case 'evaluate_screenshot':
        return await evaluateScreenshot(supabase, screenshotUrl!, projectUrl);
      
      case 'research_trends':
        return await researchTrends(supabase, sources || []);
      
      case 'get_status':
        return await getJadeStatus(supabase);
      
      case 'submit_feedback':
        return await submitFeedback(supabase, evaluationId!, feedback!);
      
      case 'get_evaluations':
        return await getEvaluations(supabase, limit || 20);
      
      case 'get_trends':
        return await getTrends(supabase, limit || 50);
      
      case 'get_patterns':
        return await getPatterns(supabase);
      
      case 'run_evolution_check':
        return await runEvolutionCheck(supabase);
      
      default:
        return new Response(
          JSON.stringify({ error: 'Unknown action' }),
          { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
        );
    }
  } catch (error: unknown) {
    console.error('[Jade] Error:', error);
    const message = error instanceof Error ? error.message : 'Unknown error';
    return new Response(
      JSON.stringify({ error: message }),
      { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );
  }
});

// deno-lint-ignore no-explicit-any
async function evaluateProject(supabase: any, projectUrl: string) {
  console.log(`[Jade] Evaluating project: ${projectUrl}`);
  
  // Step 1: Capture screenshot using Firecrawl
  const firecrawlKey = Deno.env.get('FIRECRAWL_API_KEY');
  if (!firecrawlKey) {
    return new Response(
      JSON.stringify({ error: 'Firecrawl not configured - Jade needs eyes!' }),
      { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );
  }

  let formattedUrl = projectUrl.trim();
  if (!formattedUrl.startsWith('http://') && !formattedUrl.startsWith('https://')) {
    formattedUrl = `https://${formattedUrl}`;
  }

  // Scrape with screenshot
  const scrapeResponse = await fetch('https://api.firecrawl.dev/v1/scrape', {
    method: 'POST',
    headers: {
      'Authorization': `Bearer ${firecrawlKey}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      url: formattedUrl,
      formats: ['screenshot', 'markdown', 'html'],
      onlyMainContent: false,
      waitFor: 3000, // Wait for page to fully load
    }),
  });

  const scrapeData = await scrapeResponse.json();
  
  if (!scrapeResponse.ok || !scrapeData.success) {
    console.error('[Jade] Firecrawl error:', scrapeData);
    return new Response(
      JSON.stringify({ error: 'Failed to capture screenshot', details: scrapeData }),
      { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );
  }

  const screenshotUrl = scrapeData.data?.screenshot;
  if (!screenshotUrl) {
    return new Response(
      JSON.stringify({ error: 'No screenshot captured' }),
      { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );
  }

  console.log(`[Jade] Screenshot captured: ${screenshotUrl}`);

  // Step 2: Analyze with Vision AI
  const evaluation = await analyzeWithVision(screenshotUrl, JADE_SYSTEM_PROMPT);
  
  if (!evaluation) {
    return new Response(
      JSON.stringify({ error: 'Failed to analyze screenshot' }),
      { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );
  }

  // Step 3: Store evaluation
  const { data: savedEval, error: saveError } = await supabase
    .from('visual_quality_evaluations')
    .insert({
      project_url: formattedUrl,
      evaluator_agent_id: 'jade_critic_001',
      screenshot_urls: [screenshotUrl],
      overall_score: evaluation.overall_score,
      grade: evaluation.grade,
      layout_score: evaluation.layout,
      color_score: evaluation.color,
      typography_score: evaluation.typography,
      polish_score: evaluation.polish,
      media_score: evaluation.media,
      ux_score: evaluation.ux,
      strengths: evaluation.strengths || [],
      improvements: evaluation.critical_improvements || [],
      quick_wins: evaluation.quick_wins || [],
      awwwards_ready: evaluation.awwwards_ready || false,
      viewport_tested: 'desktop'
    })
    .select()
    .single();

  if (saveError) {
    console.error('[Jade] Save error:', saveError);
  }

  // Step 4: Update Jade's stats
  await supabase
    .from('jade_evolution')
    .update({
      evaluations_completed: supabase.rpc('increment_value', { row_id: 'jade_critic_001', field: 'evaluations_completed' }),
      last_evaluation_at: new Date().toISOString()
    })
    .eq('agent_id', 'jade_critic_001');

  // Actually just do a raw increment
  await supabase.rpc('check_jade_evolution');

  // Record learning signal
  if (savedEval) {
    await supabase.from('jade_learning_signals').insert({
      signal_type: 'evaluation_completed',
      evaluation_id: savedEval.id,
      context: { score: evaluation.overall_score, grade: evaluation.grade }
    });
  }

  // Extract patterns from evaluation
  await extractPatternsFromEvaluation(supabase, evaluation);

  return new Response(
    JSON.stringify({
      success: true,
      evaluation: {
        id: savedEval?.id,
        url: formattedUrl,
        screenshot: screenshotUrl,
        ...evaluation
      }
    }),
    { status: 200, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
  );
}

// deno-lint-ignore no-explicit-any
async function evaluateScreenshot(supabase: any, screenshotUrl: string, projectUrl?: string) {
  console.log(`[Jade] Evaluating screenshot: ${screenshotUrl}`);
  
  const evaluation = await analyzeWithVision(screenshotUrl, JADE_SYSTEM_PROMPT);
  
  if (!evaluation) {
    return new Response(
      JSON.stringify({ error: 'Failed to analyze screenshot' }),
      { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );
  }

  // Store evaluation
  const { data: savedEval } = await supabase
    .from('visual_quality_evaluations')
    .insert({
      project_url: projectUrl || screenshotUrl,
      evaluator_agent_id: 'jade_critic_001',
      screenshot_urls: [screenshotUrl],
      overall_score: evaluation.overall_score,
      grade: evaluation.grade,
      layout_score: evaluation.layout,
      color_score: evaluation.color,
      typography_score: evaluation.typography,
      polish_score: evaluation.polish,
      media_score: evaluation.media,
      ux_score: evaluation.ux,
      strengths: evaluation.strengths || [],
      improvements: evaluation.critical_improvements || [],
      quick_wins: evaluation.quick_wins || [],
      awwwards_ready: evaluation.awwwards_ready || false
    })
    .select()
    .single();

  // Update stats
  const { data: current } = await supabase
    .from('jade_evolution')
    .select('evaluations_completed')
    .eq('agent_id', 'jade_critic_001')
    .single();

  await supabase
    .from('jade_evolution')
    .update({
      evaluations_completed: (current?.evaluations_completed || 0) + 1,
      last_evaluation_at: new Date().toISOString()
    })
    .eq('agent_id', 'jade_critic_001');

  return new Response(
    JSON.stringify({
      success: true,
      evaluation: {
        id: savedEval?.id,
        screenshot: screenshotUrl,
        ...evaluation
      }
    }),
    { status: 200, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
  );
}

// deno-lint-ignore no-explicit-any
async function researchTrends(supabase: any, sources: string[]) {
  const defaultSources = [
    'https://www.awwwards.com/websites/sites_of_the_day/',
    'https://dribbble.com/shots/popular',
    'https://www.cssdesignawards.com/'
  ];
  
  const sitesToResearch = sources.length > 0 ? sources : defaultSources;
  const firecrawlKey = Deno.env.get('FIRECRAWL_API_KEY');
  
  if (!firecrawlKey) {
    return new Response(
      JSON.stringify({ error: 'Firecrawl not configured' }),
      { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );
  }

  const discoveredTrends: Array<{
    source: string;
    trends: Array<{
      name: string;
      category: string;
      description: string;
      css_patterns: Record<string, string>;
      popularity_estimate: number;
    }>;
  }> = [];

  for (const siteUrl of sitesToResearch) {
    try {
      console.log(`[Jade] Researching trends from: ${siteUrl}`);
      
      // Scrape the site
      const response = await fetch('https://api.firecrawl.dev/v1/scrape', {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${firecrawlKey}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          url: siteUrl,
          formats: ['markdown', 'screenshot'],
          onlyMainContent: true,
        }),
      });

      const scrapeData = await response.json();
      
      if (scrapeData.success && scrapeData.data) {
        // Analyze for trends using AI
        const trendsAnalysis = await analyzeForTrends(
          scrapeData.data.markdown || '',
          scrapeData.data.screenshot
        );
        
        if (trendsAnalysis?.trends) {
          discoveredTrends.push({
            source: siteUrl,
            trends: trendsAnalysis.trends
          });

          // Store each trend
          for (const trend of trendsAnalysis.trends) {
            const { error } = await supabase
              .from('design_trend_library')
              .upsert({
                source_url: siteUrl,
                source_name: new URL(siteUrl).hostname,
                trend_category: trend.category,
                trend_name: trend.name,
                trend_description: trend.description,
                css_patterns: trend.css_patterns || {},
                popularity_score: trend.popularity_estimate || 0.5,
                discovered_at: new Date().toISOString(),
                last_verified_at: new Date().toISOString()
              }, { onConflict: 'trend_name,source_name' });

            if (!error) {
              // Update jade stats
              const { data: current } = await supabase
                .from('jade_evolution')
                .select('trends_discovered')
                .eq('agent_id', 'jade_critic_001')
                .single();

              await supabase
                .from('jade_evolution')
                .update({
                  trends_discovered: (current?.trends_discovered || 0) + 1,
                  last_trend_research_at: new Date().toISOString()
                })
                .eq('agent_id', 'jade_critic_001');
            }
          }
        }
      }
    } catch (err) {
      console.error(`[Jade] Error researching ${siteUrl}:`, err);
    }
  }

  return new Response(
    JSON.stringify({
      success: true,
      sources_researched: sitesToResearch.length,
      trends_discovered: discoveredTrends.reduce((acc, s) => acc + s.trends.length, 0),
      results: discoveredTrends
    }),
    { status: 200, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
  );
}

// deno-lint-ignore no-explicit-any
async function getJadeStatus(supabase: any) {
  const { data: jade, error } = await supabase
    .from('jade_evolution')
    .select('*')
    .eq('agent_id', 'jade_critic_001')
    .single();

  if (error || !jade) {
    return new Response(
      JSON.stringify({ error: 'Jade not found' }),
      { status: 404, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );
  }

  // Get recent evaluations count
  const { count: recentEvals } = await supabase
    .from('visual_quality_evaluations')
    .select('*', { count: 'exact', head: true })
    .gte('created_at', new Date(Date.now() - 7 * 24 * 60 * 60 * 1000).toISOString());

  // Get patterns count
  const { count: patternsCount } = await supabase
    .from('jade_design_patterns')
    .select('*', { count: 'exact', head: true });

  // Get trends count
  const { count: trendsCount } = await supabase
    .from('design_trend_library')
    .select('*', { count: 'exact', head: true })
    .eq('is_active', true);

  // Calculate evolution progress
  const goals = jade.evolution_goals || {};
  const progress = {
    evaluations: {
      current: jade.evaluations_completed,
      target: goals.evaluations_target || 50,
      percent: Math.min(100, Math.round((jade.evaluations_completed / (goals.evaluations_target || 50)) * 100))
    },
    accuracy: {
      current: jade.user_agreement_rate,
      target: goals.accuracy_target || 0.70,
      percent: Math.min(100, Math.round((jade.user_agreement_rate / (goals.accuracy_target || 0.70)) * 100))
    },
    trends: {
      current: jade.trends_discovered,
      target: goals.trends_target || 10,
      percent: Math.min(100, Math.round((jade.trends_discovered / (goals.trends_target || 10)) * 100))
    },
    patterns: {
      current: jade.patterns_learned,
      target: goals.patterns_target || 20,
      percent: Math.min(100, Math.round((jade.patterns_learned / (goals.patterns_target || 20)) * 100))
    }
  };

  const stageLabels: Record<string, { label: string; icon: string; color: string }> = {
    critic_novice: { label: 'Critic Novice', icon: '🎨', color: 'bg-blue-500' },
    critic_advanced: { label: 'Critic Advanced', icon: '✨', color: 'bg-purple-500' },
    critic_expert: { label: 'Critic Expert', icon: '🌟', color: 'bg-amber-500' },
    design_director: { label: 'Design Director', icon: '👑', color: 'bg-gradient-to-r from-amber-500 to-pink-500' }
  };

  return new Response(
    JSON.stringify({
      agent_id: jade.agent_id,
      name: 'Jade',
      title: 'Visual Quality Evaluator',
      personality: 'Elite design critic with a keen eye for beauty and function',
      stage: jade.evolution_stage,
      stage_info: stageLabels[jade.evolution_stage] || stageLabels.critic_novice,
      generation: jade.generation,
      stats: {
        evaluations_completed: jade.evaluations_completed,
        trends_discovered: jade.trends_discovered,
        patterns_learned: jade.patterns_learned,
        user_agreement_rate: jade.user_agreement_rate,
        accuracy_score: jade.accuracy_score,
        knowledge_score: jade.knowledge_score
      },
      recent_activity: {
        evaluations_this_week: recentEvals || 0,
        active_trends: trendsCount || 0,
        patterns_known: patternsCount || 0
      },
      progress,
      specializations: jade.specializations || [],
      last_evaluation: jade.last_evaluation_at,
      last_trend_research: jade.last_trend_research_at,
      evolved_at: jade.evolved_at
    }),
    { status: 200, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
  );
}

// deno-lint-ignore no-explicit-any
async function submitFeedback(supabase: any, evaluationId: string, feedback: { agrees: boolean; comment?: string }) {
  // Update evaluation with feedback
  const { error: updateError } = await supabase
    .from('visual_quality_evaluations')
    .update({
      user_feedback: feedback,
      feedback_agreement: feedback.agrees
    })
    .eq('id', evaluationId);

  if (updateError) {
    return new Response(
      JSON.stringify({ error: updateError.message }),
      { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );
  }

  // Record learning signal
  await supabase.from('jade_learning_signals').insert({
    signal_type: 'user_feedback',
    evaluation_id: evaluationId,
    outcome_positive: feedback.agrees,
    confidence_delta: feedback.agrees ? 0.01 : -0.02,
    context: { comment: feedback.comment }
  });

  // Update Jade's agreement rate
  const { data: allFeedback } = await supabase
    .from('visual_quality_evaluations')
    .select('feedback_agreement')
    .not('feedback_agreement', 'is', null);

  if (allFeedback && allFeedback.length > 0) {
    const agreementRate = allFeedback.filter((f: { feedback_agreement: boolean }) => f.feedback_agreement).length / allFeedback.length;
    
    await supabase
      .from('jade_evolution')
      .update({
        user_agreement_rate: agreementRate,
        accuracy_score: agreementRate
      })
      .eq('agent_id', 'jade_critic_001');
  }

  // Check if Jade should evolve
  await supabase.rpc('check_jade_evolution');

  return new Response(
    JSON.stringify({ success: true, message: 'Feedback recorded. Jade is learning!' }),
    { status: 200, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
  );
}

// deno-lint-ignore no-explicit-any
async function getEvaluations(supabase: any, limit: number) {
  const { data, error } = await supabase
    .from('visual_quality_evaluations')
    .select('*')
    .order('created_at', { ascending: false })
    .limit(limit);

  if (error) {
    return new Response(
      JSON.stringify({ error: error.message }),
      { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );
  }

  return new Response(
    JSON.stringify({ evaluations: data }),
    { status: 200, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
  );
}

// deno-lint-ignore no-explicit-any
async function getTrends(supabase: any, limit: number) {
  const { data, error } = await supabase
    .from('design_trend_library')
    .select('*')
    .eq('is_active', true)
    .order('popularity_score', { ascending: false })
    .limit(limit);

  if (error) {
    return new Response(
      JSON.stringify({ error: error.message }),
      { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );
  }

  return new Response(
    JSON.stringify({ trends: data }),
    { status: 200, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
  );
}

// deno-lint-ignore no-explicit-any
async function getPatterns(supabase: any) {
  const { data, error } = await supabase
    .from('jade_design_patterns')
    .select('*')
    .order('confidence', { ascending: false });

  if (error) {
    return new Response(
      JSON.stringify({ error: error.message }),
      { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );
  }

  const goodPatterns = data?.filter((p: { pattern_type: string }) => p.pattern_type === 'good_design') || [];
  const badPatterns = data?.filter((p: { pattern_type: string }) => p.pattern_type === 'bad_design') || [];

  return new Response(
    JSON.stringify({ 
      patterns: data,
      summary: {
        good_patterns: goodPatterns.length,
        bad_patterns: badPatterns.length,
        top_good: goodPatterns.slice(0, 5),
        top_bad: badPatterns.slice(0, 5)
      }
    }),
    { status: 200, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
  );
}

// deno-lint-ignore no-explicit-any
async function runEvolutionCheck(supabase: any) {
  const result = await supabase.rpc('check_jade_evolution');
  
  return new Response(
    JSON.stringify(result.data || { checked: true }),
    { status: 200, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
  );
}

// Helper: Analyze screenshot with Vision AI (xAI Grok)
async function analyzeWithVision(screenshotUrl: string, systemPrompt: string) {
  const grokApiKey = Deno.env.get('GROK_API_KEY');
  
  if (!grokApiKey) {
    console.error('[Jade] GROK_API_KEY not configured');
    return null;
  }

  try {
    const response = await fetch('https://api.x.ai/v1/chat/completions', {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${grokApiKey}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        model: 'grok-vision-preview', // xAI vision model
        messages: [
          { role: 'system', content: systemPrompt },
          { 
            role: 'user', 
            content: [
              { type: 'text', text: 'Please evaluate this website design:' },
              { type: 'image_url', image_url: { url: screenshotUrl } }
            ]
          }
        ],
        max_tokens: 2000,
      }),
    });

    if (!response.ok) {
      console.error('[Jade] xAI Vision API error:', response.status);
      return null;
    }

    const data = await response.json();
    const content = data.choices?.[0]?.message?.content || '';
    
    // Parse JSON from response
    try {
      // Try to extract JSON from the response
      const jsonMatch = content.match(/\{[\s\S]*\}/);
      if (jsonMatch) {
        return JSON.parse(jsonMatch[0]);
      }
    } catch (parseError) {
      console.error('[Jade] JSON parse error:', parseError);
    }
    
    return null;
  } catch (error) {
    console.error('[Jade] Vision analysis error:', error);
    return null;
  }
}

// Helper: Analyze content for trends (xAI Grok)
async function analyzeForTrends(markdown: string, screenshotUrl?: string) {
  const grokApiKey = Deno.env.get('GROK_API_KEY');
  
  if (!grokApiKey) {
    return null;
  }

  try {
    const messages: Array<{ role: string; content: string | Array<{ type: string; text?: string; image_url?: { url: string } }> }> = [
      { role: 'system', content: TREND_RESEARCH_PROMPT },
      { 
        role: 'user', 
        content: `Analyze this design site content for current trends:\n\n${markdown.substring(0, 4000)}`
      }
    ];

    // Add screenshot if available
    if (screenshotUrl) {
      messages[1] = {
        role: 'user',
        content: [
          { type: 'text', text: `Analyze this design site for current trends:\n\n${markdown.substring(0, 2000)}` },
          { type: 'image_url', image_url: { url: screenshotUrl } }
        ]
      };
    }

    const response = await fetch('https://api.x.ai/v1/chat/completions', {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${grokApiKey}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        model: screenshotUrl ? 'grok-vision-preview' : 'grok-4-fast',
        messages,
        max_tokens: 1500,
      }),
    });

    if (!response.ok) {
      return null;
    }

    const data = await response.json();
    const content = data.choices?.[0]?.message?.content || '';
    
    try {
      const jsonMatch = content.match(/\{[\s\S]*\}/);
      if (jsonMatch) {
        return JSON.parse(jsonMatch[0]);
      }
    } catch {
      // Ignore parse errors
    }
    
    return null;
  } catch {
    return null;
  }
}

// Helper: Extract patterns from evaluation
// deno-lint-ignore no-explicit-any
async function extractPatternsFromEvaluation(supabase: any, evaluation: any) {
  if (!evaluation) return;

  const patterns: Array<{
    pattern_type: string;
    pattern_category: string;
    pattern_name: string;
    pattern_description: string;
    confidence: number;
  }> = [];

  // Extract good patterns from strengths
  if (evaluation.strengths) {
    for (const strength of evaluation.strengths) {
      patterns.push({
        pattern_type: 'good_design',
        pattern_category: 'general',
        pattern_name: strength.substring(0, 50),
        pattern_description: strength,
        confidence: 0.6
      });
    }
  }

  // Extract bad patterns from improvements
  if (evaluation.critical_improvements) {
    for (const improvement of evaluation.critical_improvements) {
      patterns.push({
        pattern_type: 'bad_design',
        pattern_category: 'general',
        pattern_name: improvement.substring(0, 50),
        pattern_description: improvement,
        confidence: 0.6
      });
    }
  }

  // Store patterns
  for (const pattern of patterns) {
    const { error } = await supabase
      .from('jade_design_patterns')
      .upsert(pattern, { onConflict: 'pattern_name,pattern_category' });

    if (!error) {
      // Update pattern count
      const { data: current } = await supabase
        .from('jade_evolution')
        .select('patterns_learned')
        .eq('agent_id', 'jade_critic_001')
        .single();

      await supabase
        .from('jade_evolution')
        .update({
          patterns_learned: (current?.patterns_learned || 0) + 1
        })
        .eq('agent_id', 'jade_critic_001');
    }
  }
}
