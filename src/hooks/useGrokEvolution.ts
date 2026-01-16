import { useState, useCallback } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { toast } from 'sonner';

interface EvolutionStats {
  total_evolutions: number;
  current_version: string;
  last_evolution_at: string | null;
}

interface Evolution {
  id: string;
  evolution_type: string;
  trigger: string;
  version_tag: string;
  patterns_promoted: number;
  patterns_deprecated: number;
  web_trends_integrated: number;
  created_at: string;
  success_metrics: Record<string, unknown>;
}

interface EvolutionStatus {
  stats: EvolutionStats;
  recentEvolutions: Evolution[];
  memoryCounts: Record<string, number>;
  patternCounts: {
    total: number;
    promoted: number;
    deprecated: number;
  };
}

interface EvolutionResult {
  success: boolean;
  evolutionId: string;
  newVersion: string;
  patternsPromoted: number;
  patternsDeprecated: number;
  webTrendsIntegrated: number;
  durationMs: number;
}

export function useGrokEvolution() {
  const [isEvolving, setIsEvolving] = useState(false);
  const [status, setStatus] = useState<EvolutionStatus | null>(null);
  const [lastEvolution, setLastEvolution] = useState<EvolutionResult | null>(null);

  const triggerEvolution = useCallback(async (): Promise<EvolutionResult | null> => {
    setIsEvolving(true);
    try {
      const { data, error } = await supabase.functions.invoke('grok-evolve', {
        body: { action: 'evolve' },
      });

      if (error) throw error;

      setLastEvolution(data);
      toast.success(`Grok evolved to v${data.newVersion}!`, {
        description: `Promoted ${data.patternsPromoted} patterns, deprecated ${data.patternsDeprecated}`,
      });

      return data;
    } catch (error) {
      console.error('Evolution failed:', error);
      toast.error('Evolution failed', {
        description: error instanceof Error ? error.message : 'Unknown error',
      });
      return null;
    } finally {
      setIsEvolving(false);
    }
  }, []);

  const getEvolutionStatus = useCallback(async (): Promise<EvolutionStatus | null> => {
    try {
      const { data, error } = await supabase.functions.invoke('grok-evolve', {
        body: { action: 'status' },
      });

      if (error) throw error;

      setStatus(data);
      return data;
    } catch (error) {
      console.error('Failed to get evolution status:', error);
      return null;
    }
  }, []);

  const injectKnowledge = useCallback(async (
    key: string,
    value: unknown,
    category: string,
    importance = 5
  ): Promise<boolean> => {
    try {
      const { error } = await supabase.functions.invoke('grok-evolve', {
        body: {
          action: 'inject_knowledge',
          data: { key, value, category, importance },
        },
      });

      if (error) throw error;

      toast.success('Knowledge injected successfully');
      return true;
    } catch (error) {
      console.error('Failed to inject knowledge:', error);
      toast.error('Failed to inject knowledge');
      return false;
    }
  }, []);

  const queryMemory = useCallback(async (
    options: { key?: string; category?: string; limit?: number } = {}
  ) => {
    try {
      const { data, error } = await supabase.functions.invoke('grok-evolve', {
        body: {
          action: 'query_memory',
          data: options,
        },
      });

      if (error) throw error;

      return data.memories || [];
    } catch (error) {
      console.error('Failed to query memory:', error);
      return [];
    }
  }, []);

  const getEvolutionHistory = useCallback(async (limit = 10) => {
    try {
      const { data, error } = await supabase
        .from('grok_evolution_log')
        .select('*')
        .order('created_at', { ascending: false })
        .limit(limit);

      if (error) throw error;
      return data || [];
    } catch (error) {
      console.error('Failed to get evolution history:', error);
      return [];
    }
  }, []);

  return {
    isEvolving,
    status,
    lastEvolution,
    triggerEvolution,
    getEvolutionStatus,
    injectKnowledge,
    queryMemory,
    getEvolutionHistory,
  };
}
