import { useState, useEffect, useCallback, useRef } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";
import { toast } from "@/hooks/use-toast";

export interface SecurityEvent {
  id: string;
  event_type: string;
  severity: string;
  source_ip: string | null;
  user_id: string | null;
  details: Record<string, unknown>;
  grok_analysis: string | null;
  recommended_action: string | null;
  resolved: boolean;
  resolved_at: string | null;
  resolved_by: string | null;
  created_at: string;
}

export interface BlockedEntity {
  id: string;
  entity_type: string;
  entity_value: string;
  reason: string;
  blocked_by: string;
  expires_at: string | null;
  created_at: string;
}

export interface SecurityScan {
  id: string;
  scan_type: string;
  status: string;
  findings_count: number | null;
  summary: string | null;
  started_at: string;
  completed_at: string | null;
  triggered_by: string | null;
}

export interface SecurityStats {
  events24h: number;
  severityCounts: {
    critical: number;
    high: number;
    medium: number;
    low: number;
  };
  blockedEntities: number;
  unresolvedEvents: number;
  lastScan: SecurityScan | null;
  eventsTrend: Array<{
    created_at: string;
    severity: string;
    event_type: string;
  }>;
}

// Compare security events to avoid unnecessary re-renders
function hasEventsChanged(oldEvents: SecurityEvent[], newEvents: SecurityEvent[]): boolean {
  if (oldEvents.length !== newEvents.length) return true;
  
  for (let i = 0; i < oldEvents.length; i++) {
    const oldEvent = oldEvents[i];
    const newEvent = newEvents[i];
    if (oldEvent.id !== newEvent.id || 
        oldEvent.resolved !== newEvent.resolved ||
        oldEvent.severity !== newEvent.severity) {
      return true;
    }
  }
  return false;
}

export function useSecurityEvents() {
  const { session } = useAuth();
  const [events, setEvents] = useState<SecurityEvent[]>([]);
  const [blockedEntities, setBlockedEntities] = useState<BlockedEntity[]>([]);
  const [stats, setStats] = useState<SecurityStats | null>(null);
  const [loading, setLoading] = useState(true);
  const [scanning, setScanning] = useState(false);
  
  // Debounce refs
  const fetchTimeoutRef = useRef<NodeJS.Timeout | null>(null);
  const eventsRef = useRef<SecurityEvent[]>([]);

  const fetchEvents = useCallback(async () => {
    const { data, error } = await supabase
      .from("security_events")
      .select("*")
      .order("created_at", { ascending: false })
      .limit(100);

    if (error) {
      console.error("Error fetching security events:", error);
      return;
    }

    // Only update if events actually changed
    if (hasEventsChanged(eventsRef.current, data as SecurityEvent[])) {
      eventsRef.current = data as SecurityEvent[];
      setEvents(data as SecurityEvent[]);
    }
  }, []);

  const fetchBlockedEntities = useCallback(async () => {
    const { data, error } = await supabase
      .from("blocked_entities")
      .select("*")
      .order("created_at", { ascending: false });

    if (error) {
      console.error("Error fetching blocked entities:", error);
      return;
    }

    setBlockedEntities(data as BlockedEntity[]);
  }, []);

  const fetchStats = useCallback(async () => {
    if (!session?.access_token) return;

    try {
      const response = await fetch(
        `${import.meta.env.VITE_SUPABASE_URL}/functions/v1/agent-neo`,
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${session.access_token}`,
          },
          body: JSON.stringify({ action: "get_stats" }),
        }
      );

      if (response.ok) {
        const data = await response.json();
        setStats(data);
      }
    } catch (error) {
      console.error("Error fetching security stats:", error);
    }
  }, [session?.access_token]);

  const runSecurityScan = useCallback(async () => {
    if (!session?.access_token) return;

    setScanning(true);
    try {
      const response = await fetch(
        `${import.meta.env.VITE_SUPABASE_URL}/functions/v1/agent-neo`,
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${session.access_token}`,
          },
          body: JSON.stringify({ action: "scan" }),
        }
      );

      const data = await response.json();

      if (response.ok) {
        toast({
          title: "Security Scan Complete",
          description: `Found ${data.findingsCount} potential issues.`,
        });
        await fetchEvents();
        await fetchStats();
        return data;
      } else {
        throw new Error(data.error || "Scan failed");
      }
    } catch (error) {
      toast({
        title: "Scan Failed",
        description: String(error),
        variant: "destructive",
      });
    } finally {
      setScanning(false);
    }
  }, [session?.access_token, fetchEvents, fetchStats]);

  const resolveEvent = useCallback(async (eventId: string) => {
    const { error } = await supabase
      .from("security_events")
      .update({
        resolved: true,
        resolved_at: new Date().toISOString(),
      })
      .eq("id", eventId);

    if (error) {
      toast({
        title: "Error",
        description: "Failed to resolve event",
        variant: "destructive",
      });
      return;
    }

    toast({ title: "Event Resolved" });
    await fetchEvents();
    await fetchStats();
  }, [fetchEvents, fetchStats]);

  const blockEntity = useCallback(async (
    type: "ip" | "user",
    value: string,
    reason: string,
    durationHours?: number
  ) => {
    if (!session?.access_token) return;

    try {
      const response = await fetch(
        `${import.meta.env.VITE_SUPABASE_URL}/functions/v1/agent-neo`,
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${session.access_token}`,
          },
          body: JSON.stringify({
            action: "block_entity",
            data: { type, value, reason, duration: durationHours },
          }),
        }
      );

      if (response.ok) {
        toast({
          title: "Entity Blocked",
          description: `${type} "${value}" has been blocked.`,
        });
        await fetchBlockedEntities();
        await fetchStats();
      }
    } catch (error) {
      toast({
        title: "Error",
        description: "Failed to block entity",
        variant: "destructive",
      });
    }
  }, [session?.access_token, fetchBlockedEntities, fetchStats]);

  const unblockEntity = useCallback(async (entityId: string) => {
    if (!session?.access_token) return;

    try {
      const response = await fetch(
        `${import.meta.env.VITE_SUPABASE_URL}/functions/v1/agent-neo`,
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${session.access_token}`,
          },
          body: JSON.stringify({
            action: "unblock_entity",
            data: { id: entityId },
          }),
        }
      );

      if (response.ok) {
        toast({ title: "Entity Unblocked" });
        await fetchBlockedEntities();
        await fetchStats();
      }
    } catch (error) {
      toast({
        title: "Error",
        description: "Failed to unblock entity",
        variant: "destructive",
      });
    }
  }, [session?.access_token, fetchBlockedEntities, fetchStats]);

  // Initial fetch
  useEffect(() => {
    const init = async () => {
      setLoading(true);
      await Promise.all([fetchEvents(), fetchBlockedEntities(), fetchStats()]);
      setLoading(false);
    };
    init();
  }, [fetchEvents, fetchBlockedEntities, fetchStats]);

  // Subscribe to realtime updates with debouncing
  useEffect(() => {
    const eventsChannel = supabase
      .channel("security_events_changes")
      .on(
        "postgres_changes",
        { event: "INSERT", schema: "public", table: "security_events" },
        () => {
          // Immediate fetch on new events
          fetchEvents();
          fetchStats();
        }
      )
      .on(
        "postgres_changes",
        { event: "UPDATE", schema: "public", table: "security_events" },
        () => {
          // Debounced fetch on updates to prevent rapid re-renders
          if (fetchTimeoutRef.current) clearTimeout(fetchTimeoutRef.current);
          fetchTimeoutRef.current = setTimeout(() => {
            fetchEvents();
            fetchStats();
          }, 500);
        }
      )
      .on(
        "postgres_changes",
        { event: "DELETE", schema: "public", table: "security_events" },
        () => {
          fetchEvents();
          fetchStats();
        }
      )
      .subscribe();

    const blockedChannel = supabase
      .channel("blocked_entities_changes")
      .on(
        "postgres_changes",
        { event: "*", schema: "public", table: "blocked_entities" },
        () => {
          fetchBlockedEntities();
          fetchStats();
        }
      )
      .subscribe();

    return () => {
      if (fetchTimeoutRef.current) clearTimeout(fetchTimeoutRef.current);
      supabase.removeChannel(eventsChannel);
      supabase.removeChannel(blockedChannel);
    };
  }, [fetchEvents, fetchBlockedEntities, fetchStats]);

  return {
    events,
    blockedEntities,
    stats,
    loading,
    scanning,
    runSecurityScan,
    resolveEvent,
    blockEntity,
    unblockEntity,
    refetch: async () => {
      await Promise.all([fetchEvents(), fetchBlockedEntities(), fetchStats()]);
    },
  };
}
