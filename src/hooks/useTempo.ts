import { useState, useCallback } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { useToast } from '@/hooks/use-toast';

export const TEMPO_STAGES = {
  1: { label: 'Workflow Novice', icon: '🎵', color: 'bg-gray-500' },
  2: { label: 'Orchestrator', icon: '🎼', color: 'bg-cyan-500' },
  3: { label: 'Workflow Expert', icon: '🎹', color: 'bg-sky-500' },
  4: { label: 'Automation Master', icon: '🎻', color: 'bg-blue-500' },
  5: { label: 'Orchestration Guardian', icon: '🎭', color: 'bg-gradient-to-r from-cyan-500 to-blue-500' }
};

export const TEMPO_PERSONALITY = {
  name: 'Tempo',
  title: 'Automation Orchestrator',
  catchphrase: 'Automation is the art of making complexity invisible.',
  traits: ['Rhythm master', 'Efficiency evangelist', 'Reliability obsessed', 'Cross-functional conductor', 'Minimalist']
};

interface TempoEvolution {
  id: string;
  stage: number;
  stage_name: string;
  total_actions: number;
  successful_actions: number;
  success_rate: number;
  workflows_created?: number;
  automations_run?: number;
  time_saved_hours?: number;
  cross_agent_orchestrations?: number;
}

interface Workflow {
  id: string;
  name: string;
  description: string;
  is_active: boolean;
  trigger_type: string;
  actions: Record<string, unknown>[];
  created_at: string;
}

interface ExecutionLog {
  id: string;
  workflow_id: string;
  status: string;
  started_at: string;
  completed_at: string | null;
  error_message: string | null;
  actions_executed: number;
  duration_ms?: number;
}

export function useTempo() {
  const [loading, setLoading] = useState(false);
  const [evolution, setEvolution] = useState<TempoEvolution | null>(null);
  const [workflows, setWorkflows] = useState<Workflow[]>([]);
  const [executionLogs, setExecutionLogs] = useState<ExecutionLog[]>([]);
  const { toast } = useToast();

  const invokeTempo = useCallback(async (action: string, payload: Record<string, unknown> = {}) => {
    setLoading(true);
    try {
      const { data, error } = await supabase.functions.invoke('tempo-orchestrator', {
        body: { action, ...payload }
      });
      
      if (error) throw error;
      return data;
    } catch (error) {
      console.error('Tempo error:', error);
      toast({
        title: 'Tempo Error',
        description: error instanceof Error ? error.message : 'Unknown error',
        variant: 'destructive'
      });
      throw error;
    } finally {
      setLoading(false);
    }
  }, [toast]);

  const fetchEvolution = useCallback(async () => {
    const { data } = await (supabase as any)
      .from('tempo_evolution')
      .select('*')
      .order('created_at', { ascending: false })
      .limit(1)
      .single();
    
    if (data) setEvolution(data);
  }, []);

  const fetchWorkflows = useCallback(async () => {
    const { data } = await (supabase as any)
      .from('tempo_workflows')
      .select('*')
      .order('created_at', { ascending: false });
    
    if (data) setWorkflows(data);
  }, []);

  const fetchExecutionLogs = useCallback(async () => {
    const { data } = await (supabase as any)
      .from('tempo_execution_log')
      .select('*')
      .order('started_at', { ascending: false })
      .limit(50);
    
    if (data) setExecutionLogs(data);
  }, []);

  const createWorkflow = useCallback(async (workflow: Partial<Workflow>) => {
    return invokeTempo('create_workflow', { workflow });
  }, [invokeTempo]);

  const runWorkflow = useCallback(async (workflowId: string, triggerData?: Record<string, unknown>) => {
    return invokeTempo('run_workflow', { workflow_id: workflowId, trigger_data: triggerData });
  }, [invokeTempo]);

  const scheduleTask = useCallback(async (taskConfig: Record<string, unknown>) => {
    return invokeTempo('schedule_task', { task_config: taskConfig });
  }, [invokeTempo]);

  const connectAgents = useCallback(async (sourceAgent: string, targetAgent: string, actionMapping: Record<string, unknown>) => {
    return invokeTempo('connect_agents', { source_agent: sourceAgent, target_agent: targetAgent, action_mapping: actionMapping });
  }, [invokeTempo]);

  return {
    loading,
    evolution,
    workflows,
    executionLogs,
    fetchEvolution,
    fetchWorkflows,
    fetchExecutionLogs,
    createWorkflow,
    runWorkflow,
    scheduleTask,
    connectAgents,
    invokeTempo
  };
}
