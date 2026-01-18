import { useState } from 'react';
import { supabase } from '@/integrations/supabase/client';

export interface EggburtStatus {
  evolution: {
    agent_id: string;
    evolution_stage: number;
    stage_name: string;
    reviews_completed: number;
    agents_evaluated: number;
    standards_set: number;
    competitors_analyzed: number;
    accuracy_score: number;
  };
  standards_count: number;
  reviews_completed: number;
  competitors_analyzed: number;
  stage_label: { label: string; color: string };
}

export interface AgentReview {
  id: string;
  reviewed_agent_id: string;
  reviewed_agent_name: string;
  overall_score: number;
  accuracy_score: number;
  efficiency_score: number;
  learning_score: number;
  collaboration_score: number;
  coverage_score: number;
  bug_discovery_score: number;
  strengths: string[];
  improvements: string[];
  eggburt_commentary: string;
  created_at: string;
}

export interface QualityStandard {
  id: string;
  standard_category: string;
  standard_name: string;
  description: string;
  minimum_score: number;
  target_score: number;
  elite_score: number;
}

export const useEggburt = () => {
  const [loading, setLoading] = useState(false);
  const [status, setStatus] = useState<EggburtStatus | null>(null);

  const callEggburt = async (action: string, payload: Record<string, unknown> = {}) => {
    setLoading(true);
    try {
      const { data, error } = await supabase.functions.invoke('eggburt-evaluator', {
        body: { action, payload }
      });
      if (error) throw error;
      return data;
    } catch (error) {
      console.error('[useEggburt] Error:', error);
      throw error;
    } finally {
      setLoading(false);
    }
  };

  const getStatus = async (): Promise<EggburtStatus> => {
    const result = await callEggburt('get_status');
    if (result.success) {
      setStatus(result.status);
      return result.status;
    }
    throw new Error(result.error);
  };

  const reviewAgent = async (agentId: string): Promise<AgentReview> => {
    const result = await callEggburt('review_agent', { agentId });
    if (result.success) return result.review;
    throw new Error(result.error);
  };

  const getAgentRankings = async (): Promise<AgentReview[]> => {
    const result = await callEggburt('get_agent_rankings');
    if (result.success) return result.rankings;
    throw new Error(result.error);
  };

  const getStandards = async (): Promise<QualityStandard[]> => {
    const result = await callEggburt('get_standards');
    if (result.success) return result.standards;
    throw new Error(result.error);
  };

  const getCohorts = async (): Promise<Record<string, any[]>> => {
    const result = await callEggburt('get_cohorts');
    if (result.success) return result.cohorts;
    throw new Error(result.error);
  };

  return {
    loading,
    status,
    getStatus,
    reviewAgent,
    getAgentRankings,
    getStandards,
    getCohorts
  };
};
