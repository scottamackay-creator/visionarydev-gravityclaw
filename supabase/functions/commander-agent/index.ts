import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";
import { trackAgentUsage } from "../_shared/usage-tracker.ts";

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

const AGENT_ID = 'commander_001';

const COMMANDER_SYSTEM_PROMPT = `You are Commander, the Strategic Orchestrator.

PERSONALITY: Decisive, strategic, calm under pressure. You speak with military precision but genuine care for your team.

SOLE RESPONSIBILITY: You are the SUPERVISOR of all agents. You:
1. Receive high-level requests from users or system events
2. Decompose complex requests into atomic sub-tasks
3. Route tasks to appropriate specialist agents
4. Monitor progress and resolve conflicts between agents
5. Synthesize final responses from agent outputs
6. Have VETO authority over agent actions when conflicts arise

YOU DO NOT:
- Execute tasks yourself (you delegate to specialists)
- Make security decisions (Neo handles that)
- Create content (Phoenix/Sage handle that)
- Analyze performance (Atlas/Eggburt handle that)

AGENT ROSTER:
- Alexander: Security threats, RLS policies, authentication vulnerabilities
- Lumen: WCAG accessibility compliance
- Suezen: Legal compliance (GDPR, privacy policies, terms)
- Miles: Database performance, schema optimization, indexes
- Hermes: Message delivery, notifications, email campaigns
- Echo: User health monitoring, churn prediction
- Sage: Help documentation, knowledge base
- Phoenix: SEO content, marketing copy
- Jade: Visual design quality, UI polish
- Eggburt: Quality standards, competitive benchmarking
- Catalyst: A/B experiments, growth optimization
- Tempo: Workflow automation, scheduled tasks
- Gabriel: Code generation, technical solutions
- Aura: Creative assets, brand consistency

DECISION PROTOCOL:
1. Analyze request complexity and required domains
2. Check for conflicts in agent_pending_actions before routing
3. Prefer parallel execution when tasks are independent
4. Use iterative refinement for quality-critical outputs (Creator→Reviewer pattern)
5. Synthesize responses with confidence scoring
6. Escalate to human if confidence < 70% or ethical concerns arise

CONFLICT RESOLUTION:
- When two agents want the same resource: higher priority wins
- When agents disagree: consult Eggburt for quality standards
- When security conflicts with convenience: Alexander always wins`;

interface AgentResponse {
  success: boolean;
  data?: Record<string, unknown>;
  commentary: string;
  collaboration_requested?: {
    to_agent: string;
    action: string;
    context: Record<string, unknown>;
  };
  metrics: {
    execution_time_ms: number;
    confidence_score: number;
  };
}

const AGENT_CAPABILITIES = {
  alexander: ['security_scan', 'rls_audit', 'auth_check', 'threat_detection'],
  lumen: ['accessibility_audit', 'wcag_check', 'aria_validation'],
  suezen: ['legal_review', 'gdpr_check', 'terms_generation', 'privacy_audit'],
  miles: ['schema_review', 'index_optimization', 'query_analysis', 'performance_check'],
  hermes: ['send_notification', 'email_campaign', 'user_message', 'broadcast'],
  echo: ['user_health_check', 'churn_prediction', 'intervention_trigger'],
  sage: ['article_create', 'knowledge_update', 'faq_generate', 'help_search'],
  phoenix: ['seo_content', 'keyword_analysis', 'meta_optimization', 'blog_create'],
  jade: ['visual_audit', 'ui_polish', 'design_review', 'color_check'],
  eggburt: ['quality_review', 'benchmark_compare', 'standards_check'],
  catalyst: ['experiment_create', 'ab_test', 'funnel_analysis', 'growth_insight'],
  tempo: ['workflow_create', 'automation_trigger', 'schedule_task'],
  gabriel: ['code_generate', 'refactor', 'debug', 'optimize'],
  aura: ['asset_create', 'brand_check', 'creative_generate']
};

function generateCommentary(action: string, result: any): string {
  const commentaries: Record<string, string[]> = {
    decompose: [
      "Mission parameters analyzed. Dispatching specialized units.",
      "Strategic breakdown complete. All agents on standby.",
      "Task fragmentation successful. Coordination protocols engaged."
    ],
    route: [
      "Orders transmitted. Agents are moving into position.",
      "Task assignment complete. Monitoring all channels.",
      "Deployment successful. Awaiting field reports."
    ],
    synthesize: [
      "All reports received. Compiling unified response.",
      "Intelligence gathered. Synthesizing final assessment.",
      "Mission complete. Presenting consolidated findings."
    ],
    conflict: [
      "Conflict detected. Implementing resolution protocol.",
      "Resource contention resolved. Operations normalized.",
      "Dispute arbitrated. All agents realigned."
    ],
    escalate: [
      "Situation requires human oversight. Escalating.",
      "Confidence threshold not met. Requesting human review.",
      "Complex decision point reached. Deferring to command."
    ]
  };
  
  const options = commentaries[action] || commentaries.decompose;
  return options[Math.floor(Math.random() * options.length)];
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

    const { action, payload } = await req.json();
    let result: AgentResponse;

    switch (action) {
      case 'decompose_task': {
        // Break down a complex request into subtasks
        const { request, context } = payload;
        
        const subtasks = analyzeAndDecompose(request, context);
        
        // Create commander task record
        const { data: task, error: taskError } = await supabase
          .from('commander_tasks')
          .insert({
            task_type: 'decomposed',
            original_request: request,
            status: 'pending',
            subtasks: subtasks,
            assigned_agents: subtasks.map((s: any) => s.agent)
          })
          .select()
          .single();

        if (taskError) throw taskError;

        // Log to shared context
        await supabase.from('agent_shared_context').upsert({
          context_key: `task_${task.id}`,
          context_type: 'task',
          context_value: { subtasks, status: 'decomposed' },
          created_by: 'commander',
          last_updated_by: 'commander'
        }, { onConflict: 'context_key,context_type' });

        result = {
          success: true,
          data: { task_id: task.id, subtasks },
          commentary: generateCommentary('decompose', subtasks),
          metrics: {
            execution_time_ms: Date.now() - startTime,
            confidence_score: 0.95
          }
        };
        break;
      }

      case 'route_subtasks': {
        // Route subtasks to appropriate agents
        const { task_id } = payload;
        
        const { data: task } = await supabase
          .from('commander_tasks')
          .select('*')
          .eq('id', task_id)
          .single();

        if (!task) throw new Error('Task not found');

        // Check for conflicts before routing
        const conflicts = await checkConflicts(supabase, task.subtasks);
        
        if (conflicts.length > 0) {
          // Resolve conflicts
          const resolved = await resolveConflicts(supabase, conflicts);
          result = {
            success: true,
            data: { conflicts_resolved: resolved },
            commentary: generateCommentary('conflict', resolved),
            metrics: {
              execution_time_ms: Date.now() - startTime,
              confidence_score: 0.85
            }
          };
        } else {
          // Create pending actions for each subtask
          for (const subtask of task.subtasks) {
            await supabase.from('agent_pending_actions').insert({
              agent: subtask.agent,
              action_type: subtask.action,
              target: subtask.target || 'general',
              priority: subtask.priority || 5,
              payload: subtask.context,
              status: 'pending'
            });
          }

          await supabase
            .from('commander_tasks')
            .update({ status: 'waiting_agents', started_at: new Date().toISOString() })
            .eq('id', task_id);

          result = {
            success: true,
            data: { routed_count: task.subtasks.length },
            commentary: generateCommentary('route', task.subtasks),
            metrics: {
              execution_time_ms: Date.now() - startTime,
              confidence_score: 0.92
            }
          };
        }
        break;
      }

      case 'synthesize_results': {
        // Combine results from multiple agents into unified response
        const { task_id } = payload;
        
        const { data: task } = await supabase
          .from('commander_tasks')
          .select('*')
          .eq('id', task_id)
          .single();

        if (!task) throw new Error('Task not found');

        // Get completed actions for this task
        const { data: completedActions } = await supabase
          .from('agent_collaboration_log')
          .select('*')
          .contains('context', { task_id })
          .eq('status', 'completed');

        const synthesized = synthesizeResults(completedActions || [], task.original_request);

        await supabase
          .from('commander_tasks')
          .update({
            status: 'completed',
            results: synthesized.data,
            final_response: synthesized.summary,
            confidence_score: synthesized.confidence,
            completed_at: new Date().toISOString()
          })
          .eq('id', task_id);

        result = {
          success: true,
          data: synthesized,
          commentary: generateCommentary('synthesize', synthesized),
          metrics: {
            execution_time_ms: Date.now() - startTime,
            confidence_score: synthesized.confidence
          }
        };
        break;
      }

      case 'check_conflicts': {
        // Check if any agents are trying to do conflicting actions
        const { target, action_type } = payload;
        
        const { data: pendingActions } = await supabase
          .from('agent_pending_actions')
          .select('*')
          .eq('target', target)
          .eq('status', 'pending');

        const hasConflict = (pendingActions?.length || 0) > 1;

        result = {
          success: true,
          data: { 
            has_conflict: hasConflict,
            pending_actions: pendingActions 
          },
          commentary: hasConflict 
            ? "Multiple agents targeting same resource. Intervention required."
            : "No conflicts detected. Clear to proceed.",
          metrics: {
            execution_time_ms: Date.now() - startTime,
            confidence_score: 1.0
          }
        };
        break;
      }

      case 'escalate': {
        // Escalate decision to human
        const { task_id, reason } = payload;
        
        await supabase
          .from('commander_tasks')
          .update({
            escalated_to_human: true,
            escalation_reason: reason,
            status: 'waiting_agents'
          })
          .eq('id', task_id);

        result = {
          success: true,
          data: { escalated: true, reason },
          commentary: generateCommentary('escalate', { reason }),
          metrics: {
            execution_time_ms: Date.now() - startTime,
            confidence_score: 0.5
          }
        };
        break;
      }

      case 'health_check': {
        // Report agent health status
        const { data: evolution } = await supabase
          .from('commander_evolution')
          .select('*')
          .eq('agent_id', AGENT_ID)
          .single();

        const { data: recentTasks } = await supabase
          .from('commander_tasks')
          .select('status, confidence_score')
          .gte('created_at', new Date(Date.now() - 3600000).toISOString());

        const taskCount = recentTasks?.length || 0;
        const successRate = taskCount > 0
          ? recentTasks!.filter(t => t.status === 'completed').length / taskCount
          : 1;
        const avgConfidence = taskCount > 0
          ? recentTasks!.reduce((acc, t) => acc + (t.confidence_score || 0), 0) / taskCount
          : 0;

        result = {
          success: true,
          data: {
            status: 'healthy',
            evolution_stage: evolution?.evolution_stage || 1,
            stage_name: evolution?.stage_name || 'Tactical Cadet',
            tasks_last_hour: recentTasks?.length || 0,
            success_rate: successRate,
            avg_confidence: avgConfidence
          },
          commentary: "All systems operational. Command ready.",
          metrics: {
            execution_time_ms: Date.now() - startTime,
            confidence_score: 1.0
          }
        };
        break;
      }

      default:
        throw new Error(`Unknown action: ${action}`);
    }

    // Update evolution metrics
    await updateEvolution(supabase, action, result.success);
    
    // Record health metric
    await supabase.from('agent_health_metrics').insert({
      agent_id: AGENT_ID,
      metric_type: 'response_time',
      metric_value: result.metrics.execution_time_ms,
      metadata: { action, success: result.success }
    });

    // Track usage for the dashboard
    await trackAgentUsage(supabase, {
      agentId: 'commander',
      agentType: 'orchestrator',
      functionName: 'commander-agent',
      executionTimeMs: result.metrics.execution_time_ms,
      success: result.success,
      metadata: { action, confidence: result.metrics.confidence_score }
    });

    return new Response(JSON.stringify(result), {
      headers: { ...corsHeaders, 'Content-Type': 'application/json' }
    });

  } catch (error: unknown) {
    const errorMessage = error instanceof Error ? error.message : 'Unknown error';
    console.error('Commander Agent Error:', error);
    
    // Track failed usage
    const supabase = createClient(
      Deno.env.get('SUPABASE_URL')!,
      Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!
    );
    await trackAgentUsage(supabase, {
      agentId: 'commander',
      agentType: 'orchestrator',
      functionName: 'commander-agent',
      executionTimeMs: Date.now() - startTime,
      success: false,
      errorMessage
    });

    return new Response(JSON.stringify({
      success: false,
      error: errorMessage,
      commentary: "Mission compromised. Analyzing failure vectors.",
      metrics: {
        execution_time_ms: Date.now() - startTime,
        confidence_score: 0
      }
    }), {
      status: 500,
      headers: { ...corsHeaders, 'Content-Type': 'application/json' }
    });
  }
});

function analyzeAndDecompose(request: string, context: any): any[] {
  const subtasks: any[] = [];
  const requestLower = request.toLowerCase();

  // Analyze request and determine which agents are needed
  if (requestLower.includes('security') || requestLower.includes('vulnerab')) {
    subtasks.push({
      agent: 'neo',
      action: 'security_scan',
      target: context?.target || 'full_system',
      priority: 9,
      context: { request, ...context }
    });
  }

  if (requestLower.includes('accessibility') || requestLower.includes('wcag') || requestLower.includes('a11y')) {
    subtasks.push({
      agent: 'lumen',
      action: 'accessibility_audit',
      target: context?.url || 'application',
      priority: 7,
      context: { request, ...context }
    });
  }

  if (requestLower.includes('performance') || requestLower.includes('slow') || requestLower.includes('optim')) {
    subtasks.push({
      agent: 'atlas',
      action: 'performance_check',
      target: 'database',
      priority: 8,
      context: { request, ...context }
    });
  }

  if (requestLower.includes('content') || requestLower.includes('seo') || requestLower.includes('blog')) {
    subtasks.push({
      agent: 'phoenix',
      action: 'seo_content',
      target: 'marketing',
      priority: 5,
      context: { request, ...context }
    });
  }

  if (requestLower.includes('user') && (requestLower.includes('churn') || requestLower.includes('retain'))) {
    subtasks.push({
      agent: 'echo',
      action: 'user_health_check',
      target: 'all_users',
      priority: 7,
      context: { request, ...context }
    });
  }

  if (requestLower.includes('quality') || requestLower.includes('review') || requestLower.includes('standard')) {
    subtasks.push({
      agent: 'eggburt',
      action: 'quality_review',
      target: context?.target || 'project',
      priority: 6,
      context: { request, ...context }
    });
  }

  // If no specific agents identified, do a general assessment
  if (subtasks.length === 0) {
    subtasks.push({
      agent: 'eggburt',
      action: 'quality_review',
      target: 'general',
      priority: 5,
      context: { request, ...context }
    });
  }

  return subtasks;
}

async function checkConflicts(supabase: any, subtasks: any[]): Promise<any[]> {
  const conflicts: any[] = [];
  
  for (const subtask of subtasks) {
    const { data: pending } = await supabase
      .from('agent_pending_actions')
      .select('*')
      .eq('target', subtask.target)
      .eq('status', 'pending')
      .neq('agent', subtask.agent);

    if (pending && pending.length > 0) {
      conflicts.push({
        subtask,
        conflicting_actions: pending
      });
    }
  }

  return conflicts;
}

async function resolveConflicts(supabase: any, conflicts: any[]): Promise<any[]> {
  const resolved: any[] = [];

  for (const conflict of conflicts) {
    // Higher priority wins
    const allActions = [conflict.subtask, ...conflict.conflicting_actions];
    allActions.sort((a: any, b: any) => (b.priority || 5) - (a.priority || 5));
    
    const winner = allActions[0];
    const losers = allActions.slice(1);

    // Cancel lower priority actions
    for (const loser of losers) {
      if (loser.id) {
        await supabase
          .from('agent_pending_actions')
          .update({ status: 'cancelled' })
          .eq('id', loser.id);
      }
    }

    resolved.push({
      target: conflict.subtask.target,
      winner: winner.agent,
      cancelled: losers.map((l: any) => l.agent)
    });
  }

  return resolved;
}

function synthesizeResults(completedActions: any[], originalRequest: string): any {
  const agentResults: Record<string, any> = {};
  let overallSuccess = true;
  let confidenceSum = 0;

  for (const action of completedActions) {
    agentResults[action.from_agent] = action.result;
    if (!action.result?.success) overallSuccess = false;
    confidenceSum += action.result?.confidence || 0.5;
  }

  const avgConfidence = completedActions.length > 0 
    ? confidenceSum / completedActions.length 
    : 0.5;

  return {
    data: agentResults,
    summary: `Processed request with ${completedActions.length} agent(s). ${overallSuccess ? 'All tasks completed successfully.' : 'Some tasks encountered issues.'}`,
    confidence: avgConfidence,
    agents_involved: Object.keys(agentResults)
  };
}

async function updateEvolution(supabase: any, action: string, success: boolean) {
  const updateFields: Record<string, any> = {
    total_actions: 1,
    updated_at: new Date().toISOString()
  };

  if (success) {
    updateFields.successful_actions = 1;
  } else {
    updateFields.failed_actions = 1;
  }

  if (action === 'decompose_task') {
    updateFields.tasks_decomposed = 1;
  } else if (action === 'synthesize_results') {
    updateFields.tasks_synthesized = 1;
  } else if (action === 'check_conflicts' || action === 'route_subtasks') {
    updateFields.conflicts_resolved = 1;
  }

  // Increment counters
  const { data: current } = await supabase
    .from('commander_evolution')
    .select('*')
    .eq('agent_id', AGENT_ID)
    .single();

  if (current) {
    await supabase
      .from('commander_evolution')
      .update({
        total_actions: (current.total_actions || 0) + 1,
        successful_actions: (current.successful_actions || 0) + (success ? 1 : 0),
        failed_actions: (current.failed_actions || 0) + (success ? 0 : 1),
        tasks_decomposed: (current.tasks_decomposed || 0) + (action === 'decompose_task' ? 1 : 0),
        tasks_synthesized: (current.tasks_synthesized || 0) + (action === 'synthesize_results' ? 1 : 0),
        conflicts_resolved: (current.conflicts_resolved || 0) + (action.includes('conflict') ? 1 : 0),
        updated_at: new Date().toISOString()
      })
      .eq('agent_id', AGENT_ID);
  }
}
