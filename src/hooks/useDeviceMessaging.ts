import { useState, useEffect, useCallback, useRef } from 'react';
import { useAuth } from '@/contexts/AuthContext';
import { supabase } from '@/integrations/supabase/client';
import { useToast } from '@/hooks/use-toast';
import { useNavigate } from 'react-router-dom';
import type { Json } from '@/integrations/supabase/types';

interface DeviceMessage {
  id: string;
  from_session_id: string;
  to_session_id: string | null;
  user_id: string;
  message_type: 'ping' | 'navigate' | 'notify' | 'command' | 'attention';
  payload: Json;
  read_at: string | null;
  created_at: string;
}

interface UseDeviceMessagingReturn {
  sendPing: (toSessionId: string) => Promise<void>;
  sendNavigate: (toSessionId: string, route: string) => Promise<void>;
  sendNotification: (toSessionId: string | null, message: string) => Promise<void>;
  requestAttention: (toSessionId: string) => Promise<void>;
  unreadMessages: DeviceMessage[];
  markAsRead: (messageId: string) => Promise<void>;
}

export function useDeviceMessaging(currentSessionId: string | null): UseDeviceMessagingReturn {
  const { user } = useAuth();
  const { toast } = useToast();
  const navigate = useNavigate();
  const [unreadMessages, setUnreadMessages] = useState<DeviceMessage[]>([]);
  const attentionIntervalRef = useRef<NodeJS.Timeout | null>(null);
  const originalTitle = useRef(document.title);

  // Send a message to a device
  const sendMessage = useCallback(async (
    toSessionId: string | null,
    messageType: DeviceMessage['message_type'],
    payload: Json = {}
  ) => {
    if (!user || !currentSessionId) return;

    try {
      const { error } = await supabase
        .from('device_messages')
        .insert([{
          from_session_id: currentSessionId,
          to_session_id: toSessionId,
          user_id: user.id,
          message_type: messageType,
          payload
        }]);

      if (error) throw error;
    } catch (err) {
      console.error('Error sending device message:', err);
      throw err;
    }
  }, [user, currentSessionId]);

  const sendPing = useCallback(async (toSessionId: string) => {
    await sendMessage(toSessionId, 'ping', { timestamp: Date.now() });
    toast({
      title: "Ping sent",
      description: "Device will be notified",
    });
  }, [sendMessage, toast]);

  const sendNavigate = useCallback(async (toSessionId: string, route: string) => {
    await sendMessage(toSessionId, 'navigate', { route });
    toast({
      title: "Navigation sent",
      description: `Device will navigate to ${route}`,
    });
  }, [sendMessage, toast]);

  const sendNotification = useCallback(async (toSessionId: string | null, message: string) => {
    await sendMessage(toSessionId, 'notify', { message });
    toast({
      title: "Notification sent",
      description: toSessionId ? "Device notified" : "All devices notified",
    });
  }, [sendMessage, toast]);

  const requestAttention = useCallback(async (toSessionId: string) => {
    await sendMessage(toSessionId, 'attention', { duration: 5000 });
    toast({
      title: "Attention requested",
      description: "Device screen will flash",
    });
  }, [sendMessage, toast]);

  const markAsRead = useCallback(async (messageId: string) => {
    try {
      await supabase
        .from('device_messages')
        .update({ read_at: new Date().toISOString() })
        .eq('id', messageId);
      
      setUnreadMessages(prev => prev.filter(m => m.id !== messageId));
    } catch (err) {
      console.error('Error marking message as read:', err);
    }
  }, []);

  // Handle incoming messages
  const handleMessage = useCallback((message: DeviceMessage) => {
    // Skip if message is for a different session
    if (message.to_session_id && message.to_session_id !== currentSessionId) {
      return;
    }

    // Skip if message is from current session
    if (message.from_session_id === currentSessionId) {
      return;
    }

    switch (message.message_type) {
      case 'ping':
        toast({
          title: "📍 Ping received",
          description: "Another device pinged you",
        });
        // Play sound if available
        try {
          const audio = new Audio('/ping.mp3');
          audio.volume = 0.3;
          audio.play().catch(() => {});
        } catch {}
        break;

      case 'navigate':
        const route = (message.payload as { route?: string }).route;
        if (route) {
          toast({
            title: "🚀 Navigating",
            description: `Redirecting to ${route}`,
          });
          setTimeout(() => navigate(route), 500);
        }
        break;

      case 'notify':
        const notifyMessage = (message.payload as { message?: string }).message;
        toast({
          title: "💬 Notification",
          description: notifyMessage || "You have a notification",
        });
        break;

      case 'attention':
        // Flash the browser tab and page
        const duration = (message.payload as { duration?: number }).duration || 5000;
        let flashCount = 0;
        const maxFlashes = 10;
        
        if (attentionIntervalRef.current) {
          clearInterval(attentionIntervalRef.current);
        }

        attentionIntervalRef.current = setInterval(() => {
          flashCount++;
          document.title = flashCount % 2 === 0 ? '🔔 ATTENTION!' : originalTitle.current;
          document.body.classList.toggle('attention-flash');
          
          if (flashCount >= maxFlashes) {
            if (attentionIntervalRef.current) {
              clearInterval(attentionIntervalRef.current);
            }
            document.title = originalTitle.current;
            document.body.classList.remove('attention-flash');
          }
        }, duration / maxFlashes);

        toast({
          title: "🔔 Attention requested",
          description: "Another device is requesting your attention",
          variant: "destructive",
        });
        break;
    }

    // Mark as read automatically for most message types
    if (message.message_type !== 'notify') {
      markAsRead(message.id);
    } else {
      setUnreadMessages(prev => [...prev, message]);
    }
  }, [currentSessionId, toast, navigate, markAsRead]);

  // Subscribe to device messages
  useEffect(() => {
    if (!user || !currentSessionId) return;

    // Fetch existing unread messages
    const fetchUnread = async () => {
      const { data } = await supabase
        .from('device_messages')
        .select('*')
        .eq('user_id', user.id)
        .is('read_at', null)
        .or(`to_session_id.eq.${currentSessionId},to_session_id.is.null`);
      
      if (data) {
        // Process each message
        data.forEach(msg => handleMessage(msg as DeviceMessage));
      }
    };

    fetchUnread();

    // Subscribe to new messages
    const channel = supabase
      .channel(`device-messages:${user.id}`)
      .on(
        'postgres_changes',
        {
          event: 'INSERT',
          schema: 'public',
          table: 'device_messages',
          filter: `user_id=eq.${user.id}`
        },
        (payload) => {
          handleMessage(payload.new as DeviceMessage);
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
      if (attentionIntervalRef.current) {
        clearInterval(attentionIntervalRef.current);
        document.title = originalTitle.current;
      }
    };
  }, [user, currentSessionId, handleMessage]);

  return {
    sendPing,
    sendNavigate,
    sendNotification,
    requestAttention,
    unreadMessages,
    markAsRead
  };
}
