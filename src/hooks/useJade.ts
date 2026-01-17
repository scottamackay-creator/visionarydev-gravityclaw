import { useState, useCallback } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { toast } from 'sonner';

export interface JadeStatus {
  agent_id: string;
  name: string;
  title: string;
  personality: string;
  stage: string;
  stage_info: {
    label: string;
    icon: string;
    color: string;
  };
  generation: number;
  stats: {
    evaluations_completed: number;
    trends_discovered: number;
    patterns_learned: number;
    user_agreement_rate: number;
    accuracy_score: number;
    knowledge_score: number;
  };
  recent_activity: {
    evaluations_this_week: number;
    active_trends: number;
    patterns_known: number;
  };
  progress: {
    evaluations: { current: number; target: number; percent: number };
    accuracy: { current: number; target: number; percent: number };
    trends: { current: number; target: number; percent: number };
    patterns: { current: number; target: number; percent: number };
  };
  specializations: string[];
  last_evaluation: string | null;
  last_trend_research: string | null;
  evolved_at: string | null;
}

export interface VisualEvaluation {
  id: string;
  project_url: string;
  screenshot_urls: string[];
  overall_score: number;
  grade: string;
  layout_score: { score: number; notes: string };
  color_score: { score: number; notes: string };
  typography_score: { score: number; notes: string };
  polish_score: { score: number; notes: string };
  media_score: { score: number; notes: string };
  ux_score: { score: number; notes: string };
  strengths: string[];
  improvements: string[];
  quick_wins: string[];
  awwwards_ready: boolean;
  jade_commentary?: string;
  comparison_note?: string;
  feedback_agreement: boolean | null;
  created_at: string;
}

export interface DesignTrend {
  id: string;
  source_name: string;
  trend_category: string;
  trend_name: string;
  trend_description: string;
  popularity_score: number;
  is_active: boolean;
  discovered_at: string;
}

export interface DesignPattern {
  id: string;
  pattern_type: 'good_design' | 'bad_design' | 'neutral';
  pattern_category: string;
  pattern_name: string;
  pattern_description: string;
  confidence: number;
  examples_seen: number;
}

export const JADE_STAGES = {
  critic_novice: { label: 'Critic Novice', icon: '🎨', color: 'bg-blue-500' },
  critic_advanced: { label: 'Critic Advanced', icon: '✨', color: 'bg-purple-500' },
  critic_expert: { label: 'Critic Expert', icon: '🌟', color: 'bg-amber-500' },
  design_director: { label: 'Design Director', icon: '👑', color: 'bg-gradient-to-r from-amber-500 to-pink-500' }
};

export function useJade() {
  const [loading, setLoading] = useState(false);
  const [status, setStatus] = useState<JadeStatus | null>(null);
  const [evaluations, setEvaluations] = useState<VisualEvaluation[]>([]);
  const [trends, setTrends] = useState<DesignTrend[]>([]);
  const [patterns, setPatterns] = useState<DesignPattern[]>([]);

  const fetchStatus = useCallback(async () => {
    setLoading(true);
    try {
      const { data, error } = await supabase.functions.invoke('jade-evaluator', {
        body: { action: 'get_status' }
      });

      if (error) throw error;
      setStatus(data);
      return data;
    } catch (err) {
      console.error('[Jade] Status error:', err);
      toast.error('Failed to fetch Jade status');
      return null;
    } finally {
      setLoading(false);
    }
  }, []);

  const evaluateProject = useCallback(async (projectUrl: string) => {
    setLoading(true);
    try {
      toast.info('Jade is analyzing the design...', { duration: 10000 });
      
      const { data, error } = await supabase.functions.invoke('jade-evaluator', {
        body: { action: 'evaluate_project', projectUrl }
      });

      if (error) throw error;
      
      if (data?.success) {
        toast.success(`Evaluation complete! Grade: ${data.evaluation.grade}`);
        // Refresh evaluations
        await fetchEvaluations();
        return data.evaluation;
      } else {
        throw new Error(data?.error || 'Evaluation failed');
      }
    } catch (err) {
      console.error('[Jade] Evaluation error:', err);
      toast.error('Failed to evaluate project');
      return null;
    } finally {
      setLoading(false);
    }
  }, []);

  const evaluateScreenshot = useCallback(async (screenshotUrl: string, projectUrl?: string) => {
    setLoading(true);
    try {
      toast.info('Jade is analyzing the screenshot...');
      
      const { data, error } = await supabase.functions.invoke('jade-evaluator', {
        body: { action: 'evaluate_screenshot', screenshotUrl, projectUrl }
      });

      if (error) throw error;
      
      if (data?.success) {
        toast.success(`Evaluation complete! Grade: ${data.evaluation.grade}`);
        return data.evaluation;
      } else {
        throw new Error(data?.error || 'Evaluation failed');
      }
    } catch (err) {
      console.error('[Jade] Screenshot eval error:', err);
      toast.error('Failed to evaluate screenshot');
      return null;
    } finally {
      setLoading(false);
    }
  }, []);

  const researchTrends = useCallback(async (sources?: string[]) => {
    setLoading(true);
    try {
      toast.info('Jade is researching design trends...', { duration: 15000 });
      
      const { data, error } = await supabase.functions.invoke('jade-evaluator', {
        body: { action: 'research_trends', sources }
      });

      if (error) throw error;
      
      if (data?.success) {
        toast.success(`Discovered ${data.trends_discovered} trends!`);
        await fetchTrends();
        return data;
      } else {
        throw new Error(data?.error || 'Research failed');
      }
    } catch (err) {
      console.error('[Jade] Trend research error:', err);
      toast.error('Failed to research trends');
      return null;
    } finally {
      setLoading(false);
    }
  }, []);

  const submitFeedback = useCallback(async (evaluationId: string, agrees: boolean, comment?: string) => {
    try {
      const { data, error } = await supabase.functions.invoke('jade-evaluator', {
        body: { 
          action: 'submit_feedback', 
          evaluationId, 
          feedback: { agrees, comment } 
        }
      });

      if (error) throw error;
      
      toast.success(agrees ? 'Thanks! Jade learned from your agreement.' : 'Thanks! Jade will improve.');
      return data;
    } catch (err) {
      console.error('[Jade] Feedback error:', err);
      toast.error('Failed to submit feedback');
      return null;
    }
  }, []);

  const fetchEvaluations = useCallback(async (limit = 20) => {
    try {
      const { data, error } = await supabase.functions.invoke('jade-evaluator', {
        body: { action: 'get_evaluations', limit }
      });

      if (error) throw error;
      setEvaluations(data?.evaluations || []);
      return data?.evaluations || [];
    } catch (err) {
      console.error('[Jade] Fetch evaluations error:', err);
      return [];
    }
  }, []);

  const fetchTrends = useCallback(async (limit = 50) => {
    try {
      const { data, error } = await supabase.functions.invoke('jade-evaluator', {
        body: { action: 'get_trends', limit }
      });

      if (error) throw error;
      setTrends(data?.trends || []);
      return data?.trends || [];
    } catch (err) {
      console.error('[Jade] Fetch trends error:', err);
      return [];
    }
  }, []);

  const fetchPatterns = useCallback(async () => {
    try {
      const { data, error } = await supabase.functions.invoke('jade-evaluator', {
        body: { action: 'get_patterns' }
      });

      if (error) throw error;
      setPatterns(data?.patterns || []);
      return data;
    } catch (err) {
      console.error('[Jade] Fetch patterns error:', err);
      return null;
    }
  }, []);

  const checkEvolution = useCallback(async () => {
    try {
      const { data, error } = await supabase.functions.invoke('jade-evaluator', {
        body: { action: 'run_evolution_check' }
      });

      if (error) throw error;
      
      if (data?.evolved) {
        toast.success(`🎉 Jade evolved to ${data.new_stage}!`);
        await fetchStatus();
      }
      
      return data;
    } catch (err) {
      console.error('[Jade] Evolution check error:', err);
      return null;
    }
  }, [fetchStatus]);

  return {
    loading,
    status,
    evaluations,
    trends,
    patterns,
    fetchStatus,
    evaluateProject,
    evaluateScreenshot,
    researchTrends,
    submitFeedback,
    fetchEvaluations,
    fetchTrends,
    fetchPatterns,
    checkEvolution
  };
}
