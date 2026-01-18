import { useState, useCallback } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { useToast } from '@/hooks/use-toast';

interface CatalystEvolution {
  id: string;
  stage: number;
  stage_name: string;
  total_actions: number;
  successful_actions: number;
  success_rate: number;
}

interface Experiment {
  id: string;
  name: string;
  hypothesis: string;
  variant_a: Record<string, unknown>;
  variant_b: Record<string, unknown>;
  status: string;
  winner: string | null;
  confidence: number | null;
  created_at: string;
}

interface GrowthInsight {
  id: string;
  insight_type: string;
  title: string;
  description: string;
  impact_score: number;
  action_items: string[];
  is_implemented: boolean;
  created_at: string;
}

export function useCatalyst() {
  const [loading, setLoading] = useState(false);
  const [evolution, setEvolution] = useState<CatalystEvolution | null>(null);
  const [experiments, setExperiments] = useState<Experiment[]>([]);
  const [insights, setInsights] = useState<GrowthInsight[]>([]);
  const { toast } = useToast();

  const invokeCatalyst = useCallback(async (action: string, payload: Record<string, unknown> = {}) => {
    setLoading(true);
    try {
      const { data, error } = await supabase.functions.invoke('catalyst-growth', {
        body: { action, ...payload }
      });
      
      if (error) throw error;
      return data;
    } catch (error) {
      console.error('Catalyst error:', error);
      toast({
        title: 'Catalyst Error',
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
      .from('catalyst_evolution')
      .select('*')
      .order('created_at', { ascending: false })
      .limit(1)
      .single();
    
    if (data) setEvolution(data);
  }, []);

  const fetchExperiments = useCallback(async () => {
    const { data } = await (supabase as any)
      .from('catalyst_experiments')
      .select('*')
      .order('created_at', { ascending: false });
    
    if (data) setExperiments(data);
  }, []);

  const fetchInsights = useCallback(async () => {
    const { data } = await (supabase as any)
      .from('catalyst_insights')
      .select('*')
      .order('impact_score', { ascending: false });
    
    if (data) setInsights(data);
  }, []);

  const createExperiment = useCallback(async (experiment: Partial<Experiment>) => {
    return invokeCatalyst('create_experiment', { experiment });
  }, [invokeCatalyst]);

  const analyzeFunnel = useCallback(async (funnelName: string) => {
    return invokeCatalyst('analyze_funnel', { funnel_name: funnelName });
  }, [invokeCatalyst]);

  const getInsights = useCallback(async () => {
    return invokeCatalyst('get_insights');
  }, [invokeCatalyst]);

  const predictGrowth = useCallback(async (timeframeDays: number = 30) => {
    return invokeCatalyst('predict_growth', { timeframe_days: timeframeDays });
  }, [invokeCatalyst]);

  return {
    loading,
    evolution,
    experiments,
    insights,
    fetchEvolution,
    fetchExperiments,
    fetchInsights,
    createExperiment,
    analyzeFunnel,
    getInsights,
    predictGrowth,
    invokeCatalyst
  };
}
