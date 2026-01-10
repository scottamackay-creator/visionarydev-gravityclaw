import { useState, useEffect, useCallback } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/contexts/AuthContext';
import { SKILL_MODES, type SkillMode } from '@/data/tutorialContent';

interface SkillLevelState {
  skillLevel: SkillMode;
  tutorialsCompleted: string[];
  projectsCompleted: number;
  badges: string[];
  loading: boolean;
}

export function useSkillLevel() {
  const { user } = useAuth();
  const [state, setState] = useState<SkillLevelState>({
    skillLevel: 'tutorial',
    tutorialsCompleted: [],
    projectsCompleted: 0,
    badges: [],
    loading: true
  });

  // Load skill level from profile
  useEffect(() => {
    if (!user) {
      setState(prev => ({ ...prev, loading: false }));
      return;
    }

    const loadSkillLevel = async () => {
      const { data, error } = await supabase
        .from('profiles')
        .select('skill_level, tutorials_completed, projects_completed, badges')
        .eq('user_id', user.id)
        .maybeSingle();

      if (!error && data) {
        setState({
          skillLevel: (data.skill_level as SkillMode) || 'tutorial',
          tutorialsCompleted: data.tutorials_completed || [],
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

  // All modes are now unlocked - free selection
  const getUnlockedModes = useCallback((): SkillMode[] => {
    return ['tutorial', 'beginner', 'pro', 'mad'];
  }, []);

  // All modes are always unlocked
  const isModeUnlocked = useCallback((_mode: SkillMode): boolean => {
    return true;
  }, []);

  // Get recommended mode based on experience
  const getRecommendedMode = useCallback((): SkillMode => {
    // Mad Scientist: 5+ projects
    if (state.projectsCompleted >= 5) return 'mad';
    // Pro: 3+ projects
    if (state.projectsCompleted >= 3) return 'pro';
    // Beginner: Completed at least 1 tutorial
    if (state.tutorialsCompleted.length >= 1) return 'beginner';
    // Default: Tutorial mode for new users
    return 'tutorial';
  }, [state.tutorialsCompleted, state.projectsCompleted]);

  // Update skill level - now allows any level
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

  // Mark tutorial as completed
  const completeTutorial = useCallback(async (tutorialType: string) => {
    if (!user) return false;

    const newCompleted = [...new Set([...state.tutorialsCompleted, tutorialType])];
    const newBadges = [...state.badges];

    // Add first-steps badge if this is their first tutorial
    if (state.tutorialsCompleted.length === 0 && !newBadges.includes('first-steps')) {
      newBadges.push('first-steps');
    }

    // Add tutorial-specific badge
    const tutorialBadgeMap: Record<string, string> = {
      portfolio: 'portfolio-pro',
      blog: 'blog-builder',
      saas: 'saas-master'
    };
    const tutorialBadge = tutorialBadgeMap[tutorialType];
    if (tutorialBadge && !newBadges.includes(tutorialBadge)) {
      newBadges.push(tutorialBadge);
    }

    const { error } = await supabase
      .from('profiles')
      .update({ 
        tutorials_completed: newCompleted,
        badges: newBadges
      })
      .eq('user_id', user.id);

    if (!error) {
      setState(prev => ({ 
        ...prev, 
        tutorialsCompleted: newCompleted,
        badges: newBadges
      }));
      return true;
    }
    return false;
  }, [user, state.tutorialsCompleted, state.badges]);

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

  // Skip to beginner mode for experienced users
  const skipToBeginnerMode = useCallback(async () => {
    if (!user) return false;

    const { error } = await supabase
      .from('profiles')
      .update({ 
        skill_level: 'beginner',
        tutorials_completed: ['skipped']
      })
      .eq('user_id', user.id);

    if (!error) {
      setState(prev => ({ 
        ...prev, 
        skillLevel: 'beginner',
        tutorialsCompleted: ['skipped']
      }));
      return true;
    }
    return false;
  }, [user]);

  return {
    ...state,
    unlockedModes: getUnlockedModes(),
    isModeUnlocked,
    recommendedMode: getRecommendedMode(),
    setSkillLevel,
    completeTutorial,
    incrementProjectsCompleted,
    skipToBeginnerMode
  };
}
