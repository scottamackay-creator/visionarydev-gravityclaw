import { useState, useCallback } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { useToast } from '@/hooks/use-toast';

interface AuraStatus {
  currentVersion: string;
  totalPatterns: number;
  promotedPatterns: number;
  deprecatedPatterns: number;
  memoryEntries: number;
  evolutionCount: number;
  lastEvolution?: string;
  creativeFocus: string[];
}

interface AuraEvolutionResult {
  success: boolean;
  version?: string;
  stylesPromoted: number;
  stylesDeprecated: number;
  trendsIntegrated: number;
  growthNotes?: string;
  error?: string;
}

interface AuraMemoryEntry {
  id: string;
  key: string;
  value: Record<string, unknown>;
  category: string;
  importance: number;
  source: string;
  accessed_count: number;
  created_at: string;
  updated_at: string;
}

interface AuraEvolutionLog {
  id: string;
  evolution_type: string;
  trigger: string;
  version_tag: string;
  before_state: Record<string, unknown>;
  after_state: Record<string, unknown>;
  styles_promoted: number;
  styles_deprecated: number;
  trends_integrated: number;
  creative_growth_notes: string;
  created_at: string;
}

interface AuraCreativePattern {
  id: string;
  pattern_fingerprint: string;
  pattern_name: string;
  pattern_category: string;
  asset_type: string;
  total_uses: number;
  acceptance_count: number;
  rejection_count: number;
  success_rate: number;
  is_promoted: boolean;
  is_deprecated: boolean;
  first_seen_at: string;
  last_used_at: string;
}

export function useAuraMemory() {
  const [loading, setLoading] = useState(false);
  const [status, setStatus] = useState<AuraStatus | null>(null);
  const [memories, setMemories] = useState<AuraMemoryEntry[]>([]);
  const [evolutionLog, setEvolutionLog] = useState<AuraEvolutionLog[]>([]);
  const [patterns, setPatterns] = useState<AuraCreativePattern[]>([]);
  const { toast } = useToast();

  const getStatus = useCallback(async () => {
    setLoading(true);
    try {
      const { data, error } = await supabase.functions.invoke('aura-evolve', {
        body: { action: 'status' },
      });

      if (error) throw error;
      setStatus(data);
      return data as AuraStatus;
    } catch (error) {
      console.error('Failed to get Aura status:', error);
      toast({
        title: 'Error',
        description: 'Failed to get Aura status',
        variant: 'destructive',
      });
      return null;
    } finally {
      setLoading(false);
    }
  }, [toast]);

  const triggerEvolution = useCallback(async () => {
    setLoading(true);
    try {
      const { data, error } = await supabase.functions.invoke('aura-evolve', {
        body: { action: 'evolve' },
      });

      if (error) throw error;

      const result = data as AuraEvolutionResult;
      
      toast({
        title: '🎨 Aura Evolution Complete',
        description: `Version ${result.version} - Promoted ${result.stylesPromoted} styles, deprecated ${result.stylesDeprecated}`,
      });

      await getStatus();
      await getEvolutionLog();

      return result;
    } catch (error) {
      console.error('Failed to trigger Aura evolution:', error);
      toast({
        title: 'Evolution Failed',
        description: 'Could not complete Aura evolution cycle',
        variant: 'destructive',
      });
      return null;
    } finally {
      setLoading(false);
    }
  }, [toast, getStatus]);

  const queryMemory = useCallback(async (query?: string, category?: string, limit?: number) => {
    setLoading(true);
    try {
      const { data, error } = await supabase.functions.invoke('aura-evolve', {
        body: { action: 'query_memory', query, category, limit },
      });

      if (error) throw error;
      setMemories(data.memories || []);
      return data.memories as AuraMemoryEntry[];
    } catch (error) {
      console.error('Failed to query Aura memory:', error);
      return [];
    } finally {
      setLoading(false);
    }
  }, []);

  const injectKnowledge = useCallback(async (
    key: string,
    value: Record<string, unknown>,
    category: string,
    importance: number
  ) => {
    setLoading(true);
    try {
      const { data, error } = await supabase.functions.invoke('aura-evolve', {
        body: { action: 'inject_knowledge', key, value, category, importance },
      });

      if (error) throw error;

      toast({
        title: '✨ Knowledge Injected',
        description: `Added creative knowledge: ${key}`,
      });

      await queryMemory();

      return data;
    } catch (error) {
      console.error('Failed to inject knowledge:', error);
      toast({
        title: 'Injection Failed',
        description: 'Could not add knowledge to Aura',
        variant: 'destructive',
      });
      return null;
    } finally {
      setLoading(false);
    }
  }, [toast, queryMemory]);

  const getEvolutionLog = useCallback(async (limit = 10) => {
    try {
      const { data, error } = await supabase.functions.invoke('aura-evolve', {
        body: { action: 'get_evolution_log', limit },
      });

      if (error) throw error;
      
      setEvolutionLog(data?.logs || []);
      return data?.logs || [];
    } catch (error) {
      console.error('Failed to get evolution log:', error);
      return [];
    }
  }, []);

  const getPatterns = useCallback(async (options?: { promoted?: boolean; deprecated?: boolean; assetType?: string }) => {
    try {
      const { data, error } = await supabase.functions.invoke('aura-evolve', {
        body: { action: 'get_patterns', ...options },
      });

      if (error) throw error;
      
      setPatterns(data?.patterns || []);
      return data?.patterns || [];
    } catch (error) {
      console.error('Failed to get patterns:', error);
      return [];
    }
  }, []);

  const getCategoryStats = useCallback(async () => {
    try {
      const { data, error } = await supabase.functions.invoke('aura-evolve', {
        body: { action: 'get_category_stats' },
      });

      if (error) throw error;
      return data?.stats || {};
    } catch (error) {
      console.error('Failed to get category stats:', error);
      return {};
    }
  }, []);

  return {
    loading,
    status,
    memories,
    evolutionLog,
    patterns,
    getStatus,
    triggerEvolution,
    queryMemory,
    injectKnowledge,
    getEvolutionLog,
    getPatterns,
    getCategoryStats,
  };
}
