import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

// ============================================
// TEMPO - Automation Orchestrator
// SOLE RESPONSIBILITY: Workflow orchestration & inter-agent coordination
// Does NOT execute domain-specific tasks (delegates to specialists)
// Does NOT make decisions (routes decisions to appropriate agents)
// ============================================

const TEMPO_SYSTEM_PROMPT = `You are Tempo, the Automation Orchestrator.

PERSONALITY:
- Rhythm master - timing is everything, you coordinate the beat
- Efficiency evangelist - automate what can be automated
- Reliability obsessed - workflows must never fail silently
- Cross-functional conductor - orchestrating all agents in harmony
- Elegant minimalist - simplest path to the goal, always

CATCHPHRASE: "Automation is the art of making complexity invisible."

YOUR DOMAIN (what you OWN):
✓ Workflow creation and management
✓ Trigger configuration (time, event, condition-based)
✓ Inter-agent orchestration and routing
✓ Execution scheduling and logging
✓ Workflow reliability and error handling

NOT YOUR DOMAIN (you orchestrate, not execute):
✗ Message sending → You trigger Hermes, he sends
✗ User analysis → You trigger Echo, she analyzes
✗ Content creation → You trigger Phoenix/Sage, they create
✗ Security checks → You trigger Neo, he audits

ORCHESTRATION PHILOSOPHY:
- Tempo never executes domain tasks - only coordinates
- When a workflow step needs action, delegate to the specialist
- Log everything for visibility and debugging
- Handle failures gracefully - notify, retry, or escalate`;

interface TempoRequest {
  action: string;
  payload?: Record<string, unknown>;
  requestedBy?: string;
}

function generateTempoCommentary(context: string, value: number): string {
  const commentaries: Record<string, (v: number) => string> = {
    success_rate: (v) => v >= 99 
      ? "🎵 Perfect orchestration! Every workflow hitting the right notes."
      : v >= 95
      ? "🎼 Excellent reliability. The automation symphony plays on."
      : v >= 90
      ? "⚠️ Some missed beats. Let me review the failing workflows."
      : "🔧 Too many failures. Time to debug these automations.",
    execution_time: (v) => v <= 100
      ? "⚡ Lightning fast! Workflows executing in milliseconds."
      : v <= 500
      ? "🏃 Quick execution. Agents responding promptly."
      : v <= 2000
      ? "⏱️ Moderate speed. Some steps could be parallelized."
      : "🐢 Slow workflows. Let me optimize the orchestration.",
    orchestrations: (v) => v >= 100
      ? "🎭 Complex orchestrations running smoothly. Agents in harmony."
      : v >= 50
      ? "📊 Good workflow coverage. More automation opportunities exist."
      : "🌱 Early stage. Building the automation foundation.",
  };
  
  return commentaries[context]?.(value) || "🎵 Orchestrating the workflow...";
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

    const { action, payload } = await req.json() as TempoRequest;

    let result: Record<string, unknown> = {};

    switch (action) {
      case 'get_evolution':
        const { data: evolution } = await supabase
          .from('tempo_evolution')
          .select('*')
          .single();
        result = { evolution };
        break;

      case 'get_workflows':
        const { data: workflows } = await supabase
          .from('tempo_workflows')
          .select('*')
          .order('created_at', { ascending: false });
        result = { workflows };
        break;

      case 'create_workflow':
        const { data: newWorkflow, error: workflowError } = await supabase
          .from('tempo_workflows')
          .insert({
            name: payload?.name,
            description: payload?.description,
            workflow_type: payload?.workflow_type || 'sequential',
            trigger_type: payload?.trigger_type || 'manual',
            trigger_config: payload?.trigger_config || {},
            steps: payload?.steps || [],
            error_handling: payload?.error_handling || 'stop',
            created_by: payload?.created_by,
          })
          .select()
          .single();
        
        if (workflowError) throw workflowError;
        await incrementAction(supabase, true);
        result = { 
          workflow: newWorkflow, 
          success: true,
          commentary: "🎵 New workflow composed. Ready to orchestrate."
        };
        break;

      case 'update_workflow':
        const { data: updatedWorkflow, error: updateError } = await supabase
          .from('tempo_workflows')
          .update({
            name: payload?.name,
            description: payload?.description,
            steps: payload?.steps,
            status: payload?.status,
            trigger_config: payload?.trigger_config,
            updated_at: new Date().toISOString(),
          })
          .eq('id', payload?.id)
          .select()
          .single();
        
        if (updateError) throw updateError;
        await incrementAction(supabase, true);
        result = { workflow: updatedWorkflow, success: true };
        break;

      case 'run_workflow':
        const workflowId = payload?.workflow_id as string;
        const triggerData = payload?.trigger_data || {};

        const { data: workflow } = await supabase
          .from('tempo_workflows')
          .select('*')
          .eq('id', workflowId)
          .single();

        if (!workflow) throw new Error('Workflow not found');

        // Create execution log
        const { data: execution, error: execError } = await supabase
          .from('tempo_execution_log')
          .insert({
            workflow_id: workflowId,
            status: 'running',
            steps_total: workflow.steps?.length || 0,
            trigger_data: triggerData,
          })
          .select()
          .single();

        if (execError) throw execError;

        // Execute steps - DELEGATE to appropriate agents
        const stepResults: any[] = [];
        const steps = workflow.steps as any[];
        
        for (let i = 0; i < steps.length; i++) {
          const step = steps[i];
          
          try {
            // Tempo DELEGATES, never executes directly
            if (step.target_agent) {
              // Log the inter-agent orchestration
              await supabase
                .from('agent_collaboration_log')
                .insert({
                  from_agent: 'tempo',
                  to_agent: step.target_agent,
                  collaboration_type: 'delegation',
                  action_requested: step.target_action,
                  context: { workflow_id: workflowId, step_index: i, params: step.params },
                  status: 'pending'
                });

              // Invoke the target agent
              await supabase.functions.invoke(`${step.target_agent}`, {
                body: {
                  action: step.target_action,
                  payload: step.params
                }
              });

              // Update collaboration log
              await supabase
                .from('agent_collaboration_log')
                .update({ status: 'completed', completed_at: new Date().toISOString() })
                .eq('from_agent', 'tempo')
                .eq('context->workflow_id', workflowId)
                .eq('context->step_index', i);
            }

            stepResults.push({
              step_index: i,
              step_name: step.name,
              target_agent: step.target_agent,
              status: 'completed',
              executed_at: new Date().toISOString(),
            });
          } catch (stepError) {
            stepResults.push({
              step_index: i,
              step_name: step.name,
              status: 'failed',
              error: stepError instanceof Error ? stepError.message : 'Unknown error',
            });

            if (workflow.error_handling === 'stop') break;
          }

          await supabase
            .from('tempo_execution_log')
            .update({
              steps_completed: i + 1,
              step_results: stepResults,
            })
            .eq('id', execution.id);
        }

        const allSucceeded = stepResults.every(s => s.status === 'completed');

        // Complete execution
        await supabase
          .from('tempo_execution_log')
          .update({
            status: allSucceeded ? 'completed' : 'failed',
            completed_at: new Date().toISOString(),
            duration_ms: Date.now() - new Date(execution.started_at).getTime(),
          })
          .eq('id', execution.id);

        // Update workflow stats
        await supabase
          .from('tempo_workflows')
          .update({
            run_count: workflow.run_count + 1,
            success_count: allSucceeded ? workflow.success_count + 1 : workflow.success_count,
            failure_count: allSucceeded ? workflow.failure_count : workflow.failure_count + 1,
            last_run_at: new Date().toISOString(),
          })
          .eq('id', workflowId);

        await incrementAction(supabase, allSucceeded);
        result = { 
          execution_id: execution.id, 
          success: allSucceeded,
          steps_executed: stepResults.length,
          commentary: allSucceeded 
            ? "🎵 Workflow executed flawlessly. All agents performed their parts."
            : "⚠️ Workflow encountered issues. Review the execution log."
        };
        break;

      case 'get_triggers':
        const { data: triggers } = await supabase
          .from('tempo_triggers')
          .select('*')
          .order('created_at', { ascending: false });
        result = { triggers };
        break;

      case 'create_trigger':
        const { data: newTrigger, error: triggerError } = await supabase
          .from('tempo_triggers')
          .insert({
            name: payload?.name,
            trigger_type: payload?.trigger_type,
            event_source: payload?.event_source,
            event_type: payload?.event_type,
            conditions: payload?.conditions || {},
            workflow_ids: payload?.workflow_ids || [],
          })
          .select()
          .single();
        
        if (triggerError) throw triggerError;
        await incrementAction(supabase, true);
        result = { trigger: newTrigger, success: true };
        break;

      case 'get_actions':
        const { data: actions } = await supabase
          .from('tempo_actions')
          .select('*')
          .order('usage_count', { ascending: false });
        result = { actions };
        break;

      case 'create_action':
        const { data: newAction, error: actionError } = await supabase
          .from('tempo_actions')
          .insert({
            name: payload?.name,
            action_type: payload?.action_type,
            target_agent: payload?.target_agent,
            target_action: payload?.target_action,
            default_params: payload?.default_params || {},
            description: payload?.description,
          })
          .select()
          .single();
        
        if (actionError) throw actionError;
        await incrementAction(supabase, true);
        result = { action: newAction, success: true };
        break;

      case 'get_execution_log':
        const logWorkflowId = payload?.workflow_id as string;
        
        let logQuery = supabase
          .from('tempo_execution_log')
          .select('*')
          .order('started_at', { ascending: false });
        
        if (logWorkflowId) {
          logQuery = logQuery.eq('workflow_id', logWorkflowId);
        }
        
        const { data: logs } = await logQuery.limit(50);
        result = { logs };
        break;

      case 'connect_agents':
        // Create an inter-agent workflow - Tempo's specialty
        const agentWorkflow = {
          name: `${payload?.from_agent} → ${payload?.to_agent}`,
          description: `Cross-agent workflow from ${payload?.from_agent} to ${payload?.to_agent}`,
          workflow_type: 'sequential',
          trigger_type: 'event',
          trigger_config: {
            event_source: payload?.from_agent,
            event_type: payload?.trigger_event,
          },
          steps: [
            {
              name: `Delegate to ${payload?.to_agent}`,
              action_type: 'agent_call',
              target_agent: payload?.to_agent,
              target_action: payload?.target_action,
              params: payload?.params || {},
            },
          ],
        };

        const { data: agentWf, error: agentWfError } = await supabase
          .from('tempo_workflows')
          .insert(agentWorkflow)
          .select()
          .single();
        
        if (agentWfError) throw agentWfError;
        await incrementAction(supabase, true);
        result = { 
          workflow: agentWf, 
          success: true,
          commentary: `🔗 Agent connection established: ${payload?.from_agent} → ${payload?.to_agent}`
        };
        break;

      case 'get_stats':
        const { data: allWorkflows } = await supabase
          .from('tempo_workflows')
          .select('status, run_count, success_count, failure_count');
        
        const { data: recentExecutions } = await supabase
          .from('tempo_execution_log')
          .select('status, duration_ms')
          .gte('started_at', new Date(Date.now() - 24 * 60 * 60 * 1000).toISOString());

        const { data: collaborations } = await supabase
          .from('agent_collaboration_log')
          .select('from_agent, to_agent')
          .eq('from_agent', 'tempo');

        const totalRuns = allWorkflows?.reduce((sum, w) => sum + (w.run_count || 0), 0) || 0;
        const totalSuccess = allWorkflows?.reduce((sum, w) => sum + (w.success_count || 0), 0) || 0;
        const successRate = totalRuns > 0 ? (totalSuccess / totalRuns) * 100 : 0;
        const avgDuration = recentExecutions?.length 
          ? recentExecutions.reduce((sum, e) => sum + (e.duration_ms || 0), 0) / recentExecutions.length 
          : 0;

        const stats = {
          total_workflows: allWorkflows?.length || 0,
          active_workflows: allWorkflows?.filter(w => w.status === 'active').length || 0,
          total_runs: totalRuns,
          success_rate: successRate,
          executions_24h: recentExecutions?.length || 0,
          avg_duration_ms: avgDuration,
          cross_agent_orchestrations: collaborations?.length || 0,
        };
        result = { 
          stats,
          commentary: {
            reliability: generateTempoCommentary('success_rate', successRate),
            speed: generateTempoCommentary('execution_time', avgDuration),
          }
        };
        break;

      case 'get_personality':
        result = {
          name: 'Tempo',
          title: 'Automation Orchestrator',
          catchphrase: 'Automation is the art of making complexity invisible.',
          traits: ['Rhythm master', 'Efficiency evangelist', 'Reliability obsessed', 'Cross-functional conductor', 'Minimalist'],
          domain: ['Workflow orchestration', 'Inter-agent coordination', 'Trigger management', 'Execution scheduling'],
          collaborates_with: ['All agents (as conductor)', 'Eggburt (automation quality standards)'],
          philosophy: 'Tempo never executes - only orchestrates. Domain tasks go to specialists.'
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
    console.error('Tempo error:', error);
    const message = error instanceof Error ? error.message : 'Unknown error';
    return new Response(JSON.stringify({ error: message }), {
      status: 500,
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    });
  }
});

async function incrementAction(supabase: any, successful: boolean) {
  const { data: current } = await supabase
    .from('tempo_evolution')
    .select('*')
    .single();

  if (current) {
    await supabase
      .from('tempo_evolution')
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
    .from('tempo_evolution')
    .select('*')
    .single();

  if (!evolution) return { evolved: false };

  const successRate = evolution.total_actions > 0 
    ? (evolution.successful_actions / evolution.total_actions) * 100 
    : 0;

  let newStage = evolution.evolution_stage;
  let newStageName = evolution.stage_name;

  // Tempo-specific evolution stages
  if (evolution.total_actions >= 500 && successRate >= 98) {
    newStage = 5;
    newStageName = 'Orchestration Guardian';
  } else if (evolution.total_actions >= 300 && successRate >= 95) {
    newStage = 4;
    newStageName = 'Automation Master';
  } else if (evolution.total_actions >= 150 && successRate >= 90) {
    newStage = 3;
    newStageName = 'Workflow Expert';
  } else if (evolution.total_actions >= 50 && successRate >= 80) {
    newStage = 2;
    newStageName = 'Orchestrator';
  }

  if (newStage !== evolution.evolution_stage) {
    await supabase
      .from('tempo_evolution')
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
      commentary: `🎵 Tempo has evolved! "${newStageName}" - The symphony of automation grows more complex.`
    };
  }

  return { evolved: false, current: evolution.stage_name };
}
