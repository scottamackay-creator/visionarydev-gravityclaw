import { useState, useEffect, useCallback, useRef } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/contexts/AuthContext';

interface TypingUser {
  id: string;
  displayName: string;
  color: string;
  isTyping: boolean;
  lastTyped: string;
}

interface UseTypingIndicatorOptions {
  projectId: string | null;
  channelName?: string;
  enabled?: boolean;
  debounceMs?: number;
}

export function useTypingIndicator({ 
  projectId, 
  channelName,
  enabled = true,
  debounceMs = 1000 
}: UseTypingIndicatorOptions) {
  const { user } = useAuth();
  const [typingUsers, setTypingUsers] = useState<TypingUser[]>([]);
  const channelRef = useRef<ReturnType<typeof supabase.channel> | null>(null);
  const typingTimeoutRef = useRef<NodeJS.Timeout | null>(null);
  const lastBroadcastRef = useRef<number>(0);

  // Send typing indicator (debounced)
  const sendTyping = useCallback((isTyping: boolean) => {
    if (!channelRef.current || !user) return;

    const now = Date.now();
    if (isTyping && now - lastBroadcastRef.current < debounceMs) {
      return; // Debounce typing broadcasts
    }
    lastBroadcastRef.current = now;

    channelRef.current.send({
      type: 'broadcast',
      event: 'typing',
      payload: {
        userId: user.id,
        displayName: user.email?.split('@')[0] || 'Anonymous',
        isTyping,
        timestamp: new Date().toISOString(),
      },
    });
  }, [user, debounceMs]);

  // Call when user starts typing
  const startTyping = useCallback(() => {
    sendTyping(true);

    // Clear existing timeout
    if (typingTimeoutRef.current) {
      clearTimeout(typingTimeoutRef.current);
    }

    // Auto-stop typing after 3 seconds of no input
    typingTimeoutRef.current = setTimeout(() => {
      sendTyping(false);
    }, 3000);
  }, [sendTyping]);

  // Call when user stops typing (e.g., on blur or submit)
  const stopTyping = useCallback(() => {
    if (typingTimeoutRef.current) {
      clearTimeout(typingTimeoutRef.current);
    }
    sendTyping(false);
  }, [sendTyping]);

  useEffect(() => {
    if (!projectId || !user || !enabled) return;

    const channel = supabase.channel(channelName || `typing:${projectId}`);

    channel
      .on('broadcast', { event: 'typing' }, ({ payload }) => {
        if (payload.userId === user.id) return; // Ignore own typing

        setTypingUsers(prev => {
          const existing = prev.find(u => u.id === payload.userId);
          
          if (payload.isTyping) {
            if (existing) {
              return prev.map(u => 
                u.id === payload.userId 
                  ? { ...u, isTyping: true, lastTyped: payload.timestamp }
                  : u
              );
            }
            return [...prev, {
              id: payload.userId,
              displayName: payload.displayName,
              color: payload.color || '#3b82f6',
              isTyping: true,
              lastTyped: payload.timestamp,
            }];
          } else {
            return prev.filter(u => u.id !== payload.userId);
          }
        });
      })
      .subscribe();

    channelRef.current = channel;

    // Cleanup stale typing indicators every 5 seconds
    const cleanupInterval = setInterval(() => {
      const now = Date.now();
      setTypingUsers(prev => 
        prev.filter(u => {
          const lastTypedTime = new Date(u.lastTyped).getTime();
          return now - lastTypedTime < 5000; // Remove if not updated in 5 seconds
        })
      );
    }, 5000);

    return () => {
      channel.unsubscribe();
      channelRef.current = null;
      clearInterval(cleanupInterval);
      if (typingTimeoutRef.current) {
        clearTimeout(typingTimeoutRef.current);
      }
    };
  }, [projectId, user, enabled, channelName]);

  return {
    typingUsers: typingUsers.filter(u => u.isTyping),
    startTyping,
    stopTyping,
    isAnyoneTyping: typingUsers.some(u => u.isTyping),
  };
}
