import { useState, useCallback } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/contexts/AuthContext';

interface GrokMemoryEntry {
  id: string;
  key: string;
  value: Record<string, unknown>;
  category: string;
  importance: number;
  source: string;
  version: number;
  is_active: boolean;
  accessed_count: number;
  last_accessed_at: string | null;
  created_at: string;
  updated_at: string;
}

interface EvolutionStats {
  total_evolutions: number;
  patterns_promoted: number;
  patterns_deprecated: number;
  web_trends_integrated: number;
  last_evolution_at: string | null;
  current_version: string | null;
}

export function useGrokMemory() {
  const { user } = useAuth();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const queryMemory = useCallback(async (
    key?: string,
    category?: string,
    limit = 20
  ): Promise<GrokMemoryEntry[]> => {
    setLoading(true);
    setError(null);

    try {
      const { data, error: fnError } = await supabase.functions.invoke('grok-evolve', {
        body: {
          action: 'query_memory',
          data: { key, category, limit },
        },
      });

      if (fnError) throw fnError;
      return data?.memories || [];
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Failed to query memory';
      setError(message);
      return [];
    } finally {
      setLoading(false);
    }
  }, []);

  const injectKnowledge = useCallback(async (
    key: string,
    value: Record<string, unknown>,
    category: string,
    importance = 5
  ): Promise<GrokMemoryEntry | null> => {
    if (!user) return null;
    
    setLoading(true);
    setError(null);

    try {
      const { data, error: fnError } = await supabase.functions.invoke('grok-evolve', {
        body: {
          action: 'inject_knowledge',
          data: { key, value, category, importance },
        },
      });

      if (fnError) throw fnError;
      return data?.memory || null;
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Failed to inject knowledge';
      setError(message);
      return null;
    } finally {
      setLoading(false);
    }
  }, [user]);

  const triggerEvolution = useCallback(async (): Promise<{
    success: boolean;
    newVersion?: string;
    patternsPromoted?: number;
    patternsDeprecated?: number;
  }> => {
    setLoading(true);
    setError(null);

    try {
      const { data, error: fnError } = await supabase.functions.invoke('grok-evolve', {
        body: { action: 'evolve' },
      });

      if (fnError) throw fnError;
      return {
        success: data?.success || false,
        newVersion: data?.newVersion,
        patternsPromoted: data?.patternsPromoted,
        patternsDeprecated: data?.patternsDeprecated,
      };
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Evolution failed';
      setError(message);
      return { success: false };
    } finally {
      setLoading(false);
    }
  }, []);

  const getEvolutionStatus = useCallback(async (): Promise<{
    stats: EvolutionStats;
    recentEvolutions: Array<Record<string, unknown>>;
    memoryCounts: Record<string, number>;
    patternCounts: { total: number; promoted: number; deprecated: number };
  } | null> => {
    setLoading(true);
    setError(null);

    try {
      const { data, error: fnError } = await supabase.functions.invoke('grok-evolve', {
        body: { action: 'status' },
      });

      if (fnError) throw fnError;
      return {
        stats: data?.stats || {},
        recentEvolutions: data?.recentEvolutions || [],
        memoryCounts: data?.memoryCounts || {},
        patternCounts: data?.patternCounts || { total: 0, promoted: 0, deprecated: 0 },
      };
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Failed to get evolution status';
      setError(message);
      return null;
    } finally {
      setLoading(false);
    }
  }, []);

  return {
    loading,
    error,
    queryMemory,
    injectKnowledge,
    triggerEvolution,
    getEvolutionStatus,
  };
}
