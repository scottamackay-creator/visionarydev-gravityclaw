import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

interface TempoRequest {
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
        result = { workflow: newWorkflow, success: true };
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

        // Get the workflow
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

        // Execute steps (simplified - would need actual execution logic)
        const stepResults: any[] = [];
        const steps = workflow.steps as any[];
        
        for (let i = 0; i < steps.length; i++) {
          const step = steps[i];
          
          // Simulate step execution
          stepResults.push({
            step_index: i,
            step_name: step.name,
            status: 'completed',
            executed_at: new Date().toISOString(),
          });

          // Update execution progress
          await supabase
            .from('tempo_execution_log')
            .update({
              steps_completed: i + 1,
              step_results: stepResults,
            })
            .eq('id', execution.id);
        }

        // Complete execution
        await supabase
          .from('tempo_execution_log')
          .update({
            status: 'completed',
            completed_at: new Date().toISOString(),
            duration_ms: Date.now() - new Date(execution.started_at).getTime(),
          })
          .eq('id', execution.id);

        // Update workflow run count
        await supabase
          .from('tempo_workflows')
          .update({
            run_count: workflow.run_count + 1,
            success_count: workflow.success_count + 1,
            last_run_at: new Date().toISOString(),
          })
          .eq('id', workflowId);

        await incrementAction(supabase, true);
        result = { execution_id: execution.id, success: true };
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
        // Create an inter-agent workflow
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
              name: `Call ${payload?.to_agent}`,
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
        result = { workflow: agentWf, success: true };
        break;

      case 'get_stats':
        const { data: allWorkflows } = await supabase
          .from('tempo_workflows')
          .select('status, run_count, success_count, failure_count');
        
        const { data: recentExecutions } = await supabase
          .from('tempo_execution_log')
          .select('status, duration_ms')
          .gte('started_at', new Date(Date.now() - 24 * 60 * 60 * 1000).toISOString());

        const stats = {
          total_workflows: allWorkflows?.length || 0,
          active_workflows: allWorkflows?.filter(w => w.status === 'active').length || 0,
          total_runs: allWorkflows?.reduce((sum, w) => sum + (w.run_count || 0), 0) || 0,
          success_rate: allWorkflows?.reduce((sum, w) => sum + (w.success_count || 0), 0) || 0,
          executions_24h: recentExecutions?.length || 0,
          avg_duration_ms: recentExecutions?.length 
            ? recentExecutions.reduce((sum, e) => sum + (e.duration_ms || 0), 0) / recentExecutions.length 
            : 0,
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

  if (evolution.total_actions >= 500 && successRate >= 98) {
    newStage = 5;
    newStageName = 'Automation Guardian';
  } else if (evolution.total_actions >= 300 && successRate >= 95) {
    newStage = 4;
    newStageName = 'Automation Master';
  } else if (evolution.total_actions >= 150 && successRate >= 90) {
    newStage = 3;
    newStageName = 'Automation Expert';
  } else if (evolution.total_actions >= 50 && successRate >= 80) {
    newStage = 2;
    newStageName = 'Automation Advanced';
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

    return { evolved: true, from: evolution.stage_name, to: newStageName };
  }

  return { evolved: false, current: evolution.stage_name };
}
