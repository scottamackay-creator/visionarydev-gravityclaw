import { useState, useEffect, useCallback, useRef } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/contexts/AuthContext';

interface PresenceUser {
  id: string;
  email: string;
  displayName: string;
  color: string;
  cursor?: { x: number; y: number };
  activeFile?: string;
  lastSeen: string;
}

interface UseRealtimePresenceOptions {
  projectId: string | null;
  enabled?: boolean;
}

const COLORS = [
  '#ef4444', '#f97316', '#eab308', '#22c55e', 
  '#06b6d4', '#3b82f6', '#8b5cf6', '#ec4899'
];

function getRandomColor(): string {
  return COLORS[Math.floor(Math.random() * COLORS.length)];
}

export function useRealtimePresence({ projectId, enabled = true }: UseRealtimePresenceOptions) {
  const { user } = useAuth();
  const [collaborators, setCollaborators] = useState<PresenceUser[]>([]);
  const [isConnected, setIsConnected] = useState(false);
  const channelRef = useRef<ReturnType<typeof supabase.channel> | null>(null);
  const myColor = useRef(getRandomColor());

  const updateCursor = useCallback((cursor: { x: number; y: number }) => {
    if (channelRef.current && user) {
      channelRef.current.track({
        id: user.id,
        email: user.email || '',
        displayName: user.email?.split('@')[0] || 'Anonymous',
        color: myColor.current,
        cursor,
        lastSeen: new Date().toISOString(),
      });
    }
  }, [user]);

  const updateActiveFile = useCallback((filePath: string) => {
    if (channelRef.current && user) {
      channelRef.current.track({
        id: user.id,
        email: user.email || '',
        displayName: user.email?.split('@')[0] || 'Anonymous',
        color: myColor.current,
        activeFile: filePath,
        lastSeen: new Date().toISOString(),
      });
    }
  }, [user]);

  useEffect(() => {
    if (!projectId || !user || !enabled) return;

    const channelName = `presence:project:${projectId}`;
    const channel = supabase.channel(channelName, {
      config: { presence: { key: user.id } },
    });

    channel
      .on('presence', { event: 'sync' }, () => {
        const state = channel.presenceState();
        const users: PresenceUser[] = [];
        
        Object.entries(state).forEach(([key, presences]) => {
          if (key !== user.id && presences.length > 0) {
            const presence = presences[0] as unknown as PresenceUser;
            users.push(presence);
          }
        });
        
        setCollaborators(users);
      })
      .on('presence', { event: 'join' }, ({ key, newPresences }) => {
        if (key !== user.id && newPresences.length > 0) {
          const presence = newPresences[0] as unknown as PresenceUser;
          setCollaborators(prev => {
            const existing = prev.find(u => u.id === key);
            if (existing) {
              return prev.map(u => u.id === key ? presence : u);
            }
            return [...prev, presence];
          });
        }
      })
      .on('presence', { event: 'leave' }, ({ key }) => {
        setCollaborators(prev => prev.filter(u => u.id !== key));
      })
      .subscribe(async (status) => {
        if (status === 'SUBSCRIBED') {
          setIsConnected(true);
          await channel.track({
            id: user.id,
            email: user.email || '',
            displayName: user.email?.split('@')[0] || 'Anonymous',
            color: myColor.current,
            lastSeen: new Date().toISOString(),
          });
        }
      });

    channelRef.current = channel;

    return () => {
      channel.unsubscribe();
      channelRef.current = null;
      setIsConnected(false);
      setCollaborators([]);
    };
  }, [projectId, user, enabled]);

  return {
    collaborators,
    isConnected,
    updateCursor,
    updateActiveFile,
    myColor: myColor.current,
  };
}
