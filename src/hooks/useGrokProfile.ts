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
    if (frameworks) {
      const existing = state.profile.preferred_frameworks || [];
      updates.preferred_frameworks = [...new Set([...existing, ...frameworks])];
    }
    if (uiLibraries) {
      const existing = state.profile.preferred_ui_libraries || [];
      updates.preferred_ui_libraries = [...new Set([...existing, ...uiLibraries])];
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

  return {
    ...state,
    updateCommunicationStyle,
    trackInteraction,
    trackCompletion,
    updateTechPreferences,
    updateGrowthMetrics
  };
}
