import { useState, useCallback, useEffect } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { toast } from 'sonner';
import { useAuth } from '@/contexts/AuthContext';

export type ProtectionTier = 'shield' | 'guardian' | 'sentinel' | 'fortress';

// Error reporting helper
async function reportErrorToBackend(
  error: unknown,
  action: string,
  context?: Record<string, unknown>
) {
  try {
    await supabase.functions.invoke('alexander-suite', {
      body: {
        action: 'log_error',
        errorData: {
          error_message: error instanceof Error ? error.message : String(error),
          error_stack: error instanceof Error ? error.stack : null,
          error_code: error instanceof Error ? error.name : 'UNKNOWN',
          action,
          source: 'client_hook',
          browser_info: {
            userAgent: typeof navigator !== 'undefined' ? navigator.userAgent : 'unknown',
            url: typeof window !== 'undefined' ? window.location.href : 'unknown',
            timestamp: new Date().toISOString(),
          },
          ...context,
        },
      },
    });
  } catch (reportError) {
    console.error('Failed to report error:', reportError);
  }
}

export interface ProtectionSubscription {
  id: string;
  user_id: string;
  project_id: string | null;
  tier: ProtectionTier;
  is_active: boolean;
  activated_at: string;
  last_scan_at: string | null;
  next_scan_at: string | null;
  alexander_configs?: ProtectionConfig;
  protection_badges?: ProtectionBadge;
}

export interface ProtectionConfig {
  id: string;
  subscription_id: string;
  scan_frequency: string;
  auto_heal_enabled: boolean;
  auto_heal_severity: string[];
  alert_email: boolean;
  alert_dashboard: boolean;
  alert_sms: boolean;
  custom_rules: Record<string, unknown>[];
}

export interface ProtectionBadge {
  id: string;
  subscription_id: string;
  badge_type: 'bronze' | 'silver' | 'gold' | 'platinum';
  verification_token: string;
  display_settings: Record<string, unknown>;
  is_active: boolean;
  views_count: number;
  verifications_count: number;
}

export interface HealthScore {
  overall_score: number;
  security_score: number;
  performance_score: number;
  reliability_score: number;
  compliance_score: number;
  threats_blocked: number;
  healings_performed: number;
  recorded_at: string;
}

export interface ProtectionEvent {
  id: string;
  subscription_id: string;
  event_type: string;
  severity: string;
  title: string;
  description: string;
  metadata: Record<string, unknown>;
  healing_action_id: string | null;
  healing_status: string | null;
  response_time_ms: number | null;
  created_at: string;
}

export interface HealingAction {
  id: string;
  action_key: string;
  name: string;
  description: string;
  category: string;
  severity: string;
  min_tier: ProtectionTier;
  is_active: boolean;
  success_count: number;
  failure_count: number;
  available?: boolean;
}

export interface ProtectionStatus {
  protected: boolean;
  subscription?: ProtectionSubscription;
  healthScore?: HealthScore;
  stats?: {
    threatsLast7Days: number;
    healingsLast7Days: number;
  };
}

const TIER_DETAILS = {
  shield: {
    name: 'Shield',
    price: 0,
    priceAnnual: 0,
    color: 'text-slate-400',
    bgColor: 'bg-slate-500/20',
    features: ['Weekly scans', 'Manual healing', 'Basic dashboard', 'Email alerts'],
  },
  guardian: {
    name: 'Guardian',
    price: 9.99,
    priceAnnual: 99,
    color: 'text-blue-400',
    bgColor: 'bg-blue-500/20',
    features: ['Daily scans', 'Auto-heal minor issues', 'Silver badge', 'Priority support'],
  },
  sentinel: {
    name: 'Sentinel',
    price: 29.99,
    priceAnnual: 299,
    color: 'text-amber-400',
    bgColor: 'bg-amber-500/20',
    features: ['Real-time monitoring', 'Predictive intelligence', 'Gold badge', 'Custom rules'],
  },
  fortress: {
    name: 'Fortress',
    price: 99.99,
    priceAnnual: 999,
    color: 'text-purple-400',
    bgColor: 'bg-purple-500/20',
    features: ['24/7 dedicated', 'SLA guarantee', 'Platinum badge', 'White-glove support'],
  },
};

export function useAlexanderProtection(projectId?: string) {
  const { user } = useAuth();
  const [isLoading, setIsLoading] = useState(false);
  const [isScanning, setIsScanning] = useState(false);
  const [status, setStatus] = useState<ProtectionStatus | null>(null);
  const [events, setEvents] = useState<ProtectionEvent[]>([]);
  const [healingActions, setHealingActions] = useState<HealingAction[]>([]);

  const fetchStatus = useCallback(async () => {
    if (!user) return;

    setIsLoading(true);
    try {
      const { data, error } = await supabase.functions.invoke('alexander-suite', {
        body: {
          action: 'get_protection_status',
          projectId,
        },
      });

      if (error) throw error;
      setStatus(data);
    } catch (error) {
      console.error('Failed to fetch protection status:', error);
      await reportErrorToBackend(error, 'get_protection_status', { projectId });
    } finally {
      setIsLoading(false);
    }
  }, [user, projectId]);

  const activateProtection = useCallback(async (tier: ProtectionTier = 'shield') => {
    if (!user) {
      toast.error('Please sign in to activate protection');
      return null;
    }

    setIsLoading(true);
    try {
      const { data, error } = await supabase.functions.invoke('alexander-suite', {
        body: {
          action: 'activate_protection',
          projectId,
          tier,
        },
      });

      if (error) throw error;

      toast.success(`${TIER_DETAILS[tier].name} Protection Activated!`, {
        description: 'Your project is now protected by Alexander',
      });

      await fetchStatus();
      return data.subscription;
    } catch (error) {
      console.error('Failed to activate protection:', error);
      await reportErrorToBackend(error, 'activate_protection', { projectId, tier });
      toast.error('Failed to activate protection');
      return null;
    } finally {
      setIsLoading(false);
    }
  }, [user, projectId, fetchStatus]);

  const runScan = useCallback(async () => {
    if (!status?.subscription) {
      toast.error('No active protection subscription');
      return null;
    }

    setIsScanning(true);
    try {
      const { data, error } = await supabase.functions.invoke('alexander-suite', {
        body: {
          action: 'run_scan',
          subscriptionId: status.subscription.id,
        },
      });

      if (error) throw error;

      const score = data.healthScore?.overall || 0;
      toast.success(`Scan Complete: ${score}/100`, {
        description: `Found ${data.scanResults?.issuesFound || 0} issues`,
      });

      await fetchStatus();
      return data;
    } catch (error) {
      console.error('Failed to run scan:', error);
      await reportErrorToBackend(error, 'run_scan', { subscriptionId: status?.subscription?.id });
      toast.error('Scan failed');
      return null;
    } finally {
      setIsScanning(false);
    }
  }, [status, fetchStatus]);

  const executeHealing = useCallback(async (actionId?: string) => {
    if (!status?.subscription) {
      toast.error('No active protection subscription');
      return null;
    }

    setIsLoading(true);
    try {
      const { data, error } = await supabase.functions.invoke('alexander-suite', {
        body: {
          action: 'execute_healing',
          subscriptionId: status.subscription.id,
          healingActionId: actionId,
        },
      });

      if (error) throw error;

      const successCount = data.healingResults?.filter((r: any) => r.status === 'success').length || 0;
      toast.success(`Healing Complete`, {
        description: `${successCount} actions executed successfully`,
      });

      await fetchStatus();
      return data;
    } catch (error) {
      console.error('Failed to execute healing:', error);
      await reportErrorToBackend(error, 'execute_healing', { 
        subscriptionId: status?.subscription?.id, 
        actionId 
      });
      toast.error('Healing failed');
      return null;
    } finally {
      setIsLoading(false);
    }
  }, [status, fetchStatus]);

  const fetchEvents = useCallback(async () => {
    if (!status?.subscription) return;

    try {
      const { data, error } = await supabase.functions.invoke('alexander-suite', {
        body: {
          action: 'get_events',
          subscriptionId: status.subscription.id,
        },
      });

      if (error) throw error;
      setEvents(data.events || []);
    } catch (error) {
      console.error('Failed to fetch events:', error);
      await reportErrorToBackend(error, 'get_events', { subscriptionId: status?.subscription?.id });
    }
  }, [status]);

  const fetchHealingActions = useCallback(async () => {
    try {
      const tier = status?.subscription?.tier || 'shield';
      const { data, error } = await supabase.functions.invoke('alexander-suite', {
        body: {
          action: 'get_healing_actions',
          tier,
        },
      });

      if (error) throw error;
      setHealingActions(data.actions || []);
    } catch (error) {
      console.error('Failed to fetch healing actions:', error);
      await reportErrorToBackend(error, 'get_healing_actions', { tier: status?.subscription?.tier });
    }
  }, [status]);

  const updateConfig = useCallback(async (config: Partial<ProtectionConfig>) => {
    if (!status?.subscription) {
      toast.error('No active protection subscription');
      return false;
    }

    try {
      const { error } = await supabase.functions.invoke('alexander-suite', {
        body: {
          action: 'update_config',
          subscriptionId: status.subscription.id,
          config,
        },
      });

      if (error) throw error;

      toast.success('Configuration updated');
      await fetchStatus();
      return true;
    } catch (error) {
      console.error('Failed to update config:', error);
      await reportErrorToBackend(error, 'update_config', { 
        subscriptionId: status?.subscription?.id, 
        config 
      });
      toast.error('Failed to update configuration');
      return false;
    }
  }, [status, fetchStatus]);

  const deactivateProtection = useCallback(async () => {
    if (!status?.subscription) return false;

    try {
      const { error } = await supabase.functions.invoke('alexander-suite', {
        body: {
          action: 'deactivate_protection',
          subscriptionId: status.subscription.id,
        },
      });

      if (error) throw error;

      toast.success('Protection deactivated');
      setStatus({ protected: false });
      return true;
    } catch (error) {
      console.error('Failed to deactivate:', error);
      await reportErrorToBackend(error, 'deactivate_protection', { 
        subscriptionId: status?.subscription?.id 
      });
      toast.error('Failed to deactivate protection');
      return false;
    }
  }, [status]);

  const getEmbedCode = useCallback(() => {
    if (!status?.subscription?.protection_badges) return '';

    const badge = status.subscription.protection_badges;
    const baseUrl = window.location.origin;
    
    return `<a href="${baseUrl}/verify-protection/${badge.verification_token}" target="_blank" rel="noopener">
  <img src="${baseUrl}/api/badge/${badge.verification_token}" alt="Protected by Alexander" />
</a>`;
  }, [status]);

  useEffect(() => {
    if (user) {
      fetchStatus();
    }
  }, [user, fetchStatus]);

  useEffect(() => {
    if (status?.subscription) {
      fetchEvents();
      fetchHealingActions();
    }
  }, [status?.subscription?.id, fetchEvents, fetchHealingActions]);

  return {
    // State
    isLoading,
    isScanning,
    status,
    events,
    healingActions,
    tierDetails: TIER_DETAILS,
    
    // Actions
    activateProtection,
    runScan,
    executeHealing,
    updateConfig,
    deactivateProtection,
    fetchStatus,
    fetchEvents,
    getEmbedCode,
    
    // Computed
    isProtected: status?.protected || false,
    currentTier: status?.subscription?.tier || null,
    healthScore: status?.healthScore?.overall_score || null,
  };
}
