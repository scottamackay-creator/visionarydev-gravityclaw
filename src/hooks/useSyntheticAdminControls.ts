import { useState, useEffect, useCallback } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { useAdminCheck } from './useAdminCheck';

interface AdminStats {
  total_runs: number;
  runs_today: number;
  avg_score: number;
  total_findings: number;
  critical_findings: number;
  certified_projects: number;
  scheduled_tests: number;
}

interface ProjectTestResult {
  run_id: string;
  project_id: string;
  project_title: string;
  project_owner_id: string;
  status: string;
  final_score: number;
  findings_count: number;
  created_at: string;
  completed_at: string;
}

interface SyntheticSchedule {
  id: string;
  project_id: string;
  enabled: boolean;
  schedule_type: string;
  cron_expression?: string;
  agents: string[];
  focus_areas: string[];
  alert_threshold: number;
  last_run_at?: string;
  next_run_at?: string;
  created_at: string;
}

interface AgentMetrics {
  agent_id: string;
  tests_run: number;
  bugs_found: number;
  false_positives: number;
  avg_test_duration_ms?: number;
}

export function useSyntheticAdminControls() {
  const { isVerifiedAdmin } = useAdminCheck();
  const [stats, setStats] = useState<AdminStats | null>(null);
  const [allProjectTests, setAllProjectTests] = useState<ProjectTestResult[]>([]);
  const [schedules, setSchedules] = useState<SyntheticSchedule[]>([]);
  const [agentMetrics, setAgentMetrics] = useState<AgentMetrics[]>([]);
  const [loading, setLoading] = useState(true);

  // Fetch admin stats
  const fetchStats = useCallback(async () => {
    if (!isVerifiedAdmin) return;
    
    try {
      const { data, error } = await supabase.rpc('get_admin_synthetic_stats');
      if (error) throw error;
      setStats(data as unknown as AdminStats);
    } catch (err) {
      console.error('Failed to fetch admin stats:', err);
    }
  }, [isVerifiedAdmin]);

  // Fetch all project tests (admin only)
  const fetchAllProjectTests = useCallback(async (limit = 50, offset = 0) => {
    if (!isVerifiedAdmin) return;
    
    try {
      const { data, error } = await supabase.rpc('get_all_project_tests', { 
        limit_count: limit, 
        offset_count: offset 
      });
      if (error) throw error;
      setAllProjectTests(data as ProjectTestResult[]);
    } catch (err) {
      console.error('Failed to fetch all project tests:', err);
    }
  }, [isVerifiedAdmin]);

  // Fetch all schedules
  const fetchSchedules = useCallback(async () => {
    if (!isVerifiedAdmin) return;
    
    try {
      const { data, error } = await supabase
        .from('synthetic_schedules')
        .select('*')
        .order('created_at', { ascending: false });
      
      if (error) throw error;
      setSchedules((data || []) as SyntheticSchedule[]);
    } catch (err) {
      console.error('Failed to fetch schedules:', err);
    }
  }, [isVerifiedAdmin]);

  // Fetch agent metrics
  const fetchAgentMetrics = useCallback(async () => {
    try {
      const { data, error } = await supabase
        .from('synthetic_agent_metrics')
        .select('*')
        .order('period_start', { ascending: false })
        .limit(100);
      
      if (error) throw error;
      
      // Aggregate by agent
      const aggregated = (data || []).reduce((acc: Record<string, AgentMetrics>, curr) => {
        if (!acc[curr.agent_id]) {
          acc[curr.agent_id] = {
            agent_id: curr.agent_id,
            tests_run: 0,
            bugs_found: 0,
            false_positives: 0
          };
        }
        acc[curr.agent_id].tests_run += curr.tests_run || 0;
        acc[curr.agent_id].bugs_found += curr.bugs_found || 0;
        acc[curr.agent_id].false_positives += curr.false_positives || 0;
        return acc;
      }, {});
      
      setAgentMetrics(Object.values(aggregated));
    } catch (err) {
      console.error('Failed to fetch agent metrics:', err);
    }
  }, []);

  // Create schedule
  const createSchedule = async (
    projectId: string, 
    config: Partial<SyntheticSchedule>
  ): Promise<SyntheticSchedule | null> => {
    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) throw new Error('Not authenticated');

      const { data, error } = await supabase
        .from('synthetic_schedules')
        .insert({
          project_id: projectId,
          schedule_type: config.schedule_type || 'manual',
          agents: config.agents || [],
          focus_areas: config.focus_areas || [],
          alert_threshold: config.alert_threshold || 70,
          enabled: config.enabled ?? true,
          created_by: user.id
        })
        .select()
        .single();

      if (error) throw error;
      await fetchSchedules();
      return data as SyntheticSchedule;
    } catch (err) {
      console.error('Failed to create schedule:', err);
      return null;
    }
  };

  // Update schedule
  const updateSchedule = async (
    scheduleId: string, 
    config: Partial<SyntheticSchedule>
  ): Promise<boolean> => {
    try {
      const updates: Record<string, unknown> = {};
      if (config.schedule_type !== undefined) updates.schedule_type = config.schedule_type;
      if (config.agents !== undefined) updates.agents = config.agents;
      if (config.focus_areas !== undefined) updates.focus_areas = config.focus_areas;
      if (config.alert_threshold !== undefined) updates.alert_threshold = config.alert_threshold;
      if (config.enabled !== undefined) updates.enabled = config.enabled;

      const { error } = await supabase
        .from('synthetic_schedules')
        .update(updates)
        .eq('id', scheduleId);

      if (error) throw error;
      await fetchSchedules();
      return true;
    } catch (err) {
      console.error('Failed to update schedule:', err);
      return false;
    }
  };

  // Delete schedule
  const deleteSchedule = async (scheduleId: string): Promise<boolean> => {
    try {
      const { error } = await supabase
        .from('synthetic_schedules')
        .delete()
        .eq('id', scheduleId);

      if (error) throw error;
      await fetchSchedules();
      return true;
    } catch (err) {
      console.error('Failed to delete schedule:', err);
      return false;
    }
  };

  // Trigger manual run from schedule
  const triggerScheduledRun = async (scheduleId: string): Promise<boolean> => {
    try {
      const response = await supabase.functions.invoke('synthetic-scheduler', {
        body: { action: 'trigger', scheduleId }
      });

      if (response.error) throw response.error;
      return true;
    } catch (err) {
      console.error('Failed to trigger scheduled run:', err);
      return false;
    }
  };

  // Run full test on any project (admin only)
  const runAdminTest = async (
    projectId: string, 
    agents?: string[], 
    focusAreas?: string[]
  ): Promise<string | null> => {
    if (!isVerifiedAdmin) return null;
    
    try {
      const response = await supabase.functions.invoke('synthetic-orchestrator', {
        body: {
          action: 'create_run',
          projectId,
          selectedAgents: agents,
          focusAreas
        }
      });

      if (response.error) throw response.error;
      return response.data?.run?.id || null;
    } catch (err) {
      console.error('Failed to run admin test:', err);
      return null;
    }
  };

  // Update agent (admin only)
  const updateAgent = async (
    agentId: string, 
    updates: Record<string, unknown>
  ): Promise<boolean> => {
    if (!isVerifiedAdmin) return false;
    
    try {
      const { error } = await supabase
        .from('synthetic_agents')
        .update(updates)
        .eq('id', agentId);

      if (error) throw error;
      return true;
    } catch (err) {
      console.error('Failed to update agent:', err);
      return false;
    }
  };

  // Mark finding as false positive
  const markFalsePositive = async (findingId: string): Promise<boolean> => {
    if (!isVerifiedAdmin) return false;
    
    try {
      const { error } = await supabase
        .from('synthetic_findings')
        .update({ status: 'wontfix' })
        .eq('id', findingId);

      if (error) throw error;
      
      // Update agent metrics
      // This would need to track which agent found it
      return true;
    } catch (err) {
      console.error('Failed to mark false positive:', err);
      return false;
    }
  };

  // Initial load
  useEffect(() => {
    const loadAll = async () => {
      setLoading(true);
      await Promise.all([
        fetchStats(),
        fetchAllProjectTests(),
        fetchSchedules(),
        fetchAgentMetrics()
      ]);
      setLoading(false);
    };

    if (isVerifiedAdmin !== null) {
      loadAll();
    }
  }, [isVerifiedAdmin, fetchStats, fetchAllProjectTests, fetchSchedules, fetchAgentMetrics]);

  return {
    // State
    isAdmin: isVerifiedAdmin,
    loading,
    stats,
    allProjectTests,
    schedules,
    agentMetrics,
    
    // Actions
    fetchStats,
    fetchAllProjectTests,
    fetchSchedules,
    fetchAgentMetrics,
    createSchedule,
    updateSchedule,
    deleteSchedule,
    triggerScheduledRun,
    runAdminTest,
    updateAgent,
    markFalsePositive
  };
}