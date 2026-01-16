import { useState, useEffect, useCallback } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/contexts/AuthContext';
import { formatDistanceToNow } from 'date-fns';

export interface GrokObservation {
  id: string;
  observation_type: 'issue' | 'completion' | 'suggestion' | 'change' | 'security' | 'performance';
  priority: number;
  title: string;
  description: string | null;
  context: Record<string, unknown>;
  surfaced: boolean;
  acknowledged: boolean;
  created_at: string;
}

export interface GrokPresenceState {
  id: string;
  user_id: string;
  last_seen_at: string | null;
  current_room: string | null;
  session_duration_minutes: number;
  pending_observations: GrokObservation[];
  unresolved_issues: unknown[];
  completed_tasks: string[];
  last_conversation_topic: string | null;
  conversation_mood: 'neutral' | 'focused' | 'casual' | 'urgent' | 'celebratory';
  nickname: string | null;
  greeting_style: 'friendly' | 'professional' | 'casual' | 'minimal';
  created_at: string;
  updated_at: string;
}

export interface WelcomeContext {
  isFirstVisit: boolean;
  timeSinceLastVisit: string;
  pendingObservations: GrokObservation[];
  unresolvedIssues: number;
  completedTasks: string[];
  conversationMood: GrokPresenceState['conversation_mood'];
  greetingMessage: string;
  userName: string | null;
  nickname: string | null;
  timeOfDay: 'morning' | 'afternoon' | 'evening' | 'night';
}

function getTimeOfDay(): 'morning' | 'afternoon' | 'evening' | 'night' {
  const hour = new Date().getHours();
  if (hour >= 5 && hour < 12) return 'morning';
  if (hour >= 12 && hour < 17) return 'afternoon';
  if (hour >= 17 && hour < 21) return 'evening';
  return 'night';
}

function generateGreeting(context: {
  userName: string | null;
  nickname: string | null;
  greetingStyle: GrokPresenceState['greeting_style'];
  timeOfDay: 'morning' | 'afternoon' | 'evening' | 'night';
  timeSinceLastVisit: number; // minutes
  pendingObservations: GrokObservation[];
  unresolvedIssues: number;
  completedTasks: string[];
}): string {
  const name = context.nickname || context.userName || '';
  const timeGreetings = {
    morning: 'Good morning',
    afternoon: 'Good afternoon',
    evening: 'Good evening',
    night: 'Hey there, night owl'
  };
  
  const greeting = timeGreetings[context.timeOfDay];
  const nameStr = name ? `, ${name}` : '';
  
  // Quick return (< 5 minutes)
  if (context.timeSinceLastVisit < 5) {
    return `Back already${nameStr}? 😊 Let's keep building!`;
  }
  
  // Recent return (< 1 hour)
  if (context.timeSinceLastVisit < 60) {
    if (context.pendingObservations.length > 0) {
      return `${greeting}${nameStr}! 👋 A few things happened while you stepped away.`;
    }
    return `${greeting}${nameStr}! 👋 Ready to continue where we left off?`;
  }
  
  // Same day (< 8 hours)
  if (context.timeSinceLastVisit < 480) {
    if (context.unresolvedIssues > 0) {
      return `${greeting}${nameStr}! 🚨 Glad you're here - there's something that needs attention.`;
    }
    if (context.completedTasks.length > 0) {
      return `${greeting}${nameStr}! 🎉 Great news - some tasks completed while you were away!`;
    }
    return `${greeting}${nameStr}! ✨ Everything's running smoothly. What shall we work on?`;
  }
  
  // Been away a while
  if (context.pendingObservations.length > 0) {
    const issues = context.pendingObservations.filter(o => o.observation_type === 'issue').length;
    if (issues > 0) {
      return `Welcome back${nameStr}! 👋 I've been keeping watch - there are ${issues} thing${issues > 1 ? 's' : ''} to review.`;
    }
    return `Welcome back${nameStr}! 👋 I've been busy - let me catch you up on what happened.`;
  }
  
  return `${greeting}${nameStr}! 🚀 The Control Room is ready. What would you like to build?`;
}

export function useGrokPresence(room: string = 'control-room') {
  const { user } = useAuth();
  const [presenceState, setPresenceState] = useState<GrokPresenceState | null>(null);
  const [observations, setObservations] = useState<GrokObservation[]>([]);
  const [loading, setLoading] = useState(true);
  const [welcomeContext, setWelcomeContext] = useState<WelcomeContext | null>(null);

  // Load presence state
  const loadPresenceState = useCallback(async () => {
    if (!user?.id) return null;

    try {
      const { data, error } = await supabase
        .from('grok_presence_state')
        .select('*')
        .eq('user_id', user.id)
        .single();

      if (error && error.code !== 'PGRST116') {
        console.error('Error loading presence state:', error);
        return null;
      }

      if (!data) return null;

      // Transform the data to match our interface
      return {
        ...data,
        pending_observations: (data.pending_observations || []) as unknown as GrokObservation[],
        unresolved_issues: (data.unresolved_issues || []) as unknown[],
        completed_tasks: (data.completed_tasks || []) as unknown as string[],
        conversation_mood: (data.conversation_mood || 'neutral') as GrokPresenceState['conversation_mood'],
        greeting_style: (data.greeting_style || 'friendly') as GrokPresenceState['greeting_style'],
      } as GrokPresenceState;
    } catch (err) {
      console.error('Failed to load presence state:', err);
      return null;
    }
  }, [user?.id]);

  // Load observations
  const loadObservations = useCallback(async () => {
    if (!user?.id) return [];

    try {
      const { data, error } = await supabase
        .from('grok_observations')
        .select('*')
        .eq('user_id', user.id)
        .eq('surfaced', false)
        .order('priority', { ascending: false })
        .order('created_at', { ascending: false })
        .limit(10);

      if (error) {
        console.error('Error loading observations:', error);
        return [];
      }

      return (data || []) as GrokObservation[];
    } catch (err) {
      console.error('Failed to load observations:', err);
      return [];
    }
  }, [user?.id]);

  // Record entry to room
  const recordEntry = useCallback(async () => {
    if (!user?.id) return;

    const now = new Date().toISOString();
    
    try {
      // Try to update existing record
      const { data: existing } = await supabase
        .from('grok_presence_state')
        .select('id, last_seen_at')
        .eq('user_id', user.id)
        .single();

      if (existing) {
        await supabase
          .from('grok_presence_state')
          .update({
            current_room: room,
            last_seen_at: now,
          })
          .eq('user_id', user.id);
      } else {
        // Create new record
        await supabase
          .from('grok_presence_state')
          .insert({
            user_id: user.id,
            current_room: room,
            last_seen_at: now,
          });
      }
    } catch (err) {
      console.error('Failed to record entry:', err);
    }
  }, [user?.id, room]);

  // Record exit from room
  const recordExit = useCallback(async () => {
    if (!user?.id) return;

    try {
      await supabase
        .from('grok_presence_state')
        .update({
          current_room: null,
          last_seen_at: new Date().toISOString(),
        })
        .eq('user_id', user.id);
    } catch (err) {
      console.error('Failed to record exit:', err);
    }
  }, [user?.id]);

  // Add observation
  const addObservation = useCallback(async (observation: {
    type: GrokObservation['observation_type'];
    priority?: number;
    title: string;
    description?: string;
    context?: Record<string, unknown>;
  }) => {
    if (!user?.id) return;

    try {
      await supabase
        .from('grok_observations')
        .insert([{
          user_id: user.id,
          observation_type: observation.type,
          priority: observation.priority || 5,
          title: observation.title,
          description: observation.description,
          context: (observation.context || {}) as Record<string, never>,
        }]);
    } catch (err) {
      console.error('Failed to add observation:', err);
    }
  }, [user?.id]);

  // Acknowledge observation
  const acknowledgeObservation = useCallback(async (observationId: string) => {
    try {
      await supabase
        .from('grok_observations')
        .update({
          surfaced: true,
          surfaced_at: new Date().toISOString(),
          acknowledged: true,
        })
        .eq('id', observationId);

      setObservations(prev => prev.filter(o => o.id !== observationId));
    } catch (err) {
      console.error('Failed to acknowledge observation:', err);
    }
  }, []);

  // Mark all observations as surfaced
  const markObservationsSurfaced = useCallback(async () => {
    if (!user?.id || observations.length === 0) return;

    try {
      const ids = observations.map(o => o.id);
      await supabase
        .from('grok_observations')
        .update({
          surfaced: true,
          surfaced_at: new Date().toISOString(),
        })
        .in('id', ids);
    } catch (err) {
      console.error('Failed to mark observations surfaced:', err);
    }
  }, [user?.id, observations]);

  // Update greeting style
  const updateGreetingStyle = useCallback(async (style: GrokPresenceState['greeting_style']) => {
    if (!user?.id) return;

    try {
      await supabase
        .from('grok_presence_state')
        .update({ greeting_style: style })
        .eq('user_id', user.id);

      setPresenceState(prev => prev ? { ...prev, greeting_style: style } : null);
    } catch (err) {
      console.error('Failed to update greeting style:', err);
    }
  }, [user?.id]);

  // Update nickname
  const updateNickname = useCallback(async (nickname: string | null) => {
    if (!user?.id) return;

    try {
      await supabase
        .from('grok_presence_state')
        .update({ nickname })
        .eq('user_id', user.id);

      setPresenceState(prev => prev ? { ...prev, nickname } : null);
    } catch (err) {
      console.error('Failed to update nickname:', err);
    }
  }, [user?.id]);

  // Initialize on mount
  useEffect(() => {
    if (!user?.id) {
      setLoading(false);
      return;
    }

    const initialize = async () => {
      setLoading(true);
      
      const [state, obs] = await Promise.all([
        loadPresenceState(),
        loadObservations(),
      ]);

      setPresenceState(state);
      setObservations(obs);

      // Calculate welcome context
      const timeOfDay = getTimeOfDay();
      const lastSeen = state?.last_seen_at ? new Date(state.last_seen_at) : null;
      const minutesSinceLastVisit = lastSeen
        ? Math.floor((Date.now() - lastSeen.getTime()) / (1000 * 60))
        : Infinity;

      const issues = obs.filter(o => o.observation_type === 'issue');
      
      const greetingMessage = generateGreeting({
        userName: user?.email?.split('@')[0] || null,
        nickname: state?.nickname || null,
        greetingStyle: state?.greeting_style || 'friendly',
        timeOfDay,
        timeSinceLastVisit: minutesSinceLastVisit,
        pendingObservations: obs,
        unresolvedIssues: issues.length,
        completedTasks: (state?.completed_tasks || []) as string[],
      });

      setWelcomeContext({
        isFirstVisit: !state,
        timeSinceLastVisit: lastSeen
          ? formatDistanceToNow(lastSeen, { addSuffix: true })
          : 'first visit',
        pendingObservations: obs,
        unresolvedIssues: issues.length,
        completedTasks: (state?.completed_tasks || []) as string[],
        conversationMood: state?.conversation_mood || 'neutral',
        greetingMessage,
        userName: user?.email?.split('@')[0] || null,
        nickname: state?.nickname || null,
        timeOfDay,
      });

      // Record entry
      await recordEntry();

      setLoading(false);
    };

    initialize();

    // Handle actual tab close/navigation away from site
    const handleBeforeUnload = () => {
      if (user?.id) {
        // Use fetch with keepalive for reliable cleanup on tab close
        fetch(`${import.meta.env.VITE_SUPABASE_URL}/rest/v1/grok_presence_state?user_id=eq.${user.id}`, {
          method: 'PATCH',
          headers: {
            'Content-Type': 'application/json',
            'apikey': import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY,
            'Authorization': `Bearer ${import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY}`,
          },
          body: JSON.stringify({ 
            current_room: null,
            last_seen_at: new Date().toISOString()
          }),
          keepalive: true,
        });
      }
    };

    const handlePageHide = (event: PageTransitionEvent) => {
      if (event.persisted) return; // Page is being cached, not truly closing
      handleBeforeUnload();
    };

    window.addEventListener('beforeunload', handleBeforeUnload);
    window.addEventListener('pagehide', handlePageHide);

    // NO cleanup on unmount - only on actual tab close via event listeners above
    return () => {
      window.removeEventListener('beforeunload', handleBeforeUnload);
      window.removeEventListener('pagehide', handlePageHide);
    };
  }, [user?.id, loadPresenceState, loadObservations, recordEntry]);

  return {
    presenceState,
    observations,
    welcomeContext,
    loading,
    addObservation,
    acknowledgeObservation,
    markObservationsSurfaced,
    updateGreetingStyle,
    updateNickname,
    recordEntry,
    recordExit,
  };
}
