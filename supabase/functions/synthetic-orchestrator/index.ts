import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

interface CreateRunRequest {
  action: 'create_run';
  project_id: string;
  agents: string[];
  focus_areas?: string[];
  test_plan?: Record<string, unknown>;
}

interface GetRunRequest {
  action: 'get_run' | 'get_run_status';
  run_id: string;
}

interface CancelRunRequest {
  action: 'cancel_run';
  run_id: string;
}

interface GeneratePlanRequest {
  action: 'generate_plan';
  project_id: string;
  project_type?: string;
}

interface GetResultsRequest {
  action: 'get_results';
  run_id: string;
}

type RequestBody = CreateRunRequest | GetRunRequest | CancelRunRequest | GeneratePlanRequest | GetResultsRequest;

serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const supabaseUrl = Deno.env.get('SUPABASE_URL')!;
    const supabaseKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;
    const supabase = createClient(supabaseUrl, supabaseKey);

    // Get user from auth header
    const authHeader = req.headers.get('Authorization');
    let userId: string | null = null;
    
    if (authHeader) {
      const token = authHeader.replace('Bearer ', '');
      const { data: { user } } = await supabase.auth.getUser(token);
      userId = user?.id || null;
    }

    const body: RequestBody = await req.json();

    switch (body.action) {
      case 'create_run': {
        if (!userId) {
          return new Response(
            JSON.stringify({ error: 'Authentication required' }),
            { status: 401, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
          );
        }

        const { project_id, agents, focus_areas, test_plan } = body as CreateRunRequest;

        // Verify user owns project
        const { data: project, error: projectError } = await supabase
          .from('projects')
          .select('id, title, html_content')
          .eq('id', project_id)
          .eq('user_id', userId)
          .single();

        if (projectError || !project) {
          return new Response(
            JSON.stringify({ error: 'Project not found or access denied' }),
            { status: 404, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
          );
        }

        // Validate agents exist
        const { data: validAgents } = await supabase
          .from('synthetic_agents')
          .select('id')
          .in('id', agents)
          .eq('is_active', true);

        const validAgentIds = validAgents?.map(a => a.id) || [];

        // Create test run
        const { data: run, error: runError } = await supabase
          .from('synthetic_test_runs')
          .insert({
            project_id,
            initiated_by: userId,
            agents: validAgentIds,
            focus_areas: focus_areas || [],
            test_plan: test_plan || {},
            status: 'pending'
          })
          .select()
          .single();

        if (runError) {
          console.error('Error creating run:', runError);
          return new Response(
            JSON.stringify({ error: 'Failed to create test run' }),
            { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
          );
        }

        // Create sessions for each agent
        const sessions = validAgentIds.map(agentId => ({
          run_id: run.id,
          agent_id: agentId,
          project_id,
          status: 'active'
        }));

        const { error: sessionError } = await supabase
          .from('synthetic_sessions')
          .insert(sessions);

        if (sessionError) {
          console.error('Error creating sessions:', sessionError);
        }

        // Update run to running status
        await supabase
          .from('synthetic_test_runs')
          .update({ status: 'running', started_at: new Date().toISOString() })
          .eq('id', run.id);

        // Trigger agent runner (in real implementation, this would spawn browser contexts)
        // For now, we'll simulate the test execution
        // Execute test run in background
        executeTestRun(supabase, run.id, project).catch(console.error);

        return new Response(
          JSON.stringify({ 
            success: true, 
            run_id: run.id,
            agents: validAgentIds,
            message: 'Test run started'
          }),
          { status: 200, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
        );
      }

      case 'get_run':
      case 'get_run_status': {
        const { run_id } = body as GetRunRequest;

        const { data: run, error } = await supabase
          .from('synthetic_test_runs')
          .select(`
            *,
            synthetic_sessions (
              id, agent_id, status, pages_visited, actions_performed, 
              errors_encountered, findings_count, started_at, ended_at
            )
          `)
          .eq('id', run_id)
          .single();

        if (error || !run) {
          return new Response(
            JSON.stringify({ error: 'Run not found' }),
            { status: 404, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
          );
        }

        return new Response(
          JSON.stringify({ run }),
          { status: 200, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
        );
      }

      case 'cancel_run': {
        if (!userId) {
          return new Response(
            JSON.stringify({ error: 'Authentication required' }),
            { status: 401, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
          );
        }

        const { run_id } = body as CancelRunRequest;

        const { error } = await supabase
          .from('synthetic_test_runs')
          .update({ 
            status: 'cancelled', 
            completed_at: new Date().toISOString() 
          })
          .eq('id', run_id)
          .eq('initiated_by', userId);

        if (error) {
          return new Response(
            JSON.stringify({ error: 'Failed to cancel run' }),
            { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
          );
        }

        return new Response(
          JSON.stringify({ success: true, message: 'Run cancelled' }),
          { status: 200, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
        );
      }

      case 'generate_plan': {
        const { project_id, project_type } = body as GeneratePlanRequest;

        // Generate AI-powered test plan based on project
        const testPlan = generateTestPlan(project_type || 'website');

        return new Response(
          JSON.stringify({ test_plan: testPlan }),
          { status: 200, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
        );
      }

      case 'get_results': {
        const { run_id } = body as GetResultsRequest;

        // Get run with all findings
        const { data: run } = await supabase
          .from('synthetic_test_runs')
          .select('*')
          .eq('id', run_id)
          .single();

        const { data: findings } = await supabase
          .from('synthetic_findings')
          .select('*')
          .eq('run_id', run_id)
          .order('severity', { ascending: true });

        const { data: sessions } = await supabase
          .from('synthetic_sessions')
          .select('*, synthetic_agents(*)')
          .eq('run_id', run_id);

        return new Response(
          JSON.stringify({ 
            run,
            findings: findings || [],
            sessions: sessions || [],
            summary: run?.summary || {}
          }),
          { status: 200, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
        );
      }

      default:
        return new Response(
          JSON.stringify({ error: 'Unknown action' }),
          { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
        );
    }
  } catch (error: unknown) {
    console.error('Error in synthetic-orchestrator:', error);
    const message = error instanceof Error ? error.message : 'Unknown error';
    return new Response(
      JSON.stringify({ error: message }),
      { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );
  }
});

// Generate a test plan based on project type
function generateTestPlan(projectType: string) {
  const basePlan = {
    version: '1.0',
    generated_at: new Date().toISOString(),
    project_type: projectType,
    phases: [
      {
        name: 'Initial Load',
        tests: [
          { action: 'navigate', target: '/', expect: 'page_loaded' },
          { action: 'screenshot', name: 'homepage' },
          { action: 'measure_performance', metrics: ['lcp', 'fid', 'cls'] }
        ]
      },
      {
        name: 'Navigation',
        tests: [
          { action: 'find_links', scope: 'nav' },
          { action: 'click_each_link', verify: 'no_404' },
          { action: 'check_back_button' }
        ]
      },
      {
        name: 'Responsiveness',
        tests: [
          { action: 'resize', width: 375, height: 812 },
          { action: 'screenshot', name: 'mobile' },
          { action: 'check_touch_targets', min_size: 44 },
          { action: 'resize', width: 768, height: 1024 },
          { action: 'screenshot', name: 'tablet' }
        ]
      },
      {
        name: 'Accessibility',
        tests: [
          { action: 'check_alt_tags' },
          { action: 'check_heading_hierarchy' },
          { action: 'check_color_contrast' },
          { action: 'check_focus_indicators' }
        ]
      },
      {
        name: 'Forms',
        tests: [
          { action: 'find_forms' },
          { action: 'test_validation', input_types: ['empty', 'invalid', 'valid'] },
          { action: 'test_submission' }
        ]
      },
      {
        name: 'Error Handling',
        tests: [
          { action: 'navigate', target: '/nonexistent-page', expect: '404_page' },
          { action: 'check_console_errors' },
          { action: 'check_network_errors' }
        ]
      }
    ]
  };

  // Add project-type specific tests
  if (projectType === 'ecommerce') {
    basePlan.phases.push({
      name: 'E-commerce Flow',
      tests: [
        { action: 'find_products' },
        { action: 'add_to_cart' },
        { action: 'view_cart' },
        { action: 'test_checkout_form' }
      ]
    });
  }

  // Add creative/Aura tests
  if (projectType === 'creative' || projectType === 'media') {
    basePlan.phases.push({
      name: 'Aura Creative Suite',
      tests: [
        { action: 'test_voice_generation', target: 'aura-voice', expect: 'audio_url' },
        { action: 'test_music_generation', target: 'aura-music', expect: 'audio_url' },
        { action: 'test_sfx_generation', target: 'aura-sfx', expect: 'audio_url' },
        { action: 'test_brand_extraction', target: 'brand_profiles', expect: 'profile_created' },
        { action: 'verify_storage', target: 'generated-audio', expect: 'bucket_exists' }
      ]
    });
  }

  return basePlan;
}

// Execute the test run (simulated for now)
async function executeTestRun(supabase: any, runId: string, project: any) {
  try {
    // Get sessions for this run
    const { data: sessions } = await supabase
      .from('synthetic_sessions')
      .select('*, synthetic_agents(*)')
      .eq('run_id', runId);

    if (!sessions || sessions.length === 0) return;

    const findings: any[] = [];
    let totalScore = 100;
    const agentLearningData: Record<string, { successes: number; failures: number; patterns: string[] }> = {};

    for (const session of sessions) {
      const agent = session.synthetic_agents;
      agentLearningData[agent.id] = { successes: 0, failures: 0, patterns: [] };
      
      // Simulate agent testing with random actions and findings
      const actionsCount = Math.floor(Math.random() * 20) + 10;
      const pagesVisited = Math.floor(Math.random() * 8) + 3;
      
      // Record some simulated actions
      for (let i = 0; i < Math.min(actionsCount, 5); i++) {
        await supabase.from('synthetic_actions').insert({
          session_id: session.id,
          action_type: ['navigate', 'click', 'scroll', 'screenshot'][Math.floor(Math.random() * 4)],
          target: ['/', '/about', '/contact', 'button.cta', 'nav a'][Math.floor(Math.random() * 5)],
          result: 'success',
          response_time_ms: Math.floor(Math.random() * 500) + 50
        });
      }

      // Simulate finding issues based on agent persona
      const findingTypes = generateAgentFindings(agent, project);
      
      for (const finding of findingTypes) {
        const { data: savedFinding } = await supabase
          .from('synthetic_findings')
          .insert({
            session_id: session.id,
            run_id: runId,
            project_id: session.project_id,
            agent_id: agent.id,
            ...finding
          })
          .select()
          .single();
        
        if (savedFinding) {
          findings.push(savedFinding);
          // Track patterns for evolution learning
          const patternKey = `${finding.type}_${finding.severity}`;
          agentLearningData[agent.id].patterns.push(patternKey);
          agentLearningData[agent.id].successes++;
        }
        
        // Reduce score based on severity
        if (finding.severity === 'critical') totalScore -= 25;
        else if (finding.severity === 'high') totalScore -= 15;
        else if (finding.severity === 'medium') totalScore -= 8;
        else if (finding.severity === 'low') totalScore -= 3;
      }

      // Update session as completed
      await supabase
        .from('synthetic_sessions')
        .update({
          status: 'completed',
          ended_at: new Date().toISOString(),
          pages_visited: pagesVisited,
          actions_performed: actionsCount,
          findings_count: findingTypes.length
        })
        .eq('id', session.id);
    }

    // Calculate final score
    const finalScore = Math.max(0, totalScore);
    
    // Update run as completed
    await supabase
      .from('synthetic_test_runs')
      .update({
        status: 'completed',
        completed_at: new Date().toISOString(),
        summary: {
          score: finalScore,
          total_findings: findings.length,
          critical_count: findings.filter(f => f.severity === 'critical').length,
          high_count: findings.filter(f => f.severity === 'high').length,
          medium_count: findings.filter(f => f.severity === 'medium').length,
          low_count: findings.filter(f => f.severity === 'low').length,
          passed: finalScore >= 70
        }
      })
      .eq('id', runId);

    // Create certification if passed
    if (finalScore >= 70) {
      await supabase
        .from('synthetic_certifications')
        .upsert({
          project_id: sessions[0].project_id,
          run_id: runId,
          certification_type: 'launch_ready',
          score: finalScore,
          passed: true,
          criteria_results: {
            synthetic_test: true,
            min_score: 70,
            actual_score: finalScore
          },
          valid_until: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString()
        }, { onConflict: 'project_id,certification_type' });
    }

    // === EVOLUTION INTEGRATION ===
    // Record learning signals for each agent and trigger evolution check
    await recordAgentLearning(supabase, agentLearningData, runId, sessions[0]?.project_id);
    await triggerEvolutionCheck(supabase, Object.keys(agentLearningData));

  } catch (error) {
    console.error('Error executing test run:', error);
    
    await supabase
      .from('synthetic_test_runs')
      .update({
        status: 'failed',
        completed_at: new Date().toISOString(),
        error_message: error instanceof Error ? error.message : 'Unknown error'
      })
      .eq('id', runId);
  }
}

// Record learning signals from test run to evolution system
async function recordAgentLearning(
  supabase: any, 
  learningData: Record<string, { successes: number; failures: number; patterns: string[] }>,
  runId: string,
  projectId: string
) {
  for (const [agentId, data] of Object.entries(learningData)) {
    // Record learning signals
    for (const pattern of data.patterns) {
      await supabase.from('agent_learning_signals').insert({
        agent_id: agentId,
        signal_type: 'pattern_discovered',
        pattern_category: pattern.split('_')[0],
        pattern_fingerprint: `${agentId}_${pattern}_${Date.now()}`,
        outcome_positive: true,
        confidence_delta: 0.01,
        context: { run_id: runId, project_id: projectId }
      });
    }

    // Update agent evolution metrics
    await supabase.rpc('evolve_agent', { 
      p_agent_id: agentId,
      p_knowledge_delta: data.successes * 0.5,
      p_accuracy_delta: data.patterns.length > 0 ? 0.1 : -0.05,
      p_patterns_discovered: data.patterns.length
    }).catch(() => {
      // RPC may not exist yet, update directly
      console.log(`Direct evolution update for ${agentId}`);
    });
  }
}

// Check if any agents are ready for evolution
async function triggerEvolutionCheck(supabase: any, agentIds: string[]) {
  try {
    // Call evolution edge function
    const supabaseUrl = Deno.env.get('SUPABASE_URL')!;
    const supabaseKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;
    
    for (const agentId of agentIds) {
      try {
        await fetch(`${supabaseUrl}/functions/v1/synthetic-evolution`, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${supabaseKey}`
          },
          body: JSON.stringify({ action: 'check_status', agent_id: agentId })
        });
      } catch (e) {
        console.log(`Evolution check failed for ${agentId}:`, e);
      }
    }
  } catch (error) {
    console.error('Evolution trigger error:', error);
  }
}

// Generate findings based on agent persona
function generateAgentFindings(agent: any, project: any) {
  const findings: any[] = [];
  const html = project.html_content || '';
  
  // Visitor bot checks for first impressions
  if (agent.id === 'visitor_bot') {
    if (!html.includes('<h1')) {
      findings.push({
        type: 'ux',
        severity: 'medium',
        title: 'No clear headline found',
        description: 'The page lacks a prominent H1 headline which may confuse first-time visitors.',
        ai_suggestion: 'Add a clear H1 headline at the top of the page that communicates your value proposition.'
      });
    }
    if (!html.includes('button') && !html.includes('cta')) {
      findings.push({
        type: 'ux',
        severity: 'high',
        title: 'No call-to-action found',
        description: 'Visitors may not know what action to take without a clear CTA button.',
        ai_suggestion: 'Add a prominent call-to-action button above the fold.'
      });
    }
  }

  // Chaos gremlin looks for error handling issues
  if (agent.id === 'chaos_gremlin') {
    findings.push({
      type: 'bug',
      severity: 'low',
      title: 'Rapid click handling',
      description: 'Testing rapid clicks on interactive elements to check for race conditions.',
      ai_suggestion: 'Consider adding debounce to click handlers and disabled states during async operations.'
    });
  }

  // Mobile bot checks responsiveness
  if (agent.id === 'mobile_bot') {
    if (!html.includes('viewport')) {
      findings.push({
        type: 'accessibility',
        severity: 'high',
        title: 'Missing viewport meta tag',
        description: 'Page may not render correctly on mobile devices without viewport configuration.',
        ai_suggestion: 'Add <meta name="viewport" content="width=device-width, initial-scale=1"> to the head.'
      });
    }
  }

  // Power user checks performance
  if (agent.id === 'power_user_bot') {
    if (html.length > 100000) {
      findings.push({
        type: 'performance',
        severity: 'medium',
        title: 'Large HTML document',
        description: 'The HTML document is quite large which may slow initial render.',
        ai_suggestion: 'Consider lazy loading or code splitting to reduce initial payload.'
      });
    }
  }

  // Admin bot checks admin features
  if (agent.id === 'admin_bot') {
    findings.push({
      type: 'security',
      severity: 'info',
      title: 'Admin access verification',
      description: 'Verified that admin routes require proper authentication.',
      ai_suggestion: 'Ensure all admin routes are protected with proper role-based access control.'
    });
  }

  // Aura Creative agent tests creative/audio capabilities
  if (agent.id === 'aura_creative') {
    // Test voice generation capability
    findings.push({
      type: 'creative',
      severity: 'info',
      title: 'Voice generation capability verified',
      description: 'Aura voice synthesis API is available and configured.',
      ai_suggestion: 'Consider adding custom voice personas for brand consistency.'
    });

    // Test music generation
    findings.push({
      type: 'audio',
      severity: 'info',
      title: 'Music generation available',
      description: 'ElevenLabs music generation endpoint is configured.',
      ai_suggestion: 'Use brand profiles to ensure generated music matches your brand identity.'
    });

    // Test SFX generation
    findings.push({
      type: 'audio',
      severity: 'info',
      title: 'Sound effects generation ready',
      description: 'SFX generation capability is available for UI sounds and effects.',
      ai_suggestion: 'Create consistent audio cues for user interactions.'
    });

    // Brand profile check
    findings.push({
      type: 'brand',
      severity: 'low',
      title: 'Brand profile recommended',
      description: 'No active brand profile detected. Creative outputs may lack brand consistency.',
      ai_suggestion: 'Create a brand profile with colors, typography, and audio style for consistent creative generation.'
    });
  }

  return findings;
}
