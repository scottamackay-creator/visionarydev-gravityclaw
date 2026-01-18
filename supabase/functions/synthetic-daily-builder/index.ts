import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

interface DailyBuildRequest {
  action: 'run_daily_build' | 'get_random_idea' | 'get_build_stats' | 'get_recent_builds' | 'trigger_build';
  agentId?: string;
  ideaId?: string;
  complexity?: 'simple' | 'medium' | 'complex';
  category?: string;
  limit?: number;
}

interface AppIdea {
  id: string;
  idea: string;
  category: string;
  complexity: string;
  features: string[];
  times_built: number;
  avg_score: number;
}

interface BuildResult {
  buildId: string;
  idea: AppIdea;
  html: string;
  siteName: string;
  publishedUrl: string;
  testScore: number | null;
  findingsCount: number;
  patternsDiscovered: string[];
  timings: {
    generation: number;
    publish: number;
    test: number;
    total: number;
  };
}

serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response(null, { headers: corsHeaders });
  }

  const startTime = Date.now();

  try {
    const supabaseUrl = Deno.env.get('SUPABASE_URL')!;
    const supabaseKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;
    const supabase = createClient(supabaseUrl, supabaseKey);

    const { action, agentId, ideaId, complexity, category, limit } = await req.json() as DailyBuildRequest;

    let result: unknown;
    switch (action) {
      case 'run_daily_build':
        result = await runDailyBuild(supabase, agentId || 'daily_builder');
        break;
      case 'get_random_idea':
        result = await getRandomIdea(supabase, complexity, category);
        break;
      case 'get_build_stats':
        result = await getBuildStats(supabase);
        break;
      case 'get_recent_builds':
        result = await getRecentBuilds(supabase, limit || 30);
        break;
      case 'trigger_build':
        result = await triggerSpecificBuild(supabase, ideaId!, agentId || 'manual_builder');
        break;
      default:
        throw new Error(`Unknown action: ${action}`);
    }

    return new Response(
      JSON.stringify({ success: true, ...result as object }),
      { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );

  } catch (error: unknown) {
    console.error('Daily builder error:', error);
    const message = error instanceof Error ? error.message : 'Unknown error';
    return new Response(
      JSON.stringify({ success: false, error: message, duration_ms: Date.now() - startTime }),
      { headers: { ...corsHeaders, 'Content-Type': 'application/json' }, status: 500 }
    );
  }
});

// Get a random app idea weighted by least-built
// deno-lint-ignore no-explicit-any
async function getRandomIdea(supabase: any, complexity?: string, category?: string): Promise<{ idea: AppIdea }> {
  let query = supabase
    .from('synthetic_app_ideas')
    .select('*')
    .order('times_built', { ascending: true })
    .order('last_built_at', { ascending: true, nullsFirst: true })
    .limit(10);

  if (complexity) {
    query = query.eq('complexity', complexity);
  }
  if (category) {
    query = query.eq('category', category);
  }

  const { data: ideas, error } = await query;

  if (error || !ideas || ideas.length === 0) {
    throw new Error('No app ideas available');
  }

  // Weighted random selection - prefer least built
  const weights = ideas.map((_: AppIdea, index: number) => ideas.length - index);
  const totalWeight = weights.reduce((a: number, b: number) => a + b, 0);
  let random = Math.random() * totalWeight;
  
  let selectedIdea = ideas[0];
  for (let i = 0; i < ideas.length; i++) {
    random -= weights[i];
    if (random <= 0) {
      selectedIdea = ideas[i];
      break;
    }
  }

  return { idea: selectedIdea };
}

// Run a full daily build cycle
// deno-lint-ignore no-explicit-any
async function runDailyBuild(supabase: any, agentId: string): Promise<{ build: BuildResult }> {
  const buildStartTime = Date.now();
  
  // 1. Get a random idea
  const { idea } = await getRandomIdea(supabase);
  console.log(`[Daily Build] Selected idea: ${idea.idea} (${idea.category})`);

  // 2. Create build record
  const { data: buildRecord, error: insertError } = await supabase
    .from('synthetic_daily_builds')
    .insert({
      idea_id: idea.id,
      agent_id: agentId,
      idea_text: idea.idea,
      status: 'generating',
    })
    .select()
    .single();

  if (insertError) throw insertError;
  const buildId = buildRecord.id;

  try {
    // 3. Generate MVP using grok-scaffold
    const genStartTime = Date.now();
    console.log(`[Daily Build] Generating MVP for: ${idea.idea}`);
    
    const generateResponse = await fetch(`${Deno.env.get('SUPABASE_URL')}/functions/v1/grok-scaffold`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')}`
      },
      body: JSON.stringify({
        action: 'mvp',
        idea: `${idea.idea}. Features to include: ${idea.features?.join(', ') || 'basic functionality'}. 
               Make it production-ready with beautiful UI, animations, and full functionality.`
      })
    });

    if (!generateResponse.ok) {
      throw new Error(`MVP generation failed: ${generateResponse.status}`);
    }

    const genResult = await generateResponse.json();
    const generatedHtml = genResult.html;
    const genTime = Date.now() - genStartTime;

    if (!generatedHtml) {
      throw new Error('No HTML generated');
    }

    // Update status to publishing
    await supabase
      .from('synthetic_daily_builds')
      .update({ 
        status: 'publishing',
        generated_html: generatedHtml,
        generation_time_ms: genTime
      })
      .eq('id', buildId);

    // 4. Create a temporary project and publish
    const pubStartTime = Date.now();
    const siteName = `daily-${new Date().toISOString().split('T')[0]}-${Math.random().toString(36).substring(2, 8)}`;
    
    // Create temp project
    const { data: tempProject, error: projectError } = await supabase
      .from('projects')
      .insert({
        title: `Daily Build: ${idea.idea.substring(0, 50)}`,
        description: `Auto-generated by ${agentId}`,
        html_content: generatedHtml,
        site_name: siteName,
        user_id: '00000000-0000-0000-0000-000000000000', // System user
        is_synthetic: true,
      })
      .select()
      .single();

    if (projectError) {
      console.error('Failed to create temp project:', projectError);
      // Continue without publishing
    }

    let publishedUrl = '';
    let pubTime = 0;
    
    if (tempProject) {
      // Publish using r2-deploy (using service role since this is automated)
      try {
        const deployResponse = await fetch(`${Deno.env.get('SUPABASE_URL')}/functions/v1/r2-deploy`, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')}`
          },
          body: JSON.stringify({
            projectId: tempProject.id,
            html: generatedHtml,
            title: tempProject.title
          })
        });

        if (deployResponse.ok) {
          const deployResult = await deployResponse.json();
          publishedUrl = deployResult.url || deployResult.subdomainUrl || '';
        }
      } catch (e) {
        console.error('Deploy error (non-fatal):', e);
      }
      pubTime = Date.now() - pubStartTime;
    }

    // Update with publish results
    await supabase
      .from('synthetic_daily_builds')
      .update({ 
        status: 'testing',
        site_name: siteName,
        published_url: publishedUrl,
        publish_time_ms: pubTime
      })
      .eq('id', buildId);

    // 5. Run synthetic tests (if we have a published URL)
    const testStartTime = Date.now();
    let testScore: number | null = null;
    let findingsCount = 0;
    let testRunId: string | null = null;

    if (publishedUrl && tempProject) {
      try {
        const testResponse = await fetch(`${Deno.env.get('SUPABASE_URL')}/functions/v1/synthetic-orchestrator`, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')}`
          },
          body: JSON.stringify({
            action: 'create_run',
            projectId: tempProject.id,
            focusAreas: ['accessibility', 'forms', 'performance', 'navigation']
          })
        });

        if (testResponse.ok) {
          const testResult = await testResponse.json();
          testScore = testResult.run?.final_score || null;
          findingsCount = testResult.run?.findings_count || 0;
          testRunId = testResult.run?.id || null;
        }
      } catch (e) {
        console.error('Test error (non-fatal):', e);
      }
    }
    const testTime = Date.now() - testStartTime;

    // 6. Analyze patterns and learn
    await supabase
      .from('synthetic_daily_builds')
      .update({ status: 'learning' })
      .eq('id', buildId);

    const patternsDiscovered = analyzePatterns(generatedHtml, idea);
    const buildQualityScore = calculateBuildQuality(generatedHtml, testScore);

    // Log learning signals
    await supabase.from('grok_learning_signals').insert({
      signal_type: 'daily_build_completion',
      pattern_category: idea.category,
      prompt_category: 'daily_build',
      context: {
        idea: idea.idea,
        complexity: idea.complexity,
        test_score: testScore,
        build_quality: buildQualityScore,
        patterns: patternsDiscovered
      },
      outcome_positive: (testScore || 0) >= 70
    });

    // Update idea stats
    await supabase
      .from('synthetic_app_ideas')
      .update({
        times_built: idea.times_built + 1,
        last_built_at: new Date().toISOString(),
        avg_score: idea.avg_score > 0 
          ? (idea.avg_score + (testScore || 0)) / 2 
          : (testScore || 0)
      })
      .eq('id', idea.id);

    // 7. Complete the build
    const totalTime = Date.now() - buildStartTime;
    
    await supabase
      .from('synthetic_daily_builds')
      .update({
        status: 'completed',
        test_run_id: testRunId,
        test_score: testScore,
        findings_count: findingsCount,
        patterns_discovered: patternsDiscovered,
        build_quality_score: buildQualityScore,
        test_time_ms: testTime,
        total_time_ms: totalTime,
        completed_at: new Date().toISOString()
      })
      .eq('id', buildId);

    console.log(`[Daily Build] Completed in ${totalTime}ms. Score: ${testScore}, Quality: ${buildQualityScore}`);

    return {
      build: {
        buildId,
        idea,
        html: generatedHtml,
        siteName,
        publishedUrl,
        testScore,
        findingsCount,
        patternsDiscovered,
        timings: {
          generation: genTime,
          publish: pubTime,
          test: testTime,
          total: totalTime
        }
      }
    };

  } catch (error) {
    // Mark build as failed
    await supabase
      .from('synthetic_daily_builds')
      .update({
        status: 'failed',
        error_message: error instanceof Error ? error.message : 'Unknown error',
        total_time_ms: Date.now() - buildStartTime,
        completed_at: new Date().toISOString()
      })
      .eq('id', buildId);

    throw error;
  }
}

// Trigger a specific build from an idea
// deno-lint-ignore no-explicit-any
async function triggerSpecificBuild(supabase: any, ideaId: string, agentId: string): Promise<{ build: BuildResult }> {
  const { data: idea, error } = await supabase
    .from('synthetic_app_ideas')
    .select('*')
    .eq('id', ideaId)
    .single();

  if (error || !idea) {
    throw new Error('Idea not found');
  }

  // Use the same build logic but with specific idea
  return runDailyBuild(supabase, agentId);
}

// Get build statistics
// deno-lint-ignore no-explicit-any
async function getBuildStats(supabase: any) {
  const today = new Date().toISOString().split('T')[0];
  const thirtyDaysAgo = new Date(Date.now() - 30 * 24 * 60 * 60 * 1000).toISOString();

  // Total builds
  const { count: totalBuilds } = await supabase
    .from('synthetic_daily_builds')
    .select('*', { count: 'exact', head: true });

  // Builds today
  const { count: buildsToday } = await supabase
    .from('synthetic_daily_builds')
    .select('*', { count: 'exact', head: true })
    .eq('build_date', today);

  // Successful builds (last 30 days)
  const { count: successfulBuilds } = await supabase
    .from('synthetic_daily_builds')
    .select('*', { count: 'exact', head: true })
    .eq('status', 'completed')
    .gte('created_at', thirtyDaysAgo);

  // Failed builds (last 30 days)
  const { count: failedBuilds } = await supabase
    .from('synthetic_daily_builds')
    .select('*', { count: 'exact', head: true })
    .eq('status', 'failed')
    .gte('created_at', thirtyDaysAgo);

  // Average scores
  const { data: scoreData } = await supabase
    .from('synthetic_daily_builds')
    .select('test_score, build_quality_score')
    .eq('status', 'completed')
    .gte('created_at', thirtyDaysAgo)
    .not('test_score', 'is', null);

  const avgTestScore = scoreData?.length 
    ? scoreData.reduce((sum: number, b: { test_score: number }) => sum + (b.test_score || 0), 0) / scoreData.length 
    : 0;

  const avgQualityScore = scoreData?.length 
    ? scoreData.reduce((sum: number, b: { build_quality_score: number }) => sum + (b.build_quality_score || 0), 0) / scoreData.length 
    : 0;

  // Category distribution
  const { data: categoryData } = await supabase
    .from('synthetic_daily_builds')
    .select('idea_id, synthetic_app_ideas(category)')
    .eq('status', 'completed')
    .gte('created_at', thirtyDaysAgo);

  const categoryCounts: Record<string, number> = {};
  // deno-lint-ignore no-explicit-any
  categoryData?.forEach((b: any) => {
    const cat = b.synthetic_app_ideas?.category || 'unknown';
    categoryCounts[cat] = (categoryCounts[cat] || 0) + 1;
  });

  // Ideas count
  const { count: totalIdeas } = await supabase
    .from('synthetic_app_ideas')
    .select('*', { count: 'exact', head: true });

  return {
    stats: {
      totalBuilds: totalBuilds || 0,
      buildsToday: buildsToday || 0,
      successfulBuilds: successfulBuilds || 0,
      failedBuilds: failedBuilds || 0,
      successRate: successfulBuilds && (successfulBuilds + (failedBuilds || 0)) > 0 
        ? Math.round((successfulBuilds / (successfulBuilds + (failedBuilds || 0))) * 100) 
        : 0,
      avgTestScore: Math.round(avgTestScore),
      avgQualityScore: Math.round(avgQualityScore),
      totalIdeas: totalIdeas || 0,
      categoryDistribution: categoryCounts
    }
  };
}

// Get recent builds
// deno-lint-ignore no-explicit-any
async function getRecentBuilds(supabase: any, limit: number) {
  const { data: builds, error } = await supabase
    .from('synthetic_daily_builds')
    .select(`
      *,
      synthetic_app_ideas(idea, category, complexity)
    `)
    .order('created_at', { ascending: false })
    .limit(limit);

  if (error) throw error;

  return { builds: builds || [] };
}

// Analyze patterns in generated code
function analyzePatterns(html: string, idea: AppIdea): string[] {
  const patterns: string[] = [];

  // Check for common patterns
  if (html.includes('flex') || html.includes('grid')) patterns.push('modern-layout');
  if (html.includes('animation') || html.includes('@keyframes') || html.includes('transition')) patterns.push('animations');
  if (html.includes('gradient')) patterns.push('gradients');
  if (html.includes('border-radius') || html.includes('rounded')) patterns.push('rounded-corners');
  if (html.includes('box-shadow') || html.includes('shadow')) patterns.push('shadows');
  if (html.includes('hover:') || html.includes(':hover')) patterns.push('hover-effects');
  if (html.includes('localStorage') || html.includes('sessionStorage')) patterns.push('local-storage');
  if (html.includes('form') || html.includes('input')) patterns.push('forms');
  if (html.includes('button') || html.includes('btn')) patterns.push('buttons');
  if (html.includes('modal') || html.includes('dialog')) patterns.push('modals');
  if (html.includes('dark') || html.includes('theme')) patterns.push('dark-mode');
  if (html.includes('responsive') || html.includes('@media')) patterns.push('responsive');
  if (html.includes('icon') || html.includes('svg')) patterns.push('icons');

  // Category-specific patterns
  if (idea.category === 'ecommerce' && html.includes('cart')) patterns.push('shopping-cart');
  if (idea.category === 'dashboard' && html.includes('chart')) patterns.push('charts');
  if (idea.category === 'forms' && html.includes('validation')) patterns.push('form-validation');

  return patterns;
}

// Calculate build quality score
function calculateBuildQuality(html: string, testScore: number | null): number {
  let score = 50; // Base score

  // HTML structure quality
  if (html.includes('<!DOCTYPE html>')) score += 5;
  if (html.includes('<meta charset')) score += 5;
  if (html.includes('<meta name="viewport"')) score += 5;
  if (html.includes('<title>')) score += 5;
  
  // Styling quality
  if (html.includes('style') || html.includes('css')) score += 5;
  if (html.length > 5000) score += 5; // Substantial content
  if (html.length > 10000) score += 5; // Very substantial

  // Interactivity
  if (html.includes('addEventListener') || html.includes('onclick')) score += 5;
  if (html.includes('function')) score += 5;

  // Factor in test score
  if (testScore !== null) {
    score = Math.round((score + testScore) / 2);
  }

  return Math.min(100, Math.max(0, score));
}
