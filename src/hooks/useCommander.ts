import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { toast } from 'sonner';

export const AGENT_STAGES: Record<number, { label: string; icon: string; color: string }> = {
  1: { label: 'Tactical Cadet', icon: '🎖️', color: 'text-gray-500' },
  2: { label: 'Field Lieutenant', icon: '⭐', color: 'text-blue-500' },
  3: { label: 'Strategic Captain', icon: '🏅', color: 'text-purple-500' },
  4: { label: 'Master General', icon: '🎯', color: 'text-orange-500' },
  5: { label: 'Supreme Commander', icon: '👑', color: 'text-yellow-500' }
};

export const AGENT_PERSONALITY = {
  name: 'Commander',
  title: 'Strategic Orchestrator',
  catchphrase: "All units, fall in!",
  traits: ['Decisive', 'Strategic', 'Calm', 'Authoritative'],
  color: 'from-slate-600 to-slate-800'
};

interface CommanderEvolution {
  id: string;
  agent_id: string;
  evolution_stage: number;
  stage_name: string;
  total_actions: number;
  successful_actions: number;
  failed_actions: number;
  tasks_decomposed: number;
  tasks_synthesized: number;
  conflicts_resolved: number;
  avg_task_completion_time_ms: number;
  agent_utilization_balance: number;
  escalation_rate: number;
  current_focus: string | null;
  evolution_goals: any[];
  last_evolution_at: string | null;
  created_at: string;
  updated_at: string;
}

interface CommanderTask {
  id: string;
  task_type: string;
  original_request: string | null;
  status: string;
  priority: number;
  subtasks: any[];
  assigned_agents: string[];
  results: Record<string, any>;
  final_response: string | null;
  confidence_score: number | null;
  escalated_to_human: boolean;
  escalation_reason: string | null;
  started_at: string | null;
  completed_at: string | null;
  created_at: string;
  updated_at: string;
}

export function useCommander() {
  const queryClient = useQueryClient();

  const evolutionQuery = useQuery({
    queryKey: ['commander-evolution'],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('commander_evolution')
        .select('*')
        .eq('agent_id', 'commander_001')
        .single();
      
      if (error && error.code !== 'PGRST116') throw error;
      return data as CommanderEvolution | null;
    }
  });

  const tasksQuery = useQuery({
    queryKey: ['commander-tasks'],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('commander_tasks')
        .select('*')
        .order('created_at', { ascending: false })
        .limit(50);
      
      if (error) throw error;
      return data as CommanderTask[];
    }
  });

  const pendingActionsQuery = useQuery({
    queryKey: ['agent-pending-actions'],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('agent_pending_actions')
        .select('*')
        .in('status', ['pending', 'executing'])
        .order('created_at', { ascending: false });
      
      if (error) throw error;
      return data;
    }
  });

  const healthMetricsQuery = useQuery({
    queryKey: ['agent-health-metrics'],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('agent_health_metrics')
        .select('*')
        .order('measured_at', { ascending: false })
        .limit(100);
      
      if (error) throw error;
      return data;
    }
  });

  const collaborationQuery = useQuery({
    queryKey: ['commander-collaborations'],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('agent_collaboration_log')
        .select('*')
        .or('from_agent.eq.commander,to_agent.eq.commander')
        .order('created_at', { ascending: false })
        .limit(50);
      
      if (error) throw error;
      return data;
    }
  });

  const peerFeedbackQuery = useQuery({
    queryKey: ['agent-peer-feedback'],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('agent_peer_feedback')
        .select('*')
        .order('created_at', { ascending: false })
        .limit(100);
      
      if (error) throw error;
      return data;
    }
  });

  const decomposeTaskMutation = useMutation({
    mutationFn: async ({ request, context }: { request: string; context?: any }) => {
      const { data, error } = await supabase.functions.invoke('commander-agent', {
        body: { action: 'decompose_task', payload: { request, context } }
      });
      if (error) throw error;
      return data;
    },
    onSuccess: (data) => {
      toast.success(data.commentary || 'Task decomposed successfully');
      queryClient.invalidateQueries({ queryKey: ['commander-tasks'] });
    },
    onError: (error: any) => {
      toast.error(`Failed to decompose task: ${error.message}`);
    }
  });

  const routeSubtasksMutation = useMutation({
    mutationFn: async (taskId: string) => {
      const { data, error } = await supabase.functions.invoke('commander-agent', {
        body: { action: 'route_subtasks', payload: { task_id: taskId } }
      });
      if (error) throw error;
      return data;
    },
    onSuccess: (data) => {
      toast.success(data.commentary || 'Subtasks routed to agents');
      queryClient.invalidateQueries({ queryKey: ['commander-tasks'] });
      queryClient.invalidateQueries({ queryKey: ['agent-pending-actions'] });
    }
  });

  const synthesizeResultsMutation = useMutation({
    mutationFn: async (taskId: string) => {
      const { data, error } = await supabase.functions.invoke('commander-agent', {
        body: { action: 'synthesize_results', payload: { task_id: taskId } }
      });
      if (error) throw error;
      return data;
    },
    onSuccess: (data) => {
      toast.success(data.commentary || 'Results synthesized');
      queryClient.invalidateQueries({ queryKey: ['commander-tasks'] });
    }
  });

  const healthCheckMutation = useMutation({
    mutationFn: async () => {
      const { data, error } = await supabase.functions.invoke('commander-agent', {
        body: { action: 'health_check', payload: {} }
      });
      if (error) throw error;
      return data;
    }
  });

  // Calculate aggregate metrics
  const evolution = evolutionQuery.data;
  const successRate = evolution 
    ? (evolution.successful_actions / Math.max(evolution.total_actions, 1)) * 100 
    : 0;

  const activeTasks = tasksQuery.data?.filter(t => 
    ['pending', 'in_progress', 'waiting_agents'].includes(t.status)
  ).length || 0;

  const completedTasks = tasksQuery.data?.filter(t => t.status === 'completed').length || 0;

  // Agent utilization from pending actions
  const agentWorkload: Record<string, number> = {};
  pendingActionsQuery.data?.forEach(action => {
    agentWorkload[action.agent] = (agentWorkload[action.agent] || 0) + 1;
  });

  // Peer feedback aggregation
  const feedbackByAgent: Record<string, { total: number; avg: number }> = {};
  peerFeedbackQuery.data?.forEach(fb => {
    if (!feedbackByAgent[fb.to_agent]) {
      feedbackByAgent[fb.to_agent] = { total: 0, avg: 0 };
    }
    feedbackByAgent[fb.to_agent].total++;
    feedbackByAgent[fb.to_agent].avg = 
      (feedbackByAgent[fb.to_agent].avg * (feedbackByAgent[fb.to_agent].total - 1) + fb.rating) / 
      feedbackByAgent[fb.to_agent].total;
  });

  return {
    // Data
    evolution,
    tasks: tasksQuery.data || [],
    pendingActions: pendingActionsQuery.data || [],
    healthMetrics: healthMetricsQuery.data || [],
    collaborations: collaborationQuery.data || [],
    peerFeedback: peerFeedbackQuery.data || [],
    
    // Computed
    successRate,
    activeTasks,
    completedTasks,
    agentWorkload,
    feedbackByAgent,
    currentStage: evolution?.evolution_stage || 1,
    stageName: evolution?.stage_name || AGENT_STAGES[1].label,
    
    // Loading states
    isLoading: evolutionQuery.isLoading || tasksQuery.isLoading,
    
    // Mutations
    decomposeTask: decomposeTaskMutation.mutate,
    routeSubtasks: routeSubtasksMutation.mutate,
    synthesizeResults: synthesizeResultsMutation.mutate,
    healthCheck: healthCheckMutation.mutate,
    
    // Mutation states
    isDecomposing: decomposeTaskMutation.isPending,
    isRouting: routeSubtasksMutation.isPending,
    isSynthesizing: synthesizeResultsMutation.isPending,
    
    // Refetch
    refetch: () => {
      queryClient.invalidateQueries({ queryKey: ['commander-evolution'] });
      queryClient.invalidateQueries({ queryKey: ['commander-tasks'] });
      queryClient.invalidateQueries({ queryKey: ['agent-pending-actions'] });
    }
  };
}
