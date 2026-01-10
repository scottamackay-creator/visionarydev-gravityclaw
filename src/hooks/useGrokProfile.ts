import { useState, useEffect, useCallback } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/contexts/AuthContext';

export interface GrokProfile {
  id: string;
  user_id: string;
  communication_style: 'concise' | 'detailed' | 'balanced' | 'casual' | 'technical';
  preferred_tone: 'friendly' | 'professional' | 'playful' | 'direct';
  response_length_preference: 'short' | 'medium' | 'detailed';
  preferred_frameworks: string[];
  preferred_ui_libraries: string[];
  coding_patterns: Record<string, unknown>;
  common_project_types: string[];
  design_preferences: Record<string, unknown>;
  interaction_count: number;
  successful_completions: number;
  avg_session_length: number;
  last_topics: string[];
  current_skill_score: number;
  growth_velocity: number;
  strengths: string[];
  improvement_areas: string[];
  suggested_challenges: string[];
  created_at: string;
  updated_at: string;
}

interface GrokProfileState {
  profile: GrokProfile | null;
  loading: boolean;
  error: string | null;
}

export function useGrokProfile() {
  const { user } = useAuth();
  const [state, setState] = useState<GrokProfileState>({
    profile: null,
    loading: true,
    error: null
  });

  // Load or create profile
  useEffect(() => {
    if (!user) {
      setState({ profile: null, loading: false, error: null });
      return;
    }

    const loadProfile = async () => {
      try {
        const { data, error } = await supabase
          .from('user_grok_profiles')
          .select('*')
          .eq('user_id', user.id)
          .maybeSingle();

        if (error) throw error;

        if (data) {
          setState({ 
            profile: data as unknown as GrokProfile, 
            loading: false, 
            error: null 
          });
        } else {
          // Create new profile
          const { data: newProfile, error: createError } = await supabase
            .from('user_grok_profiles')
            .insert({ user_id: user.id })
            .select()
            .single();

          if (createError) throw createError;
          setState({ 
            profile: newProfile as unknown as GrokProfile, 
            loading: false, 
            error: null 
          });
        }
      } catch (err) {
        setState(prev => ({ 
          ...prev, 
          loading: false, 
          error: err instanceof Error ? err.message : 'Failed to load profile' 
        }));
      }
    };

    loadProfile();
  }, [user]);

  // Update communication preferences
  const updateCommunicationStyle = useCallback(async (
    style: GrokProfile['communication_style'],
    tone?: GrokProfile['preferred_tone'],
    length?: GrokProfile['response_length_preference']
  ) => {
    if (!user || !state.profile) return false;

    const updates: Record<string, string> = { communication_style: style };
    if (tone) updates.preferred_tone = tone;
    if (length) updates.response_length_preference = length;

    const { error } = await supabase
      .from('user_grok_profiles')
      .update(updates)
      .eq('user_id', user.id);

    if (!error) {
      setState(prev => ({
        ...prev,
        profile: prev.profile ? { ...prev.profile, ...updates } as GrokProfile : null
      }));
      return true;
    }
    return false;
  }, [user, state.profile]);

  // Track interaction
  const trackInteraction = useCallback(async (topic?: string) => {
    if (!user || !state.profile) return;

    const newTopics = topic 
      ? [topic, ...(state.profile.last_topics || [])].slice(0, 10)
      : state.profile.last_topics;

    await supabase
      .from('user_grok_profiles')
      .update({ 
        interaction_count: (state.profile.interaction_count || 0) + 1,
        last_topics: newTopics
      })
      .eq('user_id', user.id);

    setState(prev => ({
      ...prev,
      profile: prev.profile ? {
        ...prev.profile,
        interaction_count: prev.profile.interaction_count + 1,
        last_topics: newTopics
      } : null
    }));
  }, [user, state.profile]);

  // Track successful completion
  const trackCompletion = useCallback(async () => {
    if (!user || !state.profile) return;

    const newCount = (state.profile.successful_completions || 0) + 1;
    const newScore = Math.min(100, (state.profile.current_skill_score || 0) + 5);

    await supabase
      .from('user_grok_profiles')
      .update({ 
        successful_completions: newCount,
        current_skill_score: newScore
      })
      .eq('user_id', user.id);

    setState(prev => ({
      ...prev,
      profile: prev.profile ? {
        ...prev.profile,
        successful_completions: newCount,
        current_skill_score: newScore
      } : null
    }));
  }, [user, state.profile]);

  // Update tech preferences learned from usage
  const updateTechPreferences = useCallback(async (
    frameworks?: string[],
    uiLibraries?: string[],
    patterns?: Record<string, unknown>
  ) => {
    if (!user || !state.profile) return false;

    const updates: Record<string, unknown> = {};
    if (frameworks !== undefined) {
      updates.preferred_frameworks = frameworks;
    }
    if (uiLibraries !== undefined) {
      updates.preferred_ui_libraries = uiLibraries;
    }
    if (patterns) {
      updates.coding_patterns = { ...state.profile.coding_patterns, ...patterns };
    }

    const { error } = await supabase
      .from('user_grok_profiles')
      .update(updates)
      .eq('user_id', user.id);

    if (!error) {
      setState(prev => ({
        ...prev,
        profile: prev.profile ? { ...prev.profile, ...updates } as GrokProfile : null
      }));
      return true;
    }
    return false;
  }, [user, state.profile]);

  // Update design preferences
  const updateDesignPreferences = useCallback(async (
    designPrefs: Record<string, unknown>
  ) => {
    if (!user || !state.profile) return false;

    const { error } = await supabase
      .from('user_grok_profiles')
      .update({ design_preferences: designPrefs as unknown as import('@/integrations/supabase/types').Json })
      .eq('user_id', user.id);

    if (!error) {
      setState(prev => ({
        ...prev,
        profile: prev.profile ? { 
          ...prev.profile, 
          design_preferences: designPrefs 
        } as GrokProfile : null
      }));
      return true;
    }
    return false;
  }, [user, state.profile]);

  // Update growth metrics
  const updateGrowthMetrics = useCallback(async (
    strengths?: string[],
    improvementAreas?: string[],
    challenges?: string[]
  ) => {
    if (!user || !state.profile) return false;

    const updates: Record<string, unknown> = {};
    if (strengths) updates.strengths = strengths;
    if (improvementAreas) updates.improvement_areas = improvementAreas;
    if (challenges) updates.suggested_challenges = challenges;

    const { error } = await supabase
      .from('user_grok_profiles')
      .update(updates)
      .eq('user_id', user.id);

    if (!error) {
      setState(prev => ({
        ...prev,
        profile: prev.profile ? { ...prev.profile, ...updates } as GrokProfile : null
      }));
      return true;
    }
    return false;
  }, [user, state.profile]);

  // Auto-learn from chat messages - analyze patterns and update profile
  const learnFromMessages = useCallback(async (
    messages: Array<{ role: string; content: string }>
  ) => {
    if (!user || !state.profile || messages.length < 2) return;

    // Extract topics from user messages
    const userMessages = messages.filter(m => m.role === 'user').map(m => m.content);
    const topics = extractTopics(userMessages);
    
    // Detect frameworks and libraries mentioned
    const detectedFrameworks = detectFrameworks(userMessages.join(' '));
    const detectedLibraries = detectUiLibraries(userMessages.join(' '));
    
    // Detect project types
    const detectedProjectTypes = detectProjectTypes(userMessages.join(' '));
    
    // Update profile with learned preferences
    const updates: Record<string, unknown> = {};
    
    // Update topics
    const newTopics = [...new Set([...topics, ...(state.profile.last_topics || [])])].slice(0, 15);
    updates.last_topics = newTopics;
    
    // Merge frameworks
    if (detectedFrameworks.length > 0) {
      const existing = state.profile.preferred_frameworks || [];
      updates.preferred_frameworks = [...new Set([...existing, ...detectedFrameworks])];
    }
    
    // Merge UI libraries
    if (detectedLibraries.length > 0) {
      const existing = state.profile.preferred_ui_libraries || [];
      updates.preferred_ui_libraries = [...new Set([...existing, ...detectedLibraries])];
    }
    
    // Merge project types
    if (detectedProjectTypes.length > 0) {
      const existing = state.profile.common_project_types || [];
      updates.common_project_types = [...new Set([...existing, ...detectedProjectTypes])].slice(0, 10);
    }
    
    // Increment interaction count
    updates.interaction_count = (state.profile.interaction_count || 0) + 1;

    await supabase
      .from('user_grok_profiles')
      .update(updates)
      .eq('user_id', user.id);

    setState(prev => ({
      ...prev,
      profile: prev.profile ? { ...prev.profile, ...updates } as GrokProfile : null
    }));
  }, [user, state.profile]);

  return {
    ...state,
    updateCommunicationStyle,
    trackInteraction,
    trackCompletion,
    updateTechPreferences,
    updateDesignPreferences,
    updateGrowthMetrics,
    learnFromMessages
  };
}

// Helper functions for auto-learning

function extractTopics(messages: string[]): string[] {
  const topics: string[] = [];
  const patterns = [
    /(?:build|create|make|design|develop)\s+(?:a\s+)?(\w+(?:\s+\w+)?)/gi,
    /(\w+)\s+(?:page|component|section|form|modal|dashboard|app)/gi,
  ];
  
  for (const message of messages) {
    for (const pattern of patterns) {
      const matches = message.matchAll(pattern);
      for (const match of matches) {
        if (match[1] && match[1].length > 2) {
          topics.push(match[1].toLowerCase());
        }
      }
    }
  }
  
  return [...new Set(topics)].slice(0, 5);
}

function detectFrameworks(text: string): string[] {
  const frameworks = [
    'React', 'Vue', 'Angular', 'Svelte', 'Next.js', 'Nuxt',
    'TailwindCSS', 'Bootstrap', 'SASS', 'TypeScript', 'Node.js',
    'Express', 'Vite', 'Webpack', 'GraphQL', 'REST API'
  ];
  
  const detected: string[] = [];
  const lowerText = text.toLowerCase();
  
  for (const fw of frameworks) {
    if (lowerText.includes(fw.toLowerCase())) {
      detected.push(fw);
    }
  }
  
  return detected;
}

function detectUiLibraries(text: string): string[] {
  const libraries = [
    'shadcn', 'Material UI', 'MUI', 'Chakra UI', 'Ant Design',
    'Radix UI', 'Headless UI', 'DaisyUI', 'Mantine', 'Framer Motion'
  ];
  
  const detected: string[] = [];
  const lowerText = text.toLowerCase();
  
  for (const lib of libraries) {
    if (lowerText.includes(lib.toLowerCase())) {
      detected.push(lib === 'MUI' ? 'Material UI' : lib);
    }
  }
  
  return detected;
}

function detectProjectTypes(text: string): string[] {
  const projectTypes: Record<string, string[]> = {
    'landing page': ['landing', 'homepage', 'hero section'],
    'dashboard': ['dashboard', 'admin panel', 'analytics'],
    'e-commerce': ['store', 'shop', 'cart', 'checkout', 'product'],
    'portfolio': ['portfolio', 'showcase', 'gallery'],
    'blog': ['blog', 'article', 'post'],
    'saas': ['saas', 'subscription', 'pricing'],
    'social': ['social', 'feed', 'profile', 'community'],
    'form': ['form', 'survey', 'contact'],
  };
  
  const detected: string[] = [];
  const lowerText = text.toLowerCase();
  
  for (const [type, keywords] of Object.entries(projectTypes)) {
    if (keywords.some(kw => lowerText.includes(kw))) {
      detected.push(type);
    }
  }
  
  return detected;
}
