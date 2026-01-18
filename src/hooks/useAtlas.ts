import { useState, useCallback } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { useToast } from '@/hooks/use-toast';

export const ATLAS_STAGES = {
  1: { label: 'Schema Novice', icon: '🏗️', color: 'bg-gray-500' },
  2: { label: 'Database Architect', icon: '📐', color: 'bg-slate-500' },
  3: { label: 'Schema Expert', icon: '🏛️', color: 'bg-zinc-600' },
  4: { label: 'Architecture Master', icon: '⚙️', color: 'bg-stone-600' },
  5: { label: 'Infrastructure Guardian', icon: '🌐', color: 'bg-gradient-to-r from-slate-500 to-zinc-600' }
};

export const ATLAS_PERSONALITY = {
  name: 'Miles',
  title: 'Infrastructure Architect',
  catchphrase: 'Build foundations so strong, the sky is never the limit.',
  traits: ['Steady', 'Performance-obsessed', 'Future-focused', 'Data guardian', 'Simplifier']
};

interface AtlasEvolution {
  id: string;
  stage: number;
  stage_name: string;
  total_actions: number;
  successful_actions: number;
  success_rate: number;
  optimizations_applied?: number;
  performance_improvements?: number;
  schema_health_trend?: number;
  downtime_prevented?: number;
}

interface Optimization {
  id: string;
  optimization_type: string;
  target_table: string | null;
  description: string;
  impact_score: number;
  status: string;
  applied_at: string | null;
  created_at: string;
}

interface SchemaReview {
  id: string;
  table_name: string;
  review_type: string;
  findings: Record<string, unknown>;
  recommendations: string[];
  severity: string;
  overall_health_score?: number;
  created_at: string;
}

export function useAtlas() {
  const [loading, setLoading] = useState(false);
  const [evolution, setEvolution] = useState<AtlasEvolution | null>(null);
  const [optimizations, setOptimizations] = useState<Optimization[]>([]);
  const [schemaReviews, setSchemaReviews] = useState<SchemaReview[]>([]);
  const { toast } = useToast();

  const invokeAtlas = useCallback(async (action: string, payload: Record<string, unknown> = {}) => {
    setLoading(true);
    try {
      const { data, error } = await supabase.functions.invoke('atlas-architect', {
        body: { action, ...payload }
      });
      
      if (error) throw error;
      return data;
    } catch (error) {
      console.error('Atlas error:', error);
      toast({
        title: 'Atlas Error',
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
      .from('atlas_evolution')
      .select('*')
      .order('created_at', { ascending: false })
      .limit(1)
      .single();
    
    if (data) setEvolution(data);
  }, []);

  const fetchOptimizations = useCallback(async () => {
    const { data } = await (supabase as any)
      .from('atlas_optimizations')
      .select('*')
      .order('created_at', { ascending: false });
    
    if (data) setOptimizations(data);
  }, []);

  const fetchSchemaReviews = useCallback(async () => {
    const { data } = await (supabase as any)
      .from('atlas_schema_reviews')
      .select('*')
      .order('created_at', { ascending: false });
    
    if (data) setSchemaReviews(data);
  }, []);

  const analyzeSchema = useCallback(async (tableName?: string) => {
    return invokeAtlas('analyze_schema', { table_name: tableName });
  }, [invokeAtlas]);

  const suggestIndexes = useCallback(async (tableName: string) => {
    return invokeAtlas('suggest_indexes', { table_name: tableName });
  }, [invokeAtlas]);

  const reviewRLS = useCallback(async (tableName: string) => {
    return invokeAtlas('review_rls', { table_name: tableName });
  }, [invokeAtlas]);

  const benchmark = useCallback(async () => {
    return invokeAtlas('benchmark');
  }, [invokeAtlas]);

  return {
    loading,
    evolution,
    optimizations,
    schemaReviews,
    fetchEvolution,
    fetchOptimizations,
    fetchSchemaReviews,
    analyzeSchema,
    suggestIndexes,
    reviewRLS,
    benchmark,
    invokeAtlas
  };
}
