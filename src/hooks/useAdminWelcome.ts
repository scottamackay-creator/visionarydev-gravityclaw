import { useState, useEffect, useCallback } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/contexts/AuthContext';
import { useGrokPresence, GrokObservation } from './useGrokPresence';
import { useSecurityEvents, SecurityStats } from './useSecurityEvents';
import {
  getRandomJoke,
  getRandomMotivation,
  getRandomObservation,
  getTimeBasedGreeting,
  getStatusReaction,
  getConversationContinuer,
} from '@/data/grokHumor';

export type PersonalityMode = 'professional' | 'friendly' | 'quirky' | 'supportive';

export interface SiteHealthSummary {
  database: { latency: number; status: 'healthy' | 'warning' | 'error' };
  storage: { latency: number; status: 'healthy' | 'warning' | 'error' };
  auth: { latency: number; status: 'healthy' | 'warning' | 'error' };
  overall: 'healthy' | 'warning' | 'error';
}

export interface WelcomeMessage {
  greeting: string;
  statusSummary: string | null;
  securitySummary: string | null;
  observationsSummary: string | null;
  humorElement: string | null;
  conversationStarter: string;
  fullMessage: string;
  healthData: SiteHealthSummary | null;
  securityData: SecurityStats | null;
  observations: GrokObservation[];
  loading?: boolean; // Flag for progressive loading
}

export interface AdminWelcomeConfig {
  personalityMode: PersonalityMode;
  includeJokes: boolean;
  includeStatus: boolean;
  includeSecurity: boolean;
  includeObservations: boolean;
}

const DEFAULT_CONFIG: AdminWelcomeConfig = {
  personalityMode: 'friendly',
  includeJokes: true,
  includeStatus: true,
  includeSecurity: true,
  includeObservations: true,
};

function getTimeOfDay(): 'morning' | 'afternoon' | 'evening' | 'night' {
  const hour = new Date().getHours();
  if (hour >= 5 && hour < 12) return 'morning';
  if (hour >= 12 && hour < 17) return 'afternoon';
  if (hour >= 17 && hour < 21) return 'evening';
  return 'night';
}

export function useAdminWelcome(config: Partial<AdminWelcomeConfig> = {}) {
  const { user, session } = useAuth();
  const { welcomeContext, observations, loading: presenceLoading } = useGrokPresence('admin-chat');
  const { stats: securityStats, loading: securityLoading } = useSecurityEvents();
  
  const [welcomeMessage, setWelcomeMessage] = useState<WelcomeMessage | null>(null);
  const [healthData, setHealthData] = useState<SiteHealthSummary | null>(null);
  const [loading, setLoading] = useState(true);
  const [hasShownWelcome, setHasShownWelcome] = useState(false);
  const [lastGreetingTime, setLastGreetingTime] = useState<Date | null>(null);

  const mergedConfig = { ...DEFAULT_CONFIG, ...config };

  // Generate instant greeting immediately (no async calls)
  const generateInstantGreeting = useCallback((): WelcomeMessage => {
    const timeOfDay = getTimeOfDay();
    const userName = welcomeContext?.nickname || welcomeContext?.userName || '';
    const nameStr = userName ? `, ${userName}` : '';
    
    let greeting = getTimeBasedGreeting(timeOfDay);
    if (mergedConfig.personalityMode === 'professional') {
      greeting = `Good ${timeOfDay}${nameStr}.`;
    } else if (mergedConfig.personalityMode === 'quirky') {
      greeting += ` ${nameStr}! Ready to make some digital magic? ✨`;
    } else if (mergedConfig.personalityMode === 'supportive') {
      greeting = `So glad you're here${nameStr}! 💙`;
    } else {
      greeting += nameStr + '!';
    }

    return {
      greeting,
      statusSummary: null,
      securitySummary: null,
      observationsSummary: null,
      humorElement: null,
      conversationStarter: "Just a moment while I check on things...",
      fullMessage: greeting + "\n\nJust a moment while I check on things...",
      healthData: null,
      securityData: null,
      observations: [],
      loading: true, // Flag to show loading state
    } as WelcomeMessage & { loading?: boolean };
  }, [welcomeContext, mergedConfig.personalityMode]);

  // Show instant greeting immediately on mount
  useEffect(() => {
    if (!welcomeMessage) {
      const instant = generateInstantGreeting();
      setWelcomeMessage(instant);
    }
  }, []);

  // Fetch site health
  const fetchSiteHealth = useCallback(async (): Promise<SiteHealthSummary | null> => {
    if (!session?.access_token) return null;

    try {
      const response = await fetch(
        `${import.meta.env.VITE_SUPABASE_URL}/functions/v1/site-health`,
        {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${session.access_token}`,
          },
          body: JSON.stringify({ action: 'check' }),
        }
      );

      if (response.ok) {
        const data = await response.json();
        return {
          database: {
            latency: data.database?.latency || 0,
            status: data.database?.status === 'healthy' ? 'healthy' : 
                   data.database?.status === 'warning' ? 'warning' : 'error',
          },
          storage: {
            latency: data.storage?.latency || 0,
            status: data.storage?.status === 'healthy' ? 'healthy' : 
                   data.storage?.status === 'warning' ? 'warning' : 'error',
          },
          auth: {
            latency: data.auth?.latency || 0,
            status: data.auth?.status === 'healthy' ? 'healthy' : 
                   data.auth?.status === 'warning' ? 'warning' : 'error',
          },
          overall: data.overall || 'healthy',
        };
      }
    } catch (error) {
      console.error('Failed to fetch site health:', error);
    }
    return null;
  }, [session?.access_token]);

  // Generate the welcome message
  const generateWelcome = useCallback(async (): Promise<WelcomeMessage> => {
    const timeOfDay = getTimeOfDay();
    const userName = welcomeContext?.nickname || welcomeContext?.userName || '';
    const nameStr = userName ? `, ${userName}` : '';
    
    // Get health data
    const health = await fetchSiteHealth();
    setHealthData(health);

    // Determine status level
    const hasIssues = observations.filter(o => o.observation_type === 'issue').length > 0 ||
                      (securityStats?.severityCounts?.critical ?? 0) > 0 ||
                      (securityStats?.severityCounts?.high ?? 0) > 0;
    const hasWarnings = (securityStats?.severityCounts?.medium ?? 0) > 0 ||
                        observations.length > 0;

    // Build greeting based on personality
    let greeting = getTimeBasedGreeting(timeOfDay);
    
    if (mergedConfig.personalityMode === 'professional') {
      greeting = `Good ${timeOfDay}${nameStr}.`;
    } else if (mergedConfig.personalityMode === 'quirky') {
      greeting += ` ${nameStr}! Ready to make some digital magic? ✨`;
    } else if (mergedConfig.personalityMode === 'supportive') {
      greeting = `So glad you're here${nameStr}! 💙`;
    } else {
      greeting += nameStr + '!';
    }

    // Status summary
    let statusSummary: string | null = null;
    if (mergedConfig.includeStatus && health) {
      const statusType = health.overall === 'healthy' ? 'allHealthy' : 
                        health.overall === 'warning' ? 'hasWarnings' : 'hasIssues';
      
      if (mergedConfig.personalityMode === 'professional') {
        statusSummary = `📊 System Status: DB ${health.database.latency}ms | Auth ${health.auth.latency}ms | Storage ${health.storage.latency}ms`;
      } else {
        statusSummary = `📊 Quick Status:\n• Database: ${health.database.latency}ms ${health.database.status === 'healthy' ? '✅' : '⚠️'}\n• Auth: ${health.auth.latency}ms ${health.auth.status === 'healthy' ? '✅' : '⚠️'}\n• Storage: ${health.storage.latency}ms ${health.storage.status === 'healthy' ? '✅' : '⚠️'}\n\n${getStatusReaction(statusType)}`;
      }
    }

    // Security summary
    let securitySummary: string | null = null;
    if (mergedConfig.includeSecurity && securityStats) {
      const total = securityStats.events24h || 0;
      const critical = securityStats.severityCounts?.critical || 0;
      const high = securityStats.severityCounts?.high || 0;
      const medium = securityStats.severityCounts?.medium || 0;
      
      if (critical > 0 || high > 0) {
        securitySummary = `🔒 Security Alert: ${critical > 0 ? `${critical} critical, ` : ''}${high > 0 ? `${high} high priority` : ''} events need attention!`;
      } else if (total > 0) {
        securitySummary = `🔒 Security (24h): ${total} event${total !== 1 ? 's' : ''} logged - all manageable. ✓`;
      } else {
        securitySummary = `🔒 Security: All quiet - 0 events in the last 24 hours. 🛡️`;
      }
    }

    // Observations summary
    let observationsSummary: string | null = null;
    if (mergedConfig.includeObservations && observations.length > 0) {
      const issues = observations.filter(o => o.observation_type === 'issue');
      const suggestions = observations.filter(o => o.observation_type === 'suggestion');
      const completions = observations.filter(o => o.observation_type === 'completion');
      
      const parts: string[] = [];
      if (completions.length > 0) {
        parts.push(`✅ ${completions.length} task${completions.length !== 1 ? 's' : ''} completed`);
      }
      if (issues.length > 0) {
        parts.push(`⚠️ ${issues.length} issue${issues.length !== 1 ? 's' : ''} to review`);
      }
      if (suggestions.length > 0) {
        parts.push(`💡 ${suggestions.length} suggestion${suggestions.length !== 1 ? 's' : ''}`);
      }
      
      if (parts.length > 0) {
        observationsSummary = `📌 While you were away:\n${parts.join('\n')}`;
      }
    }

    // Humor element
    let humorElement: string | null = null;
    if (mergedConfig.includeJokes && mergedConfig.personalityMode !== 'professional') {
      if (mergedConfig.personalityMode === 'quirky') {
        humorElement = Math.random() > 0.5 ? getRandomJoke() : getRandomObservation();
      } else if (mergedConfig.personalityMode === 'supportive') {
        humorElement = getRandomMotivation();
      } else {
        // Friendly mode - occasional joke
        if (Math.random() > 0.7) {
          humorElement = getRandomJoke();
        }
      }
    }

    // Conversation starter
    const conversationStarter = getConversationContinuer();

    // Build full message
    const messageParts: string[] = [greeting];
    
    if (statusSummary) messageParts.push('', statusSummary);
    if (securitySummary) messageParts.push('', securitySummary);
    if (observationsSummary) messageParts.push('', observationsSummary);
    if (humorElement) messageParts.push('', `💭 ${humorElement}`);
    messageParts.push('', conversationStarter);

    const fullMessage = messageParts.join('\n');

    return {
      greeting,
      statusSummary,
      securitySummary,
      observationsSummary,
      humorElement,
      conversationStarter,
      fullMessage,
      healthData: health,
      securityData: securityStats,
      observations,
    };
  }, [welcomeContext, observations, securityStats, mergedConfig, fetchSiteHealth]);

  // Generate full welcome once data loads
  useEffect(() => {
    if (presenceLoading || securityLoading) return;
    
    // Check if we should show a fresh greeting (every 30 minutes)
    const shouldRefresh = !lastGreetingTime || 
      (Date.now() - lastGreetingTime.getTime()) > 30 * 60 * 1000;
    
    if (!shouldRefresh && hasShownWelcome) return;

    const generate = async () => {
      setLoading(true);
      
      // Ensure minimum 2 second loading display for smooth UX
      const startTime = Date.now();
      const message = await generateWelcome();
      const elapsed = Date.now() - startTime;
      const minDelay = 2000; // 2 seconds minimum
      
      if (elapsed < minDelay) {
        await new Promise(resolve => setTimeout(resolve, minDelay - elapsed));
      }
      
      setWelcomeMessage(message);
      setLoading(false);
      setLastGreetingTime(new Date());
    };

    generate();
  }, [presenceLoading, securityLoading, hasShownWelcome, generateWelcome, lastGreetingTime]);

  // Mark welcome as shown
  const markWelcomeShown = useCallback(() => {
    setHasShownWelcome(true);
  }, []);

  // Regenerate welcome
  const regenerateWelcome = useCallback(async () => {
    setLoading(true);
    const message = await generateWelcome();
    setWelcomeMessage(message);
    setLoading(false);
    return message;
  }, [generateWelcome]);

  // Update personality mode
  const setPersonalityMode = useCallback(async (mode: PersonalityMode) => {
    if (!user?.id) return;

    try {
      await supabase
        .from('grok_presence_state')
        .upsert({
          user_id: user.id,
          greeting_style: mode === 'professional' ? 'professional' : 
                         mode === 'supportive' ? 'friendly' : 
                         mode === 'quirky' ? 'casual' : 'friendly',
        }, { onConflict: 'user_id' });
    } catch (error) {
      console.error('Failed to update personality mode:', error);
    }
  }, [user?.id]);

  return {
    welcomeMessage,
    healthData,
    loading: loading || presenceLoading || securityLoading,
    hasShownWelcome,
    markWelcomeShown,
    regenerateWelcome,
    setPersonalityMode,
    config: mergedConfig,
  };
}
