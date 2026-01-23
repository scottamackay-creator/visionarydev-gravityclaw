import { useState, useEffect, useCallback, useMemo, useRef } from 'react';
import { useAuth } from '@/contexts/AuthContext';
import { supabase } from '@/integrations/supabase/client';
import type { RealtimeChannel } from '@supabase/supabase-js';

// Debounce helper
function debounce<T extends (...args: unknown[]) => void>(fn: T, ms: number): T {
  let timeoutId: NodeJS.Timeout | null = null;
  return ((...args: unknown[]) => {
    if (timeoutId) clearTimeout(timeoutId);
    timeoutId = setTimeout(() => fn(...args), ms);
  }) as T;
}

export interface ActiveSession {
  id: string;
  session_id: string;
  device_name: string | null;
  device_type: string | null;
  ip_address: string | null;
  workspace_mode: string | null;
  current_route: string | null;
  last_activity: string;
  created_at: string;
  is_current: boolean;
}

interface SessionLimit {
  max_sessions: number;
  warn_on_exceed: boolean;
}

interface UseSessionTrackerReturn {
  mySessions: ActiveSession[];
  sessionCount: number;
  maxSessions: number;
  isOverLimit: boolean;
  showWarning: boolean;
  isAdmin: boolean;
  currentWorkspaceMode: string;
  loading: boolean;
  currentSessionId: string | null;
  setWorkspaceMode: (mode: string) => Promise<void>;
  signOutSession: (sessionId: string) => Promise<void>;
  signOutOtherSessions: () => Promise<void>;
  signOutEverywhere: () => Promise<void>;
  dismissWarning: () => void;
  refreshSessions: () => Promise<void>;
}

function getDeviceInfo(): { name: string; type: string } {
  const ua = navigator.userAgent;
  let name = 'Unknown Device';
  let type = 'desktop';

  // Detect browser
  if (ua.includes('Chrome')) name = 'Chrome';
  else if (ua.includes('Firefox')) name = 'Firefox';
  else if (ua.includes('Safari')) name = 'Safari';
  else if (ua.includes('Edge')) name = 'Edge';

  // Detect OS
  if (ua.includes('Windows')) name += ' on Windows';
  else if (ua.includes('Mac')) name += ' on Mac';
  else if (ua.includes('Linux')) name += ' on Linux';
  else if (ua.includes('Android')) {
    name += ' on Android';
    type = ua.includes('Mobile') ? 'mobile' : 'tablet';
  } else if (ua.includes('iPhone')) {
    name += ' on iPhone';
    type = 'mobile';
  } else if (ua.includes('iPad')) {
    name += ' on iPad';
    type = 'tablet';
  }

  return { name, type };
}

function generateSessionFingerprint(accessToken: string | undefined): string {
  const tokenPart = accessToken?.slice(-12) || 'unknown';
  const timestamp = Date.now().toString(36);
  return `${tokenPart}-${timestamp}`;
}

export function useSessionTracker(): UseSessionTrackerReturn {
  const { user, session, isAdmin } = useAuth();
  const [mySessions, setMySessions] = useState<ActiveSession[]>([]);
  const [sessionLimit, setSessionLimit] = useState<SessionLimit>({ max_sessions: 2, warn_on_exceed: true });
  const [showWarning, setShowWarning] = useState(false);
  const [currentWorkspaceMode, setCurrentWorkspaceMode] = useState('primary');
  const [loading, setLoading] = useState(true);
  
  const channelRef = useRef<RealtimeChannel | null>(null);
  const heartbeatRef = useRef<NodeJS.Timeout | null>(null);
  const currentSessionId = useRef<string | null>(null);

  // Generate unique session ID for this browser session
  const sessionFingerprint = useMemo(() => {
    if (!session?.access_token) return null;
    // Use sessionStorage to persist across page reloads but not new tabs
    const stored = sessionStorage.getItem('session_fingerprint');
    if (stored) return stored;
    const newFingerprint = generateSessionFingerprint(session.access_token);
    sessionStorage.setItem('session_fingerprint', newFingerprint);
    return newFingerprint;
  }, [session?.access_token]);

  // Fetch session limit for current user
  const fetchSessionLimit = useCallback(async () => {
    if (!user) return;
    
    try {
      const { data, error } = await supabase.rpc('get_session_limit', { _user_id: user.id });
      if (!error && data && data.length > 0) {
        setSessionLimit({
          max_sessions: data[0].max_sessions,
          warn_on_exceed: data[0].warn_on_exceed
        });
      }
    } catch (err) {
      console.error('Error fetching session limit:', err);
    }
  }, [user]);

  // Fetch all active sessions for current user
  const fetchSessions = useCallback(async () => {
    if (!user) return;
    
    try {
      const { data, error } = await supabase
        .from('active_sessions')
        .select('*')
        .eq('user_id', user.id)
        .order('last_activity', { ascending: false });

      if (!error && data) {
        const sessionsWithCurrent = data.map(s => ({
          ...s,
          is_current: s.session_id === currentSessionId.current
        }));
        setMySessions(sessionsWithCurrent);
        
        // Check if over limit
        if (sessionsWithCurrent.length > sessionLimit.max_sessions && sessionLimit.warn_on_exceed) {
          setShowWarning(true);
        }
      }
    } catch (err) {
      console.error('Error fetching sessions:', err);
    } finally {
      setLoading(false);
    }
  }, [user, sessionLimit]);

  // Register or update current session
  const registerSession = useCallback(async () => {
    if (!user || !sessionFingerprint) return;
    
    const deviceInfo = getDeviceInfo();
    currentSessionId.current = sessionFingerprint;

    try {
      // First, register/update in known_devices (permanent storage)
      // Using type assertion since table was just created
      await (supabase as unknown as { from: (table: string) => { upsert: (data: unknown, options: { onConflict: string }) => Promise<{ error: unknown }> } })
        .from('known_devices')
        .upsert({
          user_id: user.id,
          device_fingerprint: sessionFingerprint,
          device_name: deviceInfo.name,
          device_type: deviceInfo.type,
          last_seen: new Date().toISOString(),
        }, {
          onConflict: 'device_fingerprint'
        });

      // Then, register in active_sessions (for live tracking)
      const { error } = await supabase
        .from('active_sessions')
        .upsert({
          user_id: user.id,
          session_id: sessionFingerprint,
          device_name: deviceInfo.name,
          device_type: deviceInfo.type,
          workspace_mode: currentWorkspaceMode,
          last_activity: new Date().toISOString(),
        }, {
          onConflict: 'session_id'
        });

      if (error) {
        console.error('Error registering session:', error);
      } else {
        await fetchSessions();
      }
    } catch (err) {
      console.error('Error in registerSession:', err);
    }
  }, [user, sessionFingerprint, currentWorkspaceMode, fetchSessions]);

  // Update last activity (heartbeat) - now every 30 seconds for more responsive tracking
  const updateActivity = useCallback(async () => {
    if (!user || !currentSessionId.current) return;
    
    try {
      // Update active_sessions
      await supabase
        .from('active_sessions')
        .update({ last_activity: new Date().toISOString() })
        .eq('session_id', currentSessionId.current);

      // Also update last_seen on known_devices
      await (supabase as unknown as { from: (table: string) => { update: (data: unknown) => { eq: (col: string, val: string) => Promise<unknown> } } })
        .from('known_devices')
        .update({ last_seen: new Date().toISOString() })
        .eq('device_fingerprint', currentSessionId.current);
    } catch (err) {
      console.error('Error updating activity:', err);
    }
  }, [user]);

  // Get current session ID for external use
  const getCurrentSessionId = useCallback(() => currentSessionId.current, []);

  // Set workspace mode
  const setWorkspaceMode = useCallback(async (mode: string) => {
    if (!currentSessionId.current) return;
    
    setCurrentWorkspaceMode(mode);
    
    try {
      await supabase
        .from('active_sessions')
        .update({ workspace_mode: mode })
        .eq('session_id', currentSessionId.current);
    } catch (err) {
      console.error('Error updating workspace mode:', err);
    }
  }, []);

  // Sign out a specific session
  const signOutSession = useCallback(async (sessionId: string) => {
    try {
      await supabase
        .from('active_sessions')
        .delete()
        .eq('session_id', sessionId);
      
      await fetchSessions();
    } catch (err) {
      console.error('Error signing out session:', err);
    }
  }, [fetchSessions]);

  // Sign out all other sessions
  const signOutOtherSessions = useCallback(async () => {
    if (!user || !currentSessionId.current) return;
    
    try {
      await supabase
        .from('active_sessions')
        .delete()
        .eq('user_id', user.id)
        .neq('session_id', currentSessionId.current);
      
      setShowWarning(false);
      await fetchSessions();
    } catch (err) {
      console.error('Error signing out other sessions:', err);
    }
  }, [user, fetchSessions]);

  // Sign out everywhere (including current)
  const signOutEverywhere = useCallback(async () => {
    if (!user) return;
    
    try {
      await supabase
        .from('active_sessions')
        .delete()
        .eq('user_id', user.id);
      
      // Sign out from Supabase auth
      await supabase.auth.signOut();
    } catch (err) {
      console.error('Error signing out everywhere:', err);
    }
  }, [user]);

  // Track previous sessions to prevent unnecessary re-renders
  const prevSessionsRef = useRef<ActiveSession[]>([]);

  // Check if sessions have meaningfully changed (ignore heartbeat-only updates)
  const hasSessionsChanged = useCallback((newSessions: ActiveSession[], oldSessions: ActiveSession[]) => {
    // Different count = definitely changed
    if (newSessions.length !== oldSessions.length) return true;
    
    // Check for new/removed sessions or significant field changes
    for (const newSession of newSessions) {
      const oldSession = oldSessions.find(s => s.session_id === newSession.session_id);
      if (!oldSession) return true; // New session appeared
      
      // Check if anything OTHER than last_activity changed
      if (
        oldSession.device_name !== newSession.device_name ||
        oldSession.device_type !== newSession.device_type ||
        oldSession.workspace_mode !== newSession.workspace_mode ||
        oldSession.current_route !== newSession.current_route
      ) {
        return true;
      }
    }
    
    return false;
  }, []);

  // Smart fetch that only updates state when meaningful changes occur
  const smartFetchSessions = useCallback(async () => {
    if (!user) return;
    
    try {
      const { data, error } = await supabase
        .from('active_sessions')
        .select('*')
        .eq('user_id', user.id)
        .order('last_activity', { ascending: false });

      if (!error && data) {
        const sessionsWithCurrent = data.map(s => ({
          ...s,
          is_current: s.session_id === currentSessionId.current
        }));
        
        // Only update state if meaningful changes occurred
        if (hasSessionsChanged(sessionsWithCurrent, prevSessionsRef.current)) {
          prevSessionsRef.current = sessionsWithCurrent;
          setMySessions(sessionsWithCurrent);
          
          // Check if over limit
          if (sessionsWithCurrent.length > sessionLimit.max_sessions && sessionLimit.warn_on_exceed) {
            setShowWarning(true);
          }
        }
      }
    } catch (err) {
      console.error('Error fetching sessions:', err);
    } finally {
      setLoading(false);
    }
  }, [user, sessionLimit, hasSessionsChanged]);

  // Debounced fetch to prevent rapid re-renders from realtime events
  const debouncedSmartFetch = useMemo(
    () => debounce(() => smartFetchSessions(), 1000),
    [smartFetchSessions]
  );

  // Initialize session tracking
  useEffect(() => {
    if (!user || !sessionFingerprint) {
      setLoading(false);
      return;
    }

    fetchSessionLimit();
    registerSession();

    // Set up heartbeat (every 120 seconds) - only when tab is visible
    heartbeatRef.current = setInterval(() => {
      if (document.visibilityState === 'visible') {
        updateActivity();
      }
    }, 120000);

    // Subscribe to realtime changes - only for INSERT and DELETE events
    // Ignore UPDATE events since those are mostly heartbeats
    channelRef.current = supabase
      .channel(`sessions:${user.id}`)
      .on(
        'postgres_changes',
        {
          event: 'INSERT',
          schema: 'public',
          table: 'active_sessions',
          filter: `user_id=eq.${user.id}`
        },
        () => {
          // New device connected - fetch immediately
          smartFetchSessions();
        }
      )
      .on(
        'postgres_changes',
        {
          event: 'DELETE',
          schema: 'public',
          table: 'active_sessions',
          filter: `user_id=eq.${user.id}`
        },
        () => {
          // Device disconnected - fetch immediately
          smartFetchSessions();
        }
      )
      .on(
        'postgres_changes',
        {
          event: 'UPDATE',
          schema: 'public',
          table: 'active_sessions',
          filter: `user_id=eq.${user.id}`
        },
        () => {
          // Heartbeat update - debounced smart fetch (will skip if only last_activity changed)
          debouncedSmartFetch();
        }
      )
      .subscribe();

    // Only cleanup on actual tab close (beforeunload + pagehide for mobile)
    const handleTabClose = () => {
      if (currentSessionId.current) {
        const sessionId = currentSessionId.current;
        
        // Update last_seen on known_devices
        const deviceUrl = `${import.meta.env.VITE_SUPABASE_URL}/rest/v1/known_devices?device_fingerprint=eq.${sessionId}`;
        fetch(deviceUrl, {
          method: 'PATCH',
          headers: {
            'apikey': import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY,
            'Authorization': `Bearer ${import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY}`,
            'Content-Type': 'application/json',
            'Prefer': 'return=minimal',
          },
          body: JSON.stringify({ last_seen: new Date().toISOString() }),
          keepalive: true,
        }).catch(() => {});

        // Delete from active_sessions (marks as offline)
        const sessionUrl = `${import.meta.env.VITE_SUPABASE_URL}/rest/v1/active_sessions?session_id=eq.${sessionId}`;
        fetch(sessionUrl, {
          method: 'DELETE',
          headers: {
            'apikey': import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY,
            'Authorization': `Bearer ${import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY}`,
          },
          keepalive: true,
        }).catch(() => {});
      }
    };

    window.addEventListener('beforeunload', handleTabClose);
    window.addEventListener('pagehide', handleTabClose);

    // Cleanup on unmount - DO NOT delete session, only clean up listeners
    return () => {
      window.removeEventListener('beforeunload', handleTabClose);
      window.removeEventListener('pagehide', handleTabClose);
      if (heartbeatRef.current) {
        clearInterval(heartbeatRef.current);
      }
      if (channelRef.current) {
        supabase.removeChannel(channelRef.current);
      }
      // NOTE: We intentionally do NOT delete the session on unmount
      // Session is only removed on actual tab close (beforeunload/pagehide)
      // This prevents flickering when navigating between routes
    };
  }, [user, sessionFingerprint, fetchSessionLimit, registerSession, updateActivity, smartFetchSessions, debouncedSmartFetch]);

  // Handle page visibility changes
  useEffect(() => {
    const handleVisibilityChange = () => {
      if (document.visibilityState === 'visible') {
        updateActivity();
      }
    };

    document.addEventListener('visibilitychange', handleVisibilityChange);
    return () => {
      document.removeEventListener('visibilitychange', handleVisibilityChange);
    };
  }, [updateActivity]);

  return {
    mySessions,
    sessionCount: mySessions.length,
    maxSessions: sessionLimit.max_sessions,
    isOverLimit: mySessions.length > sessionLimit.max_sessions,
    showWarning: showWarning && sessionLimit.warn_on_exceed,
    isAdmin: isAdmin ?? false,
    currentWorkspaceMode,
    loading,
    currentSessionId: getCurrentSessionId(),
    setWorkspaceMode,
    signOutSession,
    signOutOtherSessions,
    signOutEverywhere,
    dismissWarning: () => setShowWarning(false),
    refreshSessions: fetchSessions
  };
}
