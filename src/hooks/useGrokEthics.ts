import { useState, useEffect, useCallback } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/contexts/AuthContext';

interface EthicsStatus {
  averageHonestyScore: number;
  totalClaims: number;
  verifiedClaims: number;
  verificationRate: number;
  recentFlags: string[];
  godmodeSessionsToday: number;
  godmodeLimit: number;
  canUseGodmode: boolean;
}

interface GodmodeAudit {
  id: string;
  activatedAt: string;
  deactivatedAt: string | null;
  reason: string;
  ethicsFlags: string[];
}

interface EthicsData {
  average_honesty_score?: number;
  total_claims?: number;
  verified_claims?: number;
  verification_rate?: number;
}

export function useGrokEthics(sessionId?: string) {
  const { user } = useAuth();
  const [status, setStatus] = useState<EthicsStatus | null>(null);
  const [godmodeHistory, setGodmodeHistory] = useState<GodmodeAudit[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  const fetchEthicsStatus = useCallback(async () => {
    if (!user?.id) return;

    try {
      // Get ethics status from database function
      const { data: rawData } = await supabase.rpc('get_grok_ethics_status', {
        p_session_id: sessionId || null,
      });
      
      const ethicsData = rawData as EthicsData | null;

      // Get Godmode usage count for today
      const { count: godmodeCount } = await supabase
        .from('godmode_audit')
        .select('*', { count: 'exact', head: true })
        .eq('user_id', user.id)
        .gte('created_at', new Date().toISOString().split('T')[0]);

      // Get recent flags
      const { data: recentScores } = await supabase
        .from('grok_ethics_scores')
        .select('flags')
        .eq('user_id', user.id)
        .order('created_at', { ascending: false })
        .limit(10);

      const recentFlags = recentScores
        ?.flatMap(s => (s.flags as string[]) || [])
        .filter((flag, index, self) => self.indexOf(flag) === index)
        .slice(0, 5) || [];

      // Get ethics config for Godmode limit
      const { data: configData } = await supabase
        .from('grok_ethics_config')
        .select('config_value')
        .eq('config_key', 'godmode_restrictions')
        .single();

      const godmodeLimit = (configData?.config_value as Record<string, unknown>)?.max_daily_sessions as number || 5;

      setStatus({
        averageHonestyScore: ethicsData?.average_honesty_score || 1.0,
        totalClaims: ethicsData?.total_claims || 0,
        verifiedClaims: ethicsData?.verified_claims || 0,
        verificationRate: ethicsData?.verification_rate || 100,
        recentFlags,
        godmodeSessionsToday: godmodeCount || 0,
        godmodeLimit,
        canUseGodmode: (godmodeCount || 0) < godmodeLimit,
      });
    } catch (error) {
      console.error('Failed to fetch ethics status:', error);
    } finally {
      setIsLoading(false);
    }
  }, [user?.id, sessionId]);

  const fetchGodmodeHistory = useCallback(async () => {
    if (!user?.id) return;

    try {
      const { data } = await supabase
        .from('godmode_audit')
        .select('*')
        .eq('user_id', user.id)
        .order('created_at', { ascending: false })
        .limit(20);

      if (data) {
        setGodmodeHistory(data.map(audit => ({
          id: audit.id,
          activatedAt: audit.activated_at,
          deactivatedAt: audit.deactivated_at,
          reason: audit.reason || '',
          ethicsFlags: (audit.ethics_flags as string[]) || [],
        })));
      }
    } catch (error) {
      console.error('Failed to fetch Godmode history:', error);
    }
  }, [user?.id]);

  const checkContent = useCallback(async (
    content: string,
    persona: string,
    isGodmode: boolean
  ) => {
    if (!user?.id) return { approved: true, honestyScore: 1, flags: [] };

    try {
      const { data, error } = await supabase.functions.invoke('grok-ethics', {
        body: {
          content,
          persona,
          sessionId,
          userId: user.id,
          isGodmode,
        },
      });

      if (error) throw error;
      return data;
    } catch (error) {
      console.error('Ethics check failed:', error);
      return { approved: true, honestyScore: 1, flags: [] };
    }
  }, [user?.id, sessionId]);

  const logGodmodeActivation = useCallback(async (reason: string) => {
    if (!user?.id || !sessionId) return;

    try {
      await supabase.from('godmode_audit').insert({
        user_id: user.id,
        session_id: sessionId,
        reason,
      });
      
      await fetchEthicsStatus();
    } catch (error) {
      console.error('Failed to log Godmode activation:', error);
    }
  }, [user?.id, sessionId, fetchEthicsStatus]);

  useEffect(() => {
    fetchEthicsStatus();
    fetchGodmodeHistory();
  }, [fetchEthicsStatus, fetchGodmodeHistory]);

  return {
    status,
    godmodeHistory,
    isLoading,
    checkContent,
    logGodmodeActivation,
    refreshStatus: fetchEthicsStatus,
  };
}