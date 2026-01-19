import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

interface OrchestratorRequest {
  action: 'analyze' | 'build' | 'review' | 'deploy' | 'full-pipeline';
  code?: {
    html?: string;
    css?: string;
    js?: string;
  };
  options?: {
    minScore?: number;
    checks?: string[];
    autoFix?: boolean;
    agents?: string[];
  };
  context?: Record<string, any>;
}

interface AgentResult {
  agent: string;
  success: boolean;
  score?: number;
  data?: any;
  error?: string;
  duration?: number;
}

interface PipelineResult {
  success: boolean;
  overallScore: number;
  passed: boolean;
  results: AgentResult[];
  recommendations: string[];
  autoFixes?: any[];
}

const getSupabase = () => {
  return createClient(
    Deno.env.get("SUPABASE_URL")!,
    Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!
  );
};

// Agent function mapping
const AGENT_FUNCTIONS: Record<string, string> = {
  seo: 'seo-analyzer',
  accessibility: 'wcag-analyzer',
  performance: 'perf-analyzer',
  jade: 'jade-evaluator',
  phoenix: 'phoenix-content',
  sterling: 'sterling-revenue',
  aura: 'aura-creative-agent',
  atlas: 'atlas-architect',
  lumen: 'lumen-accessibility',
  catalyst: 'catalyst-growth',
};

async function invokeAgent(
  supabase: any,
  agentName: string,
  payload: any
): Promise<AgentResult> {
  const startTime = Date.now();
  const functionName = AGENT_FUNCTIONS[agentName];
  
  if (!functionName) {
    return {
      agent: agentName,
      success: false,
      error: `Unknown agent: ${agentName}`,
    };
  }

  try {
    const { data, error } = await supabase.functions.invoke(functionName, {
      body: payload,
    });

    if (error) throw error;

    return {
      agent: agentName,
      success: true,
      score: data?.score || data?.report?.score,
      data,
      duration: Date.now() - startTime,
    };
  } catch (error) {
    return {
      agent: agentName,
      success: false,
      error: error instanceof Error ? error.message : 'Agent invocation failed',
      duration: Date.now() - startTime,
    };
  }
}

async function runQualityPipeline(
  supabase: any,
  code: OrchestratorRequest['code'],
  options: OrchestratorRequest['options']
): Promise<PipelineResult> {
  const checks = options?.checks || ['seo', 'accessibility', 'performance'];
  const minScore = options?.minScore || 80;
  const autoFix = options?.autoFix || false;

  // Run all checks in parallel
  const promises = checks.map(check => {
    const payload: any = {};
    
    switch (check) {
      case 'seo':
        payload.action = 'analyze';
        payload.html = code?.html;
        break;
      case 'accessibility':
        payload.html = code?.html;
        payload.css = code?.css;
        payload.action = autoFix ? 'fix' : 'check';
        break;
      case 'performance':
        payload.action = 'analyze';
        payload.html = code?.html;
        payload.css = code?.css;
        payload.js = code?.js;
        break;
      default:
        payload.task = `Analyze code quality for ${check}`;
        payload.context = { code };
    }

    return invokeAgent(supabase, check, payload);
  });

  const results = await Promise.all(promises);
  
  // Calculate overall score
  const scores = results.filter(r => r.success && r.score != null).map(r => r.score!);
  const overallScore = scores.length > 0 
    ? Math.round(scores.reduce((a, b) => a + b, 0) / scores.length) 
    : 0;

  // Gather recommendations
  const recommendations: string[] = [];
  const autoFixes: any[] = [];

  results.forEach(result => {
    if (!result.success) {
      recommendations.push(`Fix ${result.agent}: ${result.error}`);
    } else if (result.score && result.score < minScore) {
      recommendations.push(`Improve ${result.agent} score from ${result.score} to at least ${minScore}`);
    }

    // Collect auto-fixes from accessibility checks
    if (result.data?.report?.autoFixes) {
      autoFixes.push(...result.data.report.autoFixes);
    }
  });

  return {
    success: results.every(r => r.success),
    overallScore,
    passed: overallScore >= minScore,
    results,
    recommendations,
    autoFixes: autoFixes.length > 0 ? autoFixes : undefined,
  };
}

async function runBuildPipeline(
  supabase: any,
  context: Record<string, any>
): Promise<any> {
  // This orchestrates a full build process
  const steps = [
    { name: 'context', agent: 'atlas', payload: { task: 'analyze-structure', context } },
    { name: 'generate', agent: 'phoenix', payload: { task: 'generate-content', context } },
    { name: 'style', agent: 'aura', payload: { task: 'apply-brand-styling', context } },
  ];

  const results: Record<string, any> = {};

  for (const step of steps) {
    const result = await invokeAgent(supabase, step.agent, step.payload);
    results[step.name] = result;
    
    if (!result.success) {
      return {
        success: false,
        stage: step.name,
        error: result.error,
        completedSteps: results,
      };
    }
  }

  return {
    success: true,
    results,
  };
}

async function runReviewPipeline(
  supabase: any,
  code: OrchestratorRequest['code']
): Promise<any> {
  // Full review by Jade evaluator
  const jadeResult = await invokeAgent(supabase, 'jade', {
    task: 'comprehensive-review',
    code,
  });

  // Get revenue optimization suggestions from Sterling
  const sterlingResult = await invokeAgent(supabase, 'sterling', {
    task: 'conversion-analysis',
    code,
  });

  return {
    success: jadeResult.success,
    qualityScore: jadeResult.score,
    jadeReview: jadeResult.data,
    revenueInsights: sterlingResult.data,
    recommendations: [
      ...(jadeResult.data?.recommendations || []),
      ...(sterlingResult.data?.recommendations || []),
    ],
  };
}

Deno.serve(async (req: Request) => {
  if (req.method === 'OPTIONS') {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const { action, code, options, context }: OrchestratorRequest = await req.json();
    const supabase = getSupabase();

    console.log(`[gabriel-orchestrator] Running action: ${action}`);

    let result: any;

    switch (action) {
      case 'analyze':
        // Quick quality check
        result = await runQualityPipeline(supabase, code, {
          ...options,
          checks: options?.checks || ['seo', 'accessibility'],
        });
        break;

      case 'build':
        // Full build pipeline
        result = await runBuildPipeline(supabase, context || {});
        break;

      case 'review':
        // Comprehensive review
        result = await runReviewPipeline(supabase, code);
        break;

      case 'deploy':
        // Pre-deployment checks
        const preDeployCheck = await runQualityPipeline(supabase, code, {
          minScore: 85,
          checks: ['seo', 'accessibility', 'performance'],
        });

        if (!preDeployCheck.passed) {
          result = {
            success: false,
            message: 'Pre-deployment checks failed',
            checks: preDeployCheck,
            canDeploy: false,
          };
        } else {
          // Trigger deployment
          const { data: deployData, error: deployError } = await supabase.functions.invoke('site-deploy', {
            body: { target: 'production' },
          });

          result = {
            success: !deployError,
            checks: preDeployCheck,
            deployment: deployData,
            canDeploy: true,
          };
        }
        break;

      case 'full-pipeline':
        // Run everything: build, review, quality check
        const buildResult = await runBuildPipeline(supabase, context || {});
        
        if (!buildResult.success) {
          result = { ...buildResult, stage: 'build' };
          break;
        }

        const qualityResult = await runQualityPipeline(supabase, code, options);
        const reviewResult = await runReviewPipeline(supabase, code);

        result = {
          success: qualityResult.passed,
          build: buildResult,
          quality: qualityResult,
          review: reviewResult,
          readyForDeploy: qualityResult.passed && (reviewResult.qualityScore || 0) >= 80,
        };
        break;

      default:
        return new Response(
          JSON.stringify({ error: `Unknown action: ${action}` }),
          { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
        );
    }

    return new Response(
      JSON.stringify({ success: true, action, ...result }),
      { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );
  } catch (error) {
    console.error('[gabriel-orchestrator] Error:', error);
    return new Response(
      JSON.stringify({ 
        success: false, 
        error: error instanceof Error ? error.message : 'Orchestrator failed' 
      }),
      { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );
  }
});
