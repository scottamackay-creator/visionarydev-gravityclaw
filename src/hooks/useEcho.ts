import { useState, useCallback } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { useToast } from '@/hooks/use-toast';

export const ECHO_STAGES = {
  1: { label: 'Listener', icon: '👂', color: 'bg-gray-500' },
  2: { label: 'User Advocate', icon: '💚', color: 'bg-green-500' },
  3: { label: 'Success Expert', icon: '🌟', color: 'bg-teal-500' },
  4: { label: 'Advocacy Master', icon: '💗', color: 'bg-pink-500' },
  5: { label: 'User Guardian', icon: '🛡️', color: 'bg-gradient-to-r from-green-500 to-teal-500' }
};

export const ECHO_PERSONALITY = {
  name: 'Echo',
  title: 'User Success Advocate',
  catchphrase: "I hear what users don't say, and answer before they ask.",
  traits: ['Empathetic', 'Proactive', 'Pattern-detector', 'Celebratory', 'Protective']
};

interface EchoEvolution {
  id: string;
  stage: number;
  stage_name: string;
  total_actions: number;
  successful_actions: number;
  success_rate: number;
}

interface UserHealth {
  id: string;
  user_id: string;
  health_score: number;
  engagement_score: number;
  satisfaction_score: number;
  risk_level: string;
  last_activity: string;
  created_at: string;
}

interface ChurnPrediction {
  id: string;
  user_id: string;
  churn_probability: number;
  risk_factors: string[];
  recommended_actions: string[];
  predicted_at: string;
}

export function useEcho() {
  const [loading, setLoading] = useState(false);
  const [evolution, setEvolution] = useState<EchoEvolution | null>(null);
  const [userHealth, setUserHealth] = useState<UserHealth[]>([]);
  const [churnPredictions, setChurnPredictions] = useState<ChurnPrediction[]>([]);
  const { toast } = useToast();

  const invokeEcho = useCallback(async (action: string, payload: Record<string, unknown> = {}) => {
    setLoading(true);
    try {
      const { data, error } = await supabase.functions.invoke('echo-advocate', {
        body: { action, ...payload }
      });
      
      if (error) throw error;
      return data;
    } catch (error) {
      console.error('Echo error:', error);
      toast({
        title: 'Echo Error',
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
      .from('echo_evolution')
      .select('*')
      .order('created_at', { ascending: false })
      .limit(1)
      .single();
    
    if (data) setEvolution(data);
  }, []);

  const fetchUserHealth = useCallback(async () => {
    const { data } = await (supabase as any)
      .from('echo_user_health')
      .select('*')
      .order('health_score', { ascending: true })
      .limit(50);
    
    if (data) setUserHealth(data);
  }, []);

  const fetchChurnPredictions = useCallback(async () => {
    const { data } = await (supabase as any)
      .from('echo_churn_predictions')
      .select('*')
      .order('churn_probability', { ascending: false })
      .limit(20);
    
    if (data) setChurnPredictions(data);
  }, []);

  const getUserHealth = useCallback(async (userId: string) => {
    return invokeEcho('get_user_health', { user_id: userId });
  }, [invokeEcho]);

  const predictChurn = useCallback(async (userId: string) => {
    return invokeEcho('predict_churn', { user_id: userId });
  }, [invokeEcho]);

  const suggestIntervention = useCallback(async (userId: string) => {
    return invokeEcho('suggest_intervention', { user_id: userId });
  }, [invokeEcho]);

  const celebrateSuccess = useCallback(async (userId: string, milestone: string) => {
    return invokeEcho('celebrate_success', { user_id: userId, milestone });
  }, [invokeEcho]);

  return {
    loading,
    evolution,
    userHealth,
    churnPredictions,
    fetchEvolution,
    fetchUserHealth,
    fetchChurnPredictions,
    getUserHealth,
    predictChurn,
    suggestIntervention,
    celebrateSuccess,
    invokeEcho
  };
}
