import { useState, useCallback, useEffect } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { useToast } from '@/hooks/use-toast';
import { RealtimeChannel } from '@supabase/supabase-js';

export interface ReviewSession {
  id: string;
  project_id: string;
  project_url?: string;
  project_title?: string;
  trigger_type: string;
  status: string;
  overall_score?: number;
  overall_grade?: string;
  publish_approved: boolean;
  blocking_issues: number;
  warning_issues: number;
  commander_summary?: string;
  eggburt_final_verdict?: string;
  improvement_priorities?: unknown[];
  initiated_by?: string;
  started_at?: string;
  completed_at?: string;
  created_at: string;
  user_bypassed?: boolean;
  bypass_reason?: string;
}

export interface AgentReport {
  id: string;
  session_id: string;
  agent_id: string;
  agent_name: string;
  score?: number;
  grade?: string;
  weight: number;
  weighted_score?: number;
  confidence_score?: number;
  status: string;
  passed?: boolean;
  blocking_issues: unknown[];
  warnings: unknown[];
  suggestions: unknown[];
  quick_wins: unknown[];
  agent_commentary?: string;
  review_duration_ms?: number;
  created_at: string;
  completed_at?: string;
}

export interface ImprovementItem {
  id: string;
  session_id: string;
  report_id?: string;
  agent_id: string;
  severity: string;
  category?: string;
  title: string;
  description?: string;
  suggested_fix?: string;
  auto_fixable: boolean;
  auto_fix_action?: unknown;
  status: string;
  fixed_by?: string;
  fixed_at?: string;
  created_at: string;
}

export interface ReviewBoardState {
  session: ReviewSession | null;
  reports: AgentReport[];
  improvements: ImprovementItem[];
  progress: number;
  completedCount: number;
  totalAgents: number;
  isComplete: boolean;
}

export function useReviewBoard(sessionId?: string) {
  const [loading, setLoading] = useState(false);
  const [state, setState] = useState<ReviewBoardState>({
    session: null,
    reports: [],
    improvements: [],
    progress: 0,
    completedCount: 0,
    totalAgents: 8,
    isComplete: false
  });
  const { toast } = useToast();

  // Fetch session status
  const fetchStatus = useCallback(async (sid: string) => {
    try {
      const { data, error } = await supabase.functions.invoke('review-board', {
        body: { action: 'get_session_status', sessionId: sid }
      });

      if (error) throw error;

      setState({
        session: data.session,
        reports: data.reports || [],
        improvements: data.improvements || [],
        progress: data.progress || 0,
        completedCount: data.completedCount || 0,
        totalAgents: data.totalAgents || 8,
        isComplete: data.isComplete || false
      });

      return data;
    } catch (error) {
      console.error('[ReviewBoard] Error fetching status:', error);
      throw error;
    }
  }, []);

  // Initiate a new review
  const initiateReview = useCallback(async (
    projectId: string,
    projectUrl?: string,
    projectTitle?: string,
    html?: string,
    css?: string,
    js?: string,
    userId?: string
  ) => {
    setLoading(true);
    try {
      const { data, error } = await supabase.functions.invoke('review-board', {
        body: {
          action: 'initiate_review',
          projectId,
          projectUrl,
          projectTitle,
          html,
          css,
          js,
          userId
        }
      });

      if (error) throw error;

      toast({
        title: "Review Started",
        description: "Quality review has been initiated. Our agents are analyzing your project.",
      });

      return data;
    } catch (error) {
      console.error('[ReviewBoard] Error initiating review:', error);
      toast({
        title: "Review Failed",
        description: "Failed to start quality review. Please try again.",
        variant: "destructive"
      });
      throw error;
    } finally {
      setLoading(false);
    }
  }, [toast]);

  // Bypass review (publish anyway)
  const bypassReview = useCallback(async (sid: string, userId?: string, reason?: string) => {
    setLoading(true);
    try {
      const { data, error } = await supabase.functions.invoke('review-board', {
        body: {
          action: 'bypass_review',
          sessionId: sid,
          userId,
          bypassReason: reason
        }
      });

      if (error) throw error;

      toast({
        title: "Review Bypassed",
        description: "You chose to publish anyway. The review results are still available.",
      });

      return data;
    } catch (error) {
      console.error('[ReviewBoard] Error bypassing review:', error);
      throw error;
    } finally {
      setLoading(false);
    }
  }, [toast]);

  // Check publish eligibility
  const checkEligibility = useCallback(async (projectId: string) => {
    try {
      const { data, error } = await supabase.functions.invoke('review-board', {
        body: { action: 'check_publish_eligibility', projectId }
      });

      if (error) throw error;
      return data;
    } catch (error) {
      console.error('[ReviewBoard] Error checking eligibility:', error);
      throw error;
    }
  }, []);

  // Get review history
  const getHistory = useCallback(async (projectId: string) => {
    try {
      const { data, error } = await supabase.functions.invoke('review-board', {
        body: { action: 'get_review_history', projectId }
      });

      if (error) throw error;
      return data.history || [];
    } catch (error) {
      console.error('[ReviewBoard] Error fetching history:', error);
      return [];
    }
  }, []);

  // Subscribe to realtime updates
  useEffect(() => {
    if (!sessionId) return;

    // Initial fetch
    fetchStatus(sessionId);

    // Set up realtime subscription
    const channel: RealtimeChannel = supabase
      .channel(`review-${sessionId}`)
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: 'review_board_agent_reports',
          filter: `session_id=eq.${sessionId}`
        },
        () => {
          fetchStatus(sessionId);
        }
      )
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: 'review_board_sessions',
          filter: `id=eq.${sessionId}`
        },
        () => {
          fetchStatus(sessionId);
        }
      )
      .subscribe();

    // Poll as backup (every 3 seconds while not complete)
    const pollInterval = setInterval(() => {
      if (!state.isComplete) {
        fetchStatus(sessionId);
      }
    }, 3000);

    return () => {
      channel.unsubscribe();
      clearInterval(pollInterval);
    };
  }, [sessionId, fetchStatus, state.isComplete]);

  return {
    loading,
    ...state,
    initiateReview,
    bypassReview,
    checkEligibility,
    getHistory,
    refresh: () => sessionId && fetchStatus(sessionId)
  };
}
