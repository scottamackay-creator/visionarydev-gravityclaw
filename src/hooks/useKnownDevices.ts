import { useState, useEffect, useCallback, useRef } from 'react';
import { useAuth } from '@/contexts/AuthContext';
import { supabase } from '@/integrations/supabase/client';
import type { RealtimeChannel } from '@supabase/supabase-js';

export interface KnownDevice {
  id: string;
  user_id: string;
  device_fingerprint: string;
  device_name: string | null;
  device_type: string | null;
  custom_name: string | null;
  last_seen: string;
  first_seen: string;
  is_trusted: boolean;
  is_hidden: boolean;
  is_online: boolean;
  active_session?: {
    session_id: string;
    workspace_mode: string | null;
    current_route: string | null;
    last_activity: string;
    is_current: boolean;
  };
}

interface KnownDeviceRow {
  id: string;
  user_id: string;
  device_fingerprint: string;
  device_name: string | null;
  device_type: string | null;
  custom_name: string | null;
  last_seen: string;
  first_seen: string;
  is_trusted: boolean;
  is_hidden: boolean;
  created_at: string;
}

interface UseKnownDevicesReturn {
  devices: KnownDevice[];
  loading: boolean;
  renameDevice: (deviceId: string, customName: string) => Promise<void>;
  hideDevice: (deviceId: string, hide: boolean) => Promise<void>;
  removeDevice: (deviceId: string) => Promise<void>;
  trustDevice: (deviceId: string, trust: boolean) => Promise<void>;
  refreshDevices: () => Promise<void>;
}

// Helper to make typed supabase calls for the new table
const knownDevicesTable = () => {
  return supabase.from('known_devices' as never) as unknown as {
    select: (cols: string) => {
      eq: (col: string, val: string) => {
        order: (col: string, opts: { ascending: boolean }) => Promise<{ data: KnownDeviceRow[] | null; error: unknown }>;
      };
    };
    update: (data: Partial<KnownDeviceRow>) => {
      eq: (col: string, val: string) => Promise<{ error: unknown }>;
    };
    delete: () => {
      eq: (col: string, val: string) => Promise<{ error: unknown }>;
    };
  };
};

export function useKnownDevices(currentSessionId: string | null): UseKnownDevicesReturn {
  const { user } = useAuth();
  const [devices, setDevices] = useState<KnownDevice[]>([]);
  const [loading, setLoading] = useState(true);
  const channelRef = useRef<RealtimeChannel | null>(null);

  // Fetch known devices with active session status
  const fetchDevices = useCallback(async () => {
    if (!user) return;

    try {
      // Fetch known devices
      const { data: knownDevices, error: devicesError } = await knownDevicesTable()
        .select('*')
        .eq('user_id', user.id)
        .order('last_seen', { ascending: false });

      if (devicesError) {
        console.error('Error fetching known devices:', devicesError);
        return;
      }

      // Fetch active sessions
      const { data: activeSessions, error: sessionsError } = await supabase
        .from('active_sessions')
        .select('*')
        .eq('user_id', user.id);

      if (sessionsError) {
        console.error('Error fetching active sessions:', sessionsError);
        return;
      }

      // Create a map of active sessions by fingerprint (session_id is the fingerprint)
      const sessionMap = new Map(
        activeSessions?.map(s => [s.session_id, s]) || []
      );

      // Merge devices with session status
      const mergedDevices: KnownDevice[] = (knownDevices || []).map(device => {
        const activeSession = sessionMap.get(device.device_fingerprint);
        return {
          id: device.id,
          user_id: device.user_id,
          device_fingerprint: device.device_fingerprint,
          device_name: device.device_name,
          device_type: device.device_type,
          custom_name: device.custom_name,
          last_seen: device.last_seen,
          first_seen: device.first_seen,
          is_trusted: device.is_trusted,
          is_hidden: device.is_hidden,
          is_online: !!activeSession,
          active_session: activeSession ? {
            session_id: activeSession.session_id,
            workspace_mode: activeSession.workspace_mode,
            current_route: activeSession.current_route,
            last_activity: activeSession.last_activity,
            is_current: activeSession.session_id === currentSessionId,
          } : undefined,
        };
      });

      setDevices(mergedDevices);
    } catch (err) {
      console.error('Error in fetchDevices:', err);
    } finally {
      setLoading(false);
    }
  }, [user, currentSessionId]);

  // Rename device
  const renameDevice = useCallback(async (deviceId: string, customName: string) => {
    try {
      const { error } = await knownDevicesTable()
        .update({ custom_name: customName } as Partial<KnownDeviceRow>)
        .eq('id', deviceId);

      if (error) throw error;
      await fetchDevices();
    } catch (err) {
      console.error('Error renaming device:', err);
    }
  }, [fetchDevices]);

  // Hide/unhide device
  const hideDevice = useCallback(async (deviceId: string, hide: boolean) => {
    try {
      const { error } = await knownDevicesTable()
        .update({ is_hidden: hide } as Partial<KnownDeviceRow>)
        .eq('id', deviceId);

      if (error) throw error;
      await fetchDevices();
    } catch (err) {
      console.error('Error hiding device:', err);
    }
  }, [fetchDevices]);

  // Remove device permanently
  const removeDevice = useCallback(async (deviceId: string) => {
    try {
      // First, find the device to get its fingerprint
      const device = devices.find(d => d.id === deviceId);
      if (device) {
        // Delete from active_sessions if online
        await supabase
          .from('active_sessions')
          .delete()
          .eq('session_id', device.device_fingerprint);
      }

      // Then delete from known_devices
      const { error } = await knownDevicesTable()
        .delete()
        .eq('id', deviceId);

      if (error) throw error;
      await fetchDevices();
    } catch (err) {
      console.error('Error removing device:', err);
    }
  }, [devices, fetchDevices]);

  // Trust/untrust device
  const trustDevice = useCallback(async (deviceId: string, trust: boolean) => {
    try {
      const { error } = await knownDevicesTable()
        .update({ is_trusted: trust } as Partial<KnownDeviceRow>)
        .eq('id', deviceId);

      if (error) throw error;
      await fetchDevices();
    } catch (err) {
      console.error('Error trusting device:', err);
    }
  }, [fetchDevices]);

  // Set up realtime subscriptions
  useEffect(() => {
    if (!user) {
      setLoading(false);
      return;
    }

    fetchDevices();

    // Subscribe to changes in both tables
    channelRef.current = supabase
      .channel(`devices:${user.id}`)
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: 'known_devices',
        },
        () => fetchDevices()
      )
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: 'active_sessions',
          filter: `user_id=eq.${user.id}`
        },
        () => fetchDevices()
      )
      .subscribe();

    return () => {
      if (channelRef.current) {
        supabase.removeChannel(channelRef.current);
      }
    };
  }, [user, fetchDevices]);

  return {
    devices,
    loading,
    renameDevice,
    hideDevice,
    removeDevice,
    trustDevice,
    refreshDevices: fetchDevices,
  };
}
