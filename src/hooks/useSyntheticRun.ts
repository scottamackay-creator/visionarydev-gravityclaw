import { useState, useEffect, useCallback } from 'react';
import { supabase } from '@/integrations/supabase/client';
import type { 
  SyntheticTestRun, 
  SyntheticSession, 
  SyntheticFinding 
} from './useSyntheticLab';

export function useSyntheticRun(runId: string | null) {
  const [run, setRun] = useState<SyntheticTestRun | null>(null);
  const [sessions, setSessions] = useState<SyntheticSession[]>([]);
  const [findings, setFindings] = useState<SyntheticFinding[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Load run data
  const loadRun = useCallback(async () => {
    if (!runId) {
      setLoading(false);
      return;
    }

    try {
      // Fetch run
      const { data: runData, error: runError } = await supabase
        .from('synthetic_test_runs')
        .select('*')
        .eq('id', runId)
        .single();

      if (runError) throw runError;
      setRun(runData as SyntheticTestRun);

      // Fetch sessions with agent info
      const { data: sessionData } = await supabase
        .from('synthetic_sessions')
        .select('*, synthetic_agents(*)')
        .eq('run_id', runId)
        .order('started_at');

      if (sessionData) {
        setSessions(sessionData as SyntheticSession[]);
      }

      // Fetch findings
      const { data: findingsData } = await supabase
        .from('synthetic_findings')
        .select('*')
        .eq('run_id', runId)
        .order('severity');

      if (findingsData) {
        setFindings(findingsData as SyntheticFinding[]);
      }

    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : 'Failed to load run';
      setError(message);
    } finally {
      setLoading(false);
    }
  }, [runId]);

  // Initial load
  useEffect(() => {
    loadRun();
  }, [loadRun]);

  // Subscribe to realtime updates for active runs
  useEffect(() => {
    if (!runId || run?.status === 'completed' || run?.status === 'failed') return;

    // Subscribe to session updates
    const sessionChannel = supabase
      .channel(`sessions-${runId}`)
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: 'synthetic_sessions',
          filter: `run_id=eq.${runId}`
        },
        (payload) => {
          if (payload.eventType === 'UPDATE') {
            const newData = payload.new as SyntheticSession;
            setSessions(prev => 
              prev.map(s => {
                if (s.id !== newData.id) return s;
                // Only update if meaningful fields changed
                if (s.status !== newData.status || 
                    s.actions_performed !== newData.actions_performed ||
                    s.pages_visited !== newData.pages_visited ||
                    s.errors_encountered !== newData.errors_encountered) {
                  return { ...s, ...newData };
                }
                return s;
              })
            );
          }
        }
      )
      .subscribe();

    // Subscribe to finding updates
    const findingChannel = supabase
      .channel(`findings-${runId}`)
      .on(
        'postgres_changes',
        {
          event: 'INSERT',
          schema: 'public',
          table: 'synthetic_findings',
          filter: `run_id=eq.${runId}`
        },
        (payload) => {
          setFindings(prev => [...prev, payload.new as SyntheticFinding]);
        }
      )
      .subscribe();

    // Poll for run status updates
    const pollInterval = setInterval(async () => {
      const { data } = await supabase
        .from('synthetic_test_runs')
        .select('status, summary, completed_at')
        .eq('id', runId)
        .single();

      if (data) {
        setRun(prev => prev ? { ...prev, status: data.status, completed_at: data.completed_at, summary: data.summary as SyntheticTestRun['summary'] } : null);
        
        // Stop polling if run is complete
        if (data.status === 'completed' || data.status === 'failed' || data.status === 'cancelled') {
          clearInterval(pollInterval);
        }
      }
    }, 2000);

    return () => {
      sessionChannel.unsubscribe();
      findingChannel.unsubscribe();
      clearInterval(pollInterval);
    };
  }, [runId, run?.status]);

  // Calculate progress
  const progress = sessions.length > 0
    ? (sessions.filter(s => s.status === 'completed').length / sessions.length) * 100
    : 0;

  // Calculate stats
  const stats = {
    totalActions: sessions.reduce((sum, s) => sum + s.actions_performed, 0),
    totalPages: sessions.reduce((sum, s) => sum + s.pages_visited, 0),
    totalErrors: sessions.reduce((sum, s) => sum + s.errors_encountered, 0),
    criticalFindings: findings.filter(f => f.severity === 'critical').length,
    highFindings: findings.filter(f => f.severity === 'high').length,
    mediumFindings: findings.filter(f => f.severity === 'medium').length,
    lowFindings: findings.filter(f => f.severity === 'low').length
  };

  return {
    run,
    sessions,
    findings,
    loading,
    error,
    progress,
    stats,
    refresh: loadRun
  };
}
