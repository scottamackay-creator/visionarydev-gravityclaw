import { useState, useEffect, useCallback } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/contexts/AuthContext';
import { toast } from 'sonner';
import confetti from 'canvas-confetti';

// Achievement definitions
export const ACHIEVEMENTS = {
  // Getting Started
  FIRST_PROJECT: {
    id: 'first_project',
    name: 'Hello World',
    description: 'Create your first project',
    icon: '👋',
    xpReward: 50
  },
  FIRST_PUBLISH: {
    id: 'first_publish',
    name: 'Going Live',
    description: 'Publish your first website',
    icon: '🚀',
    xpReward: 100
  },
  FIRST_CHAT: {
    id: 'first_chat',
    name: 'Conversation Starter',
    description: 'Send your first message to Grok',
    icon: '💬',
    xpReward: 25
  },

  // Speed Achievements
  SPEED_DEMON: {
    id: 'speed_demon',
    name: 'Speed Demon',
    description: 'Complete a project in under 30 minutes',
    icon: '⚡',
    xpReward: 150
  },
  QUICK_DRAW: {
    id: 'quick_draw',
    name: 'Quick Draw',
    description: 'Get a preview in under 2 minutes',
    icon: '🏃',
    xpReward: 50
  },

  // Quality Achievements
  PIXEL_PERFECT: {
    id: 'pixel_perfect',
    name: 'Pixel Perfect',
    description: 'Achieve a health score of 95+',
    icon: '✨',
    xpReward: 200
  },
  SEO_MASTER: {
    id: 'seo_master',
    name: 'SEO Master',
    description: 'Get a perfect SEO score',
    icon: '🔍',
    xpReward: 100
  },
  SECURITY_FIRST: {
    id: 'security_first',
    name: 'Security First',
    description: 'Get a perfect security score',
    icon: '🛡️',
    xpReward: 100
  },

  // Consistency Achievements
  STREAK_3: {
    id: 'streak_3',
    name: 'On a Roll',
    description: 'Build 3 days in a row',
    icon: '🔥',
    xpReward: 75
  },
  STREAK_7: {
    id: 'streak_7',
    name: 'Week Warrior',
    description: 'Build 7 days in a row',
    icon: '💪',
    xpReward: 150
  },
  STREAK_30: {
    id: 'streak_30',
    name: 'Month Master',
    description: 'Build 30 days in a row',
    icon: '🏆',
    xpReward: 500
  },

  // Project Milestones
  PROJECTS_3: {
    id: 'projects_3',
    name: 'Rising Star',
    description: 'Complete 3 projects',
    icon: '⭐',
    xpReward: 100
  },
  PROJECTS_5: {
    id: 'projects_5',
    name: 'Power User',
    description: 'Complete 5 projects',
    icon: '🌟',
    xpReward: 200
  },
  PROJECTS_10: {
    id: 'projects_10',
    name: 'Prolific Creator',
    description: 'Complete 10 projects',
    icon: '💎',
    xpReward: 500
  },

  // Special
  NIGHT_OWL: {
    id: 'night_owl',
    name: 'Night Owl',
    description: 'Build between midnight and 5am',
    icon: '🦉',
    xpReward: 50
  },
  EARLY_BIRD: {
    id: 'early_bird',
    name: 'Early Bird',
    description: 'Build before 7am',
    icon: '🐦',
    xpReward: 50
  },
  WEEKEND_WARRIOR: {
    id: 'weekend_warrior',
    name: 'Weekend Warrior',
    description: 'Complete a project on the weekend',
    icon: '🎮',
    xpReward: 75
  },

  // Moderator Achievements
  FIRST_MODERATION: {
    id: 'first_moderation',
    name: 'First Guardian Act',
    description: 'Complete your first moderation action',
    icon: '🛡️',
    xpReward: 50
  },
  MOD_STREAK_7: {
    id: 'mod_streak_7',
    name: 'Vigilant Guardian',
    description: '7 consecutive days of moderation activity',
    icon: '⚔️',
    xpReward: 150
  },
  MENTOR_FIRST: {
    id: 'mentor_first',
    name: 'Guide of Light',
    description: 'Mentor your first user',
    icon: '🌟',
    xpReward: 100
  },
  KB_CONTRIBUTOR: {
    id: 'kb_contributor',
    name: 'Knowledge Keeper',
    description: 'Contribute to the knowledge base',
    icon: '📚',
    xpReward: 75
  },
  GUARDIAN_ELITE: {
    id: 'guardian_elite',
    name: 'Guardian Elite',
    description: 'Reach the highest Guardian tier',
    icon: '👑',
    xpReward: 500
  },

  // Tester Achievements
  FIRST_BUG: {
    id: 'first_bug',
    name: 'Bug Spotter',
    description: 'Report your first bug',
    icon: '🔍',
    xpReward: 25
  },
  BUG_ACCEPTED: {
    id: 'bug_accepted',
    name: 'Sharp Eye',
    description: 'Have your first bug confirmed',
    icon: '🎯',
    xpReward: 100
  },
  CRITICAL_FIND: {
    id: 'critical_find',
    name: 'Critical Discovery',
    description: 'Find a critical severity bug',
    icon: '💥',
    xpReward: 250
  },
  PERFECT_COHORT: {
    id: 'perfect_cohort',
    name: 'Perfect Pioneer',
    description: 'Complete cohort with 90%+ acceptance rate',
    icon: '🏅',
    xpReward: 300
  },
  TOP_TESTER: {
    id: 'top_tester',
    name: 'Elite Pioneer',
    description: 'Finish in the top 3 of your cohort',
    icon: '🏆',
    xpReward: 200
  },

  // Synthetic Testing Achievements
  FIRST_SYNTHETIC_RUN: {
    id: 'first_synthetic_run',
    name: 'Agent Deployer',
    description: 'Run your first synthetic test',
    icon: '🤖',
    xpReward: 50
  },
  SYNTHETIC_CERTIFIED: {
    id: 'synthetic_certified',
    name: 'Launch Ready',
    description: 'Pass all synthetic tests with 80%+ score',
    icon: '✅',
    xpReward: 200
  },
  CHAOS_SURVIVOR: {
    id: 'chaos_survivor',
    name: 'Chaos Survivor',
    description: 'Your project survived the Chaos Gremlin',
    icon: '👹',
    xpReward: 150
  },
  BUG_HUNTER_10: {
    id: 'bug_hunter_10',
    name: 'Bug Hunter',
    description: 'Fix 10 bugs found by synthetic agents',
    icon: '🔧',
    xpReward: 100
  },
  ZERO_CRITICAL: {
    id: 'zero_critical',
    name: 'Bulletproof',
    description: 'Pass synthetic tests with zero critical findings',
    icon: '🛡️',
    xpReward: 250
  },
} as const;

export type AchievementId = keyof typeof ACHIEVEMENTS;

interface UserAchievement {
  id: string;
  achievementId: string;
  achievementName: string;
  achievementDescription: string | null;
  achievementIcon: string;
  xpReward: number;
  earnedAt: string;
}

interface AchievementsState {
  achievements: UserAchievement[];
  loading: boolean;
}

export function useAchievements() {
  const { user } = useAuth();
  const [state, setState] = useState<AchievementsState>({
    achievements: [],
    loading: true
  });

  // Load earned achievements
  useEffect(() => {
    if (!user) {
      setState(prev => ({ ...prev, loading: false }));
      return;
    }

    const loadAchievements = async () => {
      const { data, error } = await supabase
        .from('user_achievements')
        .select('*')
        .eq('user_id', user.id)
        .order('earned_at', { ascending: false });

      if (!error && data) {
        setState({
          achievements: data.map(a => ({
            id: a.id,
            achievementId: a.achievement_id,
            achievementName: a.achievement_name,
            achievementDescription: a.achievement_description,
            achievementIcon: a.achievement_icon ?? '🏆',
            xpReward: a.xp_reward ?? 0,
            earnedAt: a.earned_at
          })),
          loading: false
        });
      } else {
        setState(prev => ({ ...prev, loading: false }));
      }
    };

    loadAchievements();
  }, [user]);

  // Check if achievement is already earned
  const hasAchievement = useCallback((achievementId: string): boolean => {
    return state.achievements.some(a => a.achievementId === achievementId);
  }, [state.achievements]);

  // Award achievement with celebration
  const awardAchievement = useCallback(async (achievementKey: AchievementId): Promise<boolean> => {
    if (!user) return false;

    const achievement = ACHIEVEMENTS[achievementKey];
    if (hasAchievement(achievement.id)) return false;

    const { error } = await supabase
      .from('user_achievements')
      .insert({
        user_id: user.id,
        achievement_id: achievement.id,
        achievement_name: achievement.name,
        achievement_description: achievement.description,
        achievement_icon: achievement.icon,
        xp_reward: achievement.xpReward
      });

    if (!error) {
      const newAchievement: UserAchievement = {
        id: crypto.randomUUID(),
        achievementId: achievement.id,
        achievementName: achievement.name,
        achievementDescription: achievement.description,
        achievementIcon: achievement.icon,
        xpReward: achievement.xpReward,
        earnedAt: new Date().toISOString()
      };

      setState(prev => ({
        ...prev,
        achievements: [newAchievement, ...prev.achievements]
      }));

      // Celebration!
      confetti({
        particleCount: 100,
        spread: 70,
        origin: { y: 0.6 }
      });

      toast.success('🏆 Achievement Unlocked!', {
        description: `${achievement.icon} ${achievement.name}: ${achievement.description}`,
        duration: 5000
      });

      return true;
    }
    return false;
  }, [user, hasAchievement]);

  // Check time-based achievements
  const checkTimeAchievements = useCallback(async () => {
    const hour = new Date().getHours();
    const day = new Date().getDay();
    
    if (hour >= 0 && hour < 5) {
      await awardAchievement('NIGHT_OWL');
    }
    if (hour >= 5 && hour < 7) {
      await awardAchievement('EARLY_BIRD');
    }
    if (day === 0 || day === 6) {
      await awardAchievement('WEEKEND_WARRIOR');
    }
  }, [awardAchievement]);

  // Check streak achievements
  const checkStreakAchievements = useCallback(async (streakDays: number) => {
    if (streakDays >= 3) await awardAchievement('STREAK_3');
    if (streakDays >= 7) await awardAchievement('STREAK_7');
    if (streakDays >= 30) await awardAchievement('STREAK_30');
  }, [awardAchievement]);

  // Check project count achievements
  const checkProjectAchievements = useCallback(async (projectCount: number) => {
    if (projectCount >= 1) await awardAchievement('FIRST_PROJECT');
    if (projectCount >= 3) await awardAchievement('PROJECTS_3');
    if (projectCount >= 5) await awardAchievement('PROJECTS_5');
    if (projectCount >= 10) await awardAchievement('PROJECTS_10');
  }, [awardAchievement]);

  return {
    ...state,
    hasAchievement,
    awardAchievement,
    checkTimeAchievements,
    checkStreakAchievements,
    checkProjectAchievements,
    allAchievements: ACHIEVEMENTS,
    earnedCount: state.achievements.length,
    totalCount: Object.keys(ACHIEVEMENTS).length
  };
}
