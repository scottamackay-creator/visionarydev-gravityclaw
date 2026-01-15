import { useState, useEffect, useCallback } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/contexts/AuthContext';
import { toast } from 'sonner';

export interface SyntheticAgent {
  id: string;
  name: string;
  persona: 'visitor' | 'basic' | 'power' | 'admin' | 'chaos' | 'mobile';
  avatar_url: string;
  description: string;
  behavior_config: Record<string, unknown>;
  access_level: 'none' | 'authenticated' | 'elevated' | 'admin';
  capabilities: string[];
  is_active: boolean;
}

export interface SyntheticTestRun {
  id: string;
  project_id: string;
  initiated_by: string;
  agents: string[];
  test_plan: Record<string, unknown>;
  focus_areas: string[];
  status: 'pending' | 'running' | 'completed' | 'failed' | 'cancelled';
  started_at: string | null;
  completed_at: string | null;
  summary: {
    score?: number;
    total_findings?: number;
    critical_count?: number;
    high_count?: number;
    medium_count?: number;
    low_count?: number;
    passed?: boolean;
  };
  created_at: string;
}

export interface SyntheticSession {
  id: string;
  run_id: string;
  agent_id: string;
  project_id: string;
  status: 'active' | 'completed' | 'crashed' | 'timeout';
  pages_visited: number;
  actions_performed: number;
  errors_encountered: number;
  findings_count: number;
  started_at: string;
  ended_at: string | null;
  synthetic_agents?: SyntheticAgent;
}

export interface SyntheticFinding {
  id: string;
  session_id: string | null;
  run_id: string;
  project_id: string;
  agent_id: string;
  type: 'bug' | 'performance' | 'accessibility' | 'ux' | 'security' | 'seo';
  severity: 'critical' | 'high' | 'medium' | 'low' | 'info';
  title: string;
  description: string;
  element_selector: string | null;
  page_url: string | null;
  screenshot_url: string | null;
  reproduction_steps: unknown[] | null;
  ai_suggestion: string | null;
  status: 'open' | 'confirmed' | 'fixed' | 'wontfix' | 'duplicate';
  created_at: string;
}

export interface SyntheticCertification {
  id: string;
  project_id: string;
  run_id: string;
  certification_type: string;
  score: number;
  passed: boolean;
  valid_until: string | null;
  created_at: string;
}

export function useSyntheticLab() {
  const { user } = useAuth();
  const [agents, setAgents] = useState<SyntheticAgent[]>([]);
  const [loading, setLoading] = useState(true);

  // Load available agents
  useEffect(() => {
    const loadAgents = async () => {
      const { data, error } = await supabase
        .from('synthetic_agents')
        .select('*')
        .eq('is_active', true)
        .order('persona');

      if (!error && data) {
        setAgents(data as SyntheticAgent[]);
      }
      setLoading(false);
    };

    loadAgents();
  }, []);

  // Start a new test run
  const startTestRun = useCallback(async (
    projectId: string,
    selectedAgents: string[],
    focusAreas?: string[]
  ) => {
    if (!user) {
      toast.error('Please log in to run tests');
      return null;
    }

    try {
      const response = await supabase.functions.invoke('synthetic-orchestrator', {
        body: {
          action: 'create_run',
          project_id: projectId,
          agents: selectedAgents,
          focus_areas: focusAreas || []
        }
      });

      if (response.error) {
        throw new Error(response.error.message);
      }

      toast.success('Test run started!', {
        description: `${selectedAgents.length} agents deployed`
      });

      return response.data;
    } catch (error: unknown) {
      const message = error instanceof Error ? error.message : 'Failed to start test run';
      toast.error(message);
      return null;
    }
  }, [user]);

  // Get test run status
  const getRunStatus = useCallback(async (runId: string) => {
    try {
      const response = await supabase.functions.invoke('synthetic-orchestrator', {
        body: { action: 'get_run_status', run_id: runId }
      });

      if (response.error) throw response.error;
      return response.data.run;
    } catch (error) {
      console.error('Error getting run status:', error);
      return null;
    }
  }, []);

  // Cancel a running test
  const cancelRun = useCallback(async (runId: string) => {
    try {
      const response = await supabase.functions.invoke('synthetic-orchestrator', {
        body: { action: 'cancel_run', run_id: runId }
      });

      if (response.error) throw response.error;
      toast.success('Test run cancelled');
      return true;
    } catch (error) {
      toast.error('Failed to cancel test run');
      return false;
    }
  }, []);

  // Get test results
  const getResults = useCallback(async (runId: string) => {
    try {
      const response = await supabase.functions.invoke('synthetic-orchestrator', {
        body: { action: 'get_results', run_id: runId }
      });

      if (response.error) throw response.error;
      return response.data;
    } catch (error) {
      console.error('Error getting results:', error);
      return null;
    }
  }, []);

  // Generate AI test plan
  const generateTestPlan = useCallback(async (projectId: string, projectType?: string) => {
    try {
      const response = await supabase.functions.invoke('synthetic-orchestrator', {
        body: { 
          action: 'generate_plan', 
          project_id: projectId,
          project_type: projectType 
        }
      });

      if (response.error) throw response.error;
      return response.data.test_plan;
    } catch (error) {
      console.error('Error generating test plan:', error);
      return null;
    }
  }, []);

  // Get project test runs
  const getProjectRuns = useCallback(async (projectId: string) => {
    const { data, error } = await supabase
      .from('synthetic_test_runs')
      .select('*')
      .eq('project_id', projectId)
      .order('created_at', { ascending: false })
      .limit(20);

    if (error) {
      console.error('Error fetching runs:', error);
      return [];
    }

    return data as SyntheticTestRun[];
  }, []);

  // Get project certification
  const getProjectCertification = useCallback(async (projectId: string) => {
    const { data, error } = await supabase
      .from('synthetic_certifications')
      .select('*')
      .eq('project_id', projectId)
      .eq('certification_type', 'launch_ready')
      .single();

    if (error) return null;
    return data as SyntheticCertification;
  }, []);

  // Update finding status
  const updateFindingStatus = useCallback(async (
    findingId: string,
    status: SyntheticFinding['status']
  ) => {
    const { error } = await supabase
      .from('synthetic_findings')
      .update({ 
        status,
        reviewed_at: new Date().toISOString()
      })
      .eq('id', findingId);

    if (error) {
      toast.error('Failed to update finding');
      return false;
    }

    toast.success(`Finding marked as ${status}`);
    return true;
  }, []);

  return {
    agents,
    loading,
    startTestRun,
    getRunStatus,
    cancelRun,
    getResults,
    generateTestPlan,
    getProjectRuns,
    getProjectCertification,
    updateFindingStatus
  };
}
