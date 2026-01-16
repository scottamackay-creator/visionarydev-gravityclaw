import { useState, useCallback, useEffect, useRef } from 'react';
import { supabase } from '@/integrations/supabase/client';
import type { Json } from '@/integrations/supabase/types';

interface SessionReplayEvent {
  type: number;
  timestamp: number;
  data: any;
}

interface ConsoleLog {
  level: 'log' | 'warn' | 'error' | 'info' | 'debug';
  message: string;
  timestamp: number;
  stack?: string;
}

interface NetworkRequest {
  method: string;
  url: string;
  status: number;
  timestamp: number;
  duration?: number;
  responseSize?: number;
}

interface SessionReplay {
  id: string;
  userId: string;
  projectId: string;
  events: SessionReplayEvent[];
  consoleLogs: ConsoleLog[];
  networkRequests: NetworkRequest[];
  errors: any[];
  metadata: any;
  durationMs: number;
  createdAt: string;
  endedAt?: string;
}

export function useSessionReplay(projectId: string) {
  const [recording, setRecording] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<Error | null>(null);
  const [currentSessionId, setCurrentSessionId] = useState<string | null>(null);
  
  const eventsRef = useRef<SessionReplayEvent[]>([]);
  const consoleLogsRef = useRef<ConsoleLog[]>([]);
  const networkRequestsRef = useRef<NetworkRequest[]>([]);
  const errorsRef = useRef<any[]>([]);
  const startTimeRef = useRef<number>(0);
  const stopFnRef = useRef<(() => void) | null>(null);

  // Console capture
  useEffect(() => {
    if (!recording) return;

    const originalConsole = {
      log: console.log,
      warn: console.warn,
      error: console.error,
      info: console.info,
      debug: console.debug,
    };

    const captureConsole = (level: ConsoleLog['level']) => (...args: any[]) => {
      consoleLogsRef.current.push({
        level,
        message: args.map(a => typeof a === 'object' ? JSON.stringify(a) : String(a)).join(' '),
        timestamp: Date.now(),
      });
      originalConsole[level](...args);
    };

    console.log = captureConsole('log');
    console.warn = captureConsole('warn');
    console.error = captureConsole('error');
    console.info = captureConsole('info');
    console.debug = captureConsole('debug');

    return () => {
      console.log = originalConsole.log;
      console.warn = originalConsole.warn;
      console.error = originalConsole.error;
      console.info = originalConsole.info;
      console.debug = originalConsole.debug;
    };
  }, [recording]);

  // Error capture
  useEffect(() => {
    if (!recording) return;

    const handleError = (event: ErrorEvent) => {
      errorsRef.current.push({
        message: event.message,
        filename: event.filename,
        lineno: event.lineno,
        colno: event.colno,
        timestamp: Date.now(),
      });
    };

    const handleUnhandledRejection = (event: PromiseRejectionEvent) => {
      errorsRef.current.push({
        type: 'unhandledrejection',
        reason: String(event.reason),
        timestamp: Date.now(),
      });
    };

    window.addEventListener('error', handleError);
    window.addEventListener('unhandledrejection', handleUnhandledRejection);

    return () => {
      window.removeEventListener('error', handleError);
      window.removeEventListener('unhandledrejection', handleUnhandledRejection);
    };
  }, [recording]);

  // Network capture
  useEffect(() => {
    if (!recording) return;

    const originalFetch = window.fetch;
    window.fetch = async (...args) => {
      const startTime = Date.now();
      const url = typeof args[0] === 'string' ? args[0] : args[0] instanceof Request ? args[0].url : '';
      const method = typeof args[1]?.method === 'string' ? args[1].method : 'GET';

      try {
        const response = await originalFetch(...args);
        networkRequestsRef.current.push({
          method,
          url,
          status: response.status,
          timestamp: startTime,
          duration: Date.now() - startTime,
        });
        return response;
      } catch (err) {
        networkRequestsRef.current.push({
          method,
          url,
          status: 0,
          timestamp: startTime,
          duration: Date.now() - startTime,
        });
        throw err;
      }
    };

    return () => {
      window.fetch = originalFetch;
    };
  }, [recording]);

  const startRecording = useCallback(async () => {
    setRecording(true);
    startTimeRef.current = Date.now();
    eventsRef.current = [];
    consoleLogsRef.current = [];
    networkRequestsRef.current = [];
    errorsRef.current = [];

    // Create session record
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) return;

    const { data, error: insertError } = await supabase
      .from('session_replays')
      .insert({
        user_id: user.id,
        project_id: projectId,
        events: [],
        console_logs: [],
        network_requests: [],
        errors: [],
        metadata: { userAgent: navigator.userAgent, url: window.location.href },
      })
      .select('id')
      .single();

    if (insertError) {
      console.error('Failed to create session replay:', insertError);
      return;
    }

    setCurrentSessionId(data.id);

    // Simple DOM mutation observer as fallback for rrweb
    const observer = new MutationObserver((mutations) => {
      eventsRef.current.push({
        type: 3, // Incremental snapshot
        timestamp: Date.now(),
        data: { mutations: mutations.length },
      });
    });

    observer.observe(document.body, {
      childList: true,
      subtree: true,
      attributes: true,
      characterData: true,
    });

    // Capture initial snapshot
    eventsRef.current.push({
      type: 2, // Full snapshot
      timestamp: Date.now(),
      data: { html: document.documentElement.outerHTML.substring(0, 50000) },
    });

    // User interaction events
    const handleClick = (e: MouseEvent) => {
      eventsRef.current.push({
        type: 3,
        timestamp: Date.now(),
        data: { 
          type: 'click',
          x: e.clientX,
          y: e.clientY,
          target: (e.target as Element)?.tagName,
        },
      });
    };

    const handleInput = (e: Event) => {
      const target = e.target as HTMLInputElement;
      eventsRef.current.push({
        type: 3,
        timestamp: Date.now(),
        data: {
          type: 'input',
          tag: target.tagName,
          id: target.id,
          // Don't capture actual values for privacy
          hasValue: !!target.value,
        },
      });
    };

    document.addEventListener('click', handleClick);
    document.addEventListener('input', handleInput);

    stopFnRef.current = () => {
      observer.disconnect();
      document.removeEventListener('click', handleClick);
      document.removeEventListener('input', handleInput);
    };
  }, [projectId]);

  const stopRecording = useCallback(async () => {
    if (stopFnRef.current) {
      stopFnRef.current();
      stopFnRef.current = null;
    }

    setRecording(false);

    if (!currentSessionId) return;

    const duration = Date.now() - startTimeRef.current;

    // Save session data - use typed intermediate variable for proper Json inference
    const updateData: {
      events: Json;
      console_logs: Json;
      network_requests: Json;
      errors: Json;
      duration_ms: number;
      ended_at: string;
    } = {
      events: JSON.parse(JSON.stringify(eventsRef.current.slice(0, 1000))),
      console_logs: JSON.parse(JSON.stringify(consoleLogsRef.current.slice(0, 500))),
      network_requests: JSON.parse(JSON.stringify(networkRequestsRef.current.slice(0, 200))),
      errors: JSON.parse(JSON.stringify(errorsRef.current)),
      duration_ms: duration,
      ended_at: new Date().toISOString(),
    };

    await supabase
      .from('session_replays')
      .update(updateData)
      .eq('id', currentSessionId);

    setCurrentSessionId(null);
  }, [currentSessionId]);

  const getSessions = useCallback(async (limit = 20): Promise<SessionReplay[]> => {
    setLoading(true);
    setError(null);
    try {
      const { data, error: fetchError } = await supabase
        .from('session_replays')
        .select('*')
        .eq('project_id', projectId)
        .order('created_at', { ascending: false })
        .limit(limit);

      if (fetchError) throw fetchError;
      return (data || []).map(mapSessionReplay);
    } catch (err) {
      setError(err instanceof Error ? err : new Error('Failed to get sessions'));
      return [];
    } finally {
      setLoading(false);
    }
  }, [projectId]);

  const getSession = useCallback(async (sessionId: string): Promise<SessionReplay | null> => {
    setLoading(true);
    setError(null);
    try {
      const { data, error: fetchError } = await supabase
        .from('session_replays')
        .select('*')
        .eq('id', sessionId)
        .single();

      if (fetchError) throw fetchError;
      return mapSessionReplay(data);
    } catch (err) {
      setError(err instanceof Error ? err : new Error('Failed to get session'));
      return null;
    } finally {
      setLoading(false);
    }
  }, []);

  const analyzeSession = useCallback(async (sessionId: string) => {
    const { data: { session } } = await supabase.auth.getSession();
    if (!session) return null;

    setLoading(true);
    setError(null);
    try {
      const sessionData = await getSession(sessionId);
      if (!sessionData) throw new Error('Session not found');

      const response = await supabase.functions.invoke('grok-debug', {
        body: {
          projectId,
          action: 'analyze-session',
          sessionId,
          consoleLog: sessionData.consoleLogs,
          networkRequests: sessionData.networkRequests,
          userActions: sessionData.events,
        },
        headers: { Authorization: `Bearer ${session.access_token}` },
      });

      if (response.error) throw response.error;
      return response.data.data;
    } catch (err) {
      setError(err instanceof Error ? err : new Error('Failed to analyze session'));
      return null;
    } finally {
      setLoading(false);
    }
  }, [projectId, getSession]);

  return {
    startRecording,
    stopRecording,
    getSessions,
    getSession,
    analyzeSession,
    recording,
    currentSessionId,
    loading,
    error,
  };
}

function mapSessionReplay(data: any): SessionReplay {
  return {
    id: data.id,
    userId: data.user_id,
    projectId: data.project_id,
    events: data.events || [],
    consoleLogs: data.console_logs || [],
    networkRequests: data.network_requests || [],
    errors: data.errors || [],
    metadata: data.metadata || {},
    durationMs: data.duration_ms || 0,
    createdAt: data.created_at,
    endedAt: data.ended_at,
  };
}
