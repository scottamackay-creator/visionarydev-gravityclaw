import { useState, useEffect, useCallback } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/contexts/AuthContext';
import { type SkillMode } from '@/data/tutorialContent';

interface SkillLevelState {
  skillLevel: SkillMode;
  projectsCompleted: number;
  badges: string[];
  loading: boolean;
}

export function useSkillLevel() {
  const { user } = useAuth();
  const [state, setState] = useState<SkillLevelState>({
    skillLevel: 'beginner',
    projectsCompleted: 0,
    badges: [],
    loading: true
  });

  // Helper to check if user is in beginner mode
  const isBeginnerMode = state.skillLevel === 'beginner';

  // Load skill level from profile
  useEffect(() => {
    if (!user) {
      setState(prev => ({ ...prev, loading: false }));
      return;
    }

    const loadSkillLevel = async () => {
      const { data, error } = await supabase
        .from('profiles')
        .select('skill_level, projects_completed, badges')
        .eq('user_id', user.id)
        .maybeSingle();

      if (!error && data) {
        // Map old 'tutorial' value to 'beginner'
        let skillLevel = (data.skill_level as SkillMode) || 'beginner';
        if (skillLevel === 'tutorial' as any) {
          skillLevel = 'beginner';
        }
        
        setState({
          skillLevel,
          projectsCompleted: data.projects_completed || 0,
          badges: data.badges || [],
          loading: false
        });
      } else {
        setState(prev => ({ ...prev, loading: false }));
      }
    };

    loadSkillLevel();
  }, [user]);

  // All modes are unlocked - free selection
  const getUnlockedModes = useCallback((): SkillMode[] => {
    return ['beginner', 'pro', 'mad'];
  }, []);

  // All modes are always unlocked
  const isModeUnlocked = useCallback((_mode: SkillMode): boolean => {
    return true;
  }, []);

  // Get recommended mode based on experience
  const getRecommendedMode = useCallback((): SkillMode => {
    if (state.projectsCompleted >= 5) return 'mad';
    if (state.projectsCompleted >= 3) return 'pro';
    return 'beginner';
  }, [state.projectsCompleted]);

  // Update skill level
  const setSkillLevel = useCallback(async (level: SkillMode) => {
    if (!user) return false;

    const { error } = await supabase
      .from('profiles')
      .update({ skill_level: level })
      .eq('user_id', user.id);

    if (!error) {
      setState(prev => ({ ...prev, skillLevel: level }));
      return true;
    }
    return false;
  }, [user]);

  // Increment projects completed
  const incrementProjectsCompleted = useCallback(async () => {
    if (!user) return false;

    const newCount = state.projectsCompleted + 1;
    const newBadges = [...state.badges];

    // Check for milestone badges
    if (newCount >= 3 && !newBadges.includes('rising-star')) {
      newBadges.push('rising-star');
    }
    if (newCount >= 5 && !newBadges.includes('power-user')) {
      newBadges.push('power-user');
      if (!newBadges.includes('mad-genius')) {
        newBadges.push('mad-genius');
      }
    }

    const { error } = await supabase
      .from('profiles')
      .update({ 
        projects_completed: newCount,
        badges: newBadges
      })
      .eq('user_id', user.id);

    if (!error) {
      setState(prev => ({ 
        ...prev, 
        projectsCompleted: newCount,
        badges: newBadges
      }));
      return true;
    }
    return false;
  }, [user, state.projectsCompleted, state.badges]);

  return {
    ...state,
    isBeginnerMode,
    unlockedModes: getUnlockedModes(),
    isModeUnlocked,
    recommendedMode: getRecommendedMode(),
    setSkillLevel,
    incrementProjectsCompleted
  };
}
