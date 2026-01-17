import { useState } from 'react';
import { supabase } from '@/integrations/supabase/client';

export interface LexMemoryEntry {
  id: string;
  key: string;
  value: Record<string, unknown>;
  category: string;
  importance: number;
  is_active: boolean;
  version: number;
  source: string;
  accessed_count: number;
  last_accessed_at: string | null;
  created_at: string;
  updated_at: string;
}

export interface LexLearningSignal {
  id: string;
  source_user_id: string;
  source_project_id: string | null;
  signal_type: 'implemented' | 'dismissed' | 'useful' | 'not_useful' | 'feedback';
  regulation_code: string | null;
  finding_type: string | null;
  outcome_positive: boolean;
  learning_weight: number;
  context: Record<string, unknown> | null;
  created_at: string;
}

export interface LexCompliancePattern {
  id: string;
  pattern_fingerprint: string;
  pattern_name: string | null;
  pattern_type: string;
  regulation_codes: string[] | null;
  total_uses: number;
  acceptance_count: number;
  rejection_count: number;
  success_rate: number;
  is_promoted: boolean;
  is_deprecated: boolean;
}

export interface LexEvolutionStats {
  total_evolutions: number;
  latest_version: string | null;
  patterns_promoted: number;
  patterns_deprecated: number;
  knowledge_entries: number;
  learning_signals_count: number;
}

export function useLexMemory() {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const queryMemory = async (
    key?: string,
    category?: string,
    limit: number = 50
  ): Promise<LexMemoryEntry[]> => {
    setLoading(true);
    setError(null);
    try {
      let query = supabase
        .from('lex_memory')
        .select('*')
        .eq('is_active', true)
        .order('importance', { ascending: false })
        .limit(limit);

      if (key) {
        query = query.ilike('key', `%${key}%`);
      }
      if (category) {
        query = query.eq('category', category);
      }

      const { data, error: queryError } = await query;
      if (queryError) throw queryError;
      return (data || []) as LexMemoryEntry[];
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : 'Failed to query memory';
      setError(message);
      return [];
    } finally {
      setLoading(false);
    }
  };

  const sendLearningSignal = async (
    signalType: LexLearningSignal['signal_type'],
    options: {
      regulationCode?: string;
      findingType?: string;
      outcomePositive?: boolean;
      projectId?: string;
      context?: Record<string, unknown>;
    }
  ): Promise<boolean> => {
    setLoading(true);
    setError(null);
    try {
      const { data, error: fnError } = await supabase.functions.invoke('lex-evolve', {
        body: {
          action: 'log_signal',
          data: {
            signalType,
            regulationCode: options.regulationCode,
            findingType: options.findingType,
            outcomePositive: options.outcomePositive ?? true,
            projectId: options.projectId,
            context: options.context,
          },
        },
      });
      if (fnError) throw fnError;
      return data?.success || false;
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : 'Failed to send signal';
      setError(message);
      return false;
    } finally {
      setLoading(false);
    }
  };

  const triggerEvolution = async (): Promise<{
    success: boolean;
    newVersion?: string;
    patternsPromoted?: number;
    patternsDeprecated?: number;
  }> => {
    setLoading(true);
    setError(null);
    try {
      const { data, error: fnError } = await supabase.functions.invoke('lex-evolve', {
        body: { action: 'evolve' },
      });
      if (fnError) throw fnError;
      return {
        success: data?.success || false,
        newVersion: data?.version_tag,
        patternsPromoted: data?.patterns_promoted,
        patternsDeprecated: data?.patterns_deprecated,
      };
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : 'Failed to trigger evolution';
      setError(message);
      return { success: false };
    } finally {
      setLoading(false);
    }
  };

  const getEvolutionStatus = async (): Promise<LexEvolutionStats | null> => {
    setLoading(true);
    setError(null);
    try {
      const { data, error: fnError } = await supabase.functions.invoke('lex-evolve', {
        body: { action: 'status' },
      });
      if (fnError) throw fnError;
      return data?.stats || null;
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : 'Failed to get status';
      setError(message);
      return null;
    } finally {
      setLoading(false);
    }
  };

  const injectKnowledge = async (
    key: string,
    value: Record<string, unknown>,
    category: string,
    importance?: number
  ): Promise<LexMemoryEntry | null> => {
    setLoading(true);
    setError(null);
    try {
      const { data, error: fnError } = await supabase.functions.invoke('lex-evolve', {
        body: {
          action: 'inject_knowledge',
          data: { key, value, category, importance: importance ?? 5 },
        },
      });
      if (fnError) throw fnError;
      return data?.entry || null;
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : 'Failed to inject knowledge';
      setError(message);
      return null;
    } finally {
      setLoading(false);
    }
  };

  const getTopPatterns = async (limit: number = 10): Promise<LexCompliancePattern[]> => {
    setLoading(true);
    setError(null);
    try {
      const { data, error: queryError } = await supabase
        .from('lex_compliance_patterns')
        .select('*')
        .eq('is_deprecated', false)
        .order('success_rate', { ascending: false })
        .limit(limit);
      if (queryError) throw queryError;
      return (data || []) as LexCompliancePattern[];
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : 'Failed to get patterns';
      setError(message);
      return [];
    } finally {
      setLoading(false);
    }
  };

  return {
    queryMemory,
    sendLearningSignal,
    triggerEvolution,
    getEvolutionStatus,
    injectKnowledge,
    getTopPatterns,
    loading,
    error,
  };
}
