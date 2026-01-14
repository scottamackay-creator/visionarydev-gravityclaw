import { useCallback, useRef, useEffect } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/contexts/AuthContext';

interface FeedbackContext {
  sessionId?: string;
  messageId?: string;
  generatedHtml?: string;
  promptCategory?: string;
}

export function useGrokFeedback() {
  const { user } = useAuth();
  const interactionStartTime = useRef<number>(Date.now());
  const lastGenerationTime = useRef<number | null>(null);
  const feedbackSent = useRef<Set<string>>(new Set());

  // Reset timer when component mounts
  useEffect(() => {
    interactionStartTime.current = Date.now();
  }, []);

  // Track when a generation is completed
  const trackGeneration = useCallback((context: FeedbackContext) => {
    lastGenerationTime.current = Date.now();
    
    // Auto-track if user stays on page for 30+ seconds after generation
    const timeoutId = setTimeout(async () => {
      if (
        user &&
        context.sessionId &&
        !feedbackSent.current.has(context.messageId || 'default')
      ) {
        await trackImplicitAcceptance(context);
      }
    }, 30000);

    return () => clearTimeout(timeoutId);
  }, [user]);

  // Track implicit acceptance (user stayed on page, no complaints)
  const trackImplicitAcceptance = useCallback(async (context: FeedbackContext) => {
    if (!user || !context.sessionId) return;

    const feedbackKey = context.messageId || context.sessionId;
    if (feedbackSent.current.has(feedbackKey)) return;

    try {
      await supabase.from('grok_user_feedback').insert({
        user_id: user.id,
        session_id: context.sessionId,
        message_id: context.messageId,
        feedback_type: 'implicit_acceptance',
        rating: 4,
        context: {
          time_on_page_seconds: Math.round((Date.now() - interactionStartTime.current) / 1000),
          category: context.promptCategory,
        },
      });

      // Also log as learning signal
      await supabase.from('grok_learning_signals').insert({
        source_user_id: user.id,
        signal_type: 'acceptance',
        outcome_positive: true,
        prompt_category: context.promptCategory,
        time_to_satisfaction: Math.round((Date.now() - (lastGenerationTime.current || Date.now())) / 1000),
      });

      feedbackSent.current.add(feedbackKey);
    } catch (error) {
      console.error('Failed to track implicit acceptance:', error);
    }
  }, [user]);

  // Track explicit positive feedback
  const trackPositiveFeedback = useCallback(async (
    context: FeedbackContext,
    rating = 5,
    comment?: string
  ) => {
    if (!user) return;

    try {
      await supabase.from('grok_user_feedback').insert({
        user_id: user.id,
        session_id: context.sessionId,
        message_id: context.messageId,
        feedback_type: 'explicit_positive',
        rating,
        comment,
        context: {
          category: context.promptCategory,
        },
      });

      await supabase.from('grok_learning_signals').insert({
        source_user_id: user.id,
        signal_type: 'acceptance',
        outcome_positive: true,
        prompt_category: context.promptCategory,
        iterations_needed: 1,
      });

      feedbackSent.current.add(context.messageId || context.sessionId || 'default');
    } catch (error) {
      console.error('Failed to track positive feedback:', error);
    }
  }, [user]);

  // Track modification request (user asked for changes)
  const trackModificationRequest = useCallback(async (
    context: FeedbackContext,
    modificationType: string
  ) => {
    if (!user) return;

    try {
      await supabase.from('grok_user_feedback').insert({
        user_id: user.id,
        session_id: context.sessionId,
        message_id: context.messageId,
        feedback_type: 'modification_request',
        context: {
          modification_type: modificationType,
          category: context.promptCategory,
        },
      });

      await supabase.from('grok_learning_signals').insert({
        source_user_id: user.id,
        signal_type: 'modification',
        outcome_positive: null, // Neutral - they liked direction but wanted changes
        modification_type: modificationType,
        prompt_category: context.promptCategory,
      });
    } catch (error) {
      console.error('Failed to track modification request:', error);
    }
  }, [user]);

  // Track rejection (undo, "no", "try again")
  const trackRejection = useCallback(async (
    context: FeedbackContext,
    reason?: string
  ) => {
    if (!user) return;

    try {
      await supabase.from('grok_user_feedback').insert({
        user_id: user.id,
        session_id: context.sessionId,
        message_id: context.messageId,
        feedback_type: 'rejection',
        rating: 1,
        comment: reason,
        context: {
          category: context.promptCategory,
        },
      });

      await supabase.from('grok_learning_signals').insert({
        source_user_id: user.id,
        signal_type: 'rejection',
        outcome_positive: false,
        prompt_category: context.promptCategory,
      });
    } catch (error) {
      console.error('Failed to track rejection:', error);
    }
  }, [user]);

  // Track frustration indicators
  const trackFrustration = useCallback(async (
    context: FeedbackContext,
    indicators: string[]
  ) => {
    if (!user) return;

    try {
      await supabase.from('grok_user_feedback').insert({
        user_id: user.id,
        session_id: context.sessionId,
        feedback_type: 'frustration_detected',
        context: {
          indicators,
          category: context.promptCategory,
        },
      });

      // Get current frustration count and increment
      const { data: profile } = await supabase
        .from('user_grok_profiles')
        .select('frustration_count')
        .eq('user_id', user.id)
        .maybeSingle();

      const currentCount = profile?.frustration_count || 0;

      // Update user profile frustration count
      await supabase
        .from('user_grok_profiles')
        .upsert({
          user_id: user.id,
          frustration_count: currentCount + 1,
          last_frustration_detected_at: new Date().toISOString(),
          updated_at: new Date().toISOString(),
        }, { onConflict: 'user_id' });
    } catch (error) {
      console.error('Failed to track frustration:', error);
    }
  }, [user]);

  return {
    trackGeneration,
    trackImplicitAcceptance,
    trackPositiveFeedback,
    trackModificationRequest,
    trackRejection,
    trackFrustration,
  };
}
