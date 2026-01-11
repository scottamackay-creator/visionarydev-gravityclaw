import { useState, useEffect, useCallback } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/contexts/AuthContext';
import { toast } from 'sonner';

// XP thresholds for each level
const LEVEL_THRESHOLDS = [
  0,      // Level 1
  100,    // Level 2
  300,    // Level 3
  600,    // Level 4
  1000,   // Level 5
  1500,   // Level 6
  2200,   // Level 7
  3000,   // Level 8
  4000,   // Level 9
  5500,   // Level 10
];

const LEVEL_NAMES = [
  'Novice',
  'Builder',
  'Creator',
  'Architect',
  'Engineer',
  'Innovator',
  'Master',
  'Visionary',
  'Legend',
  'Transcendent'
];

// XP rewards for different actions
export const XP_REWARDS = {
  SEND_MESSAGE: 5,
  GENERATE_PREVIEW: 15,
  PUBLISH_PROJECT: 100,
  COMPLETE_TUTORIAL: 75,
  FIRST_PROJECT: 50,
  DAILY_LOGIN: 25,
  STREAK_BONUS: 10, // Per day
  COMPLETE_CHALLENGE: 50,
  EARN_ACHIEVEMENT: 25,
};

interface XPState {
  xpPoints: number;
  level: number;
  streakDays: number;
  lastActiveAt: string | null;
  loading: boolean;
}

export function useXPSystem() {
  const { user } = useAuth();
  const [state, setState] = useState<XPState>({
    xpPoints: 0,
    level: 1,
    streakDays: 0,
    lastActiveAt: null,
    loading: true
  });

  // Calculate level from XP
  const getLevelFromXP = useCallback((xp: number): number => {
    for (let i = LEVEL_THRESHOLDS.length - 1; i >= 0; i--) {
      if (xp >= LEVEL_THRESHOLDS[i]) {
        return i + 1;
      }
    }
    return 1;
  }, []);

  // Get XP needed for next level
  const getXPForNextLevel = useCallback((currentLevel: number): number => {
    if (currentLevel >= LEVEL_THRESHOLDS.length) return 0;
    return LEVEL_THRESHOLDS[currentLevel];
  }, []);

  // Get current level progress (0-100%)
  const getLevelProgress = useCallback((xp: number, level: number): number => {
    if (level >= LEVEL_THRESHOLDS.length) return 100;
    const currentThreshold = LEVEL_THRESHOLDS[level - 1];
    const nextThreshold = LEVEL_THRESHOLDS[level];
    const progress = ((xp - currentThreshold) / (nextThreshold - currentThreshold)) * 100;
    return Math.min(100, Math.max(0, progress));
  }, []);

  // Load XP data from profile
  useEffect(() => {
    if (!user) {
      setState(prev => ({ ...prev, loading: false }));
      return;
    }

    const loadXPData = async () => {
      const { data, error } = await supabase
        .from('profiles')
        .select('xp_points, level, streak_days, last_active_at')
        .eq('user_id', user.id)
        .maybeSingle();

      if (!error && data) {
        const xpPoints = data.xp_points ?? 0;
        const calculatedLevel = getLevelFromXP(xpPoints);
        
        setState({
          xpPoints,
          level: calculatedLevel,
          streakDays: data.streak_days ?? 0,
          lastActiveAt: data.last_active_at,
          loading: false
        });

        // Update streak if needed
        await checkAndUpdateStreak(data.last_active_at, data.streak_days ?? 0);
      } else {
        setState(prev => ({ ...prev, loading: false }));
      }
    };

    loadXPData();
  }, [user, getLevelFromXP]);

  // Check and update daily streak
  const checkAndUpdateStreak = async (lastActive: string | null, currentStreak: number) => {
    if (!user) return;

    const now = new Date();
    const today = now.toDateString();
    
    if (!lastActive) {
      // First ever activity
      await supabase
        .from('profiles')
        .update({ 
          last_active_at: now.toISOString(),
          streak_days: 1
        })
        .eq('user_id', user.id);
      
      setState(prev => ({ ...prev, streakDays: 1, lastActiveAt: now.toISOString() }));
      return;
    }

    const lastActiveDate = new Date(lastActive);
    const lastActiveDay = lastActiveDate.toDateString();
    
    if (lastActiveDay === today) {
      // Already active today
      return;
    }

    const yesterday = new Date(now);
    yesterday.setDate(yesterday.getDate() - 1);
    
    if (lastActiveDay === yesterday.toDateString()) {
      // Continuing streak
      const newStreak = currentStreak + 1;
      await supabase
        .from('profiles')
        .update({ 
          last_active_at: now.toISOString(),
          streak_days: newStreak
        })
        .eq('user_id', user.id);
      
      setState(prev => ({ ...prev, streakDays: newStreak, lastActiveAt: now.toISOString() }));
      
      // Award streak bonus XP
      if (newStreak > 1) {
        await addXP(XP_REWARDS.STREAK_BONUS * newStreak, `${newStreak}-day streak bonus! 🔥`);
      }
    } else {
      // Streak broken, start fresh
      await supabase
        .from('profiles')
        .update({ 
          last_active_at: now.toISOString(),
          streak_days: 1
        })
        .eq('user_id', user.id);
      
      setState(prev => ({ ...prev, streakDays: 1, lastActiveAt: now.toISOString() }));
    }
  };

  // Add XP and check for level up
  const addXP = useCallback(async (amount: number, reason?: string): Promise<boolean> => {
    if (!user || amount <= 0) return false;

    const newXP = state.xpPoints + amount;
    const newLevel = getLevelFromXP(newXP);
    const leveledUp = newLevel > state.level;

    const { error } = await supabase
      .from('profiles')
      .update({ 
        xp_points: newXP,
        level: newLevel
      })
      .eq('user_id', user.id);

    if (!error) {
      setState(prev => ({
        ...prev,
        xpPoints: newXP,
        level: newLevel
      }));

      // Show XP toast
      if (reason) {
        toast.success(`+${amount} XP`, {
          description: reason,
          duration: 2000
        });
      }

      // Level up celebration
      if (leveledUp) {
        toast.success(`🎉 Level Up!`, {
          description: `You're now Level ${newLevel}: ${LEVEL_NAMES[newLevel - 1]}!`,
          duration: 4000
        });
      }

      return true;
    }
    return false;
  }, [user, state.xpPoints, state.level, getLevelFromXP]);

  // Track specific actions
  const trackMessage = useCallback(async () => {
    await addXP(XP_REWARDS.SEND_MESSAGE);
  }, [addXP]);

  const trackPreviewGeneration = useCallback(async () => {
    await addXP(XP_REWARDS.GENERATE_PREVIEW, 'Preview generated');
  }, [addXP]);

  const trackPublish = useCallback(async () => {
    await addXP(XP_REWARDS.PUBLISH_PROJECT, 'Project published! 🚀');
  }, [addXP]);

  const trackTutorialComplete = useCallback(async (tutorialName: string) => {
    await addXP(XP_REWARDS.COMPLETE_TUTORIAL, `Completed ${tutorialName} tutorial`);
  }, [addXP]);

  return {
    ...state,
    levelName: LEVEL_NAMES[state.level - 1] || 'Novice',
    xpForNextLevel: getXPForNextLevel(state.level),
    levelProgress: getLevelProgress(state.xpPoints, state.level),
    addXP,
    trackMessage,
    trackPreviewGeneration,
    trackPublish,
    trackTutorialComplete,
    LEVEL_NAMES,
    LEVEL_THRESHOLDS
  };
}
