import { useMemo } from 'react';
import { useSkillLevel } from './useSkillLevel';
import { useGrokProfile, type GrokProfile } from './useGrokProfile';

export interface GrowthSuggestion {
  id: string;
  type: 'challenge' | 'skill_upgrade' | 'next_step' | 'achievement';
  title: string;
  description: string;
  priority: 'high' | 'medium' | 'low';
  actionLabel: string;
  actionRoute?: string;
  icon: 'trophy' | 'rocket' | 'star' | 'zap' | 'target' | 'book' | 'code' | 'palette';
  progress?: number; // 0-100
  unlockCondition?: string;
}

function generateChallenges(
  profile: GrokProfile | null,
  projectsCompleted: number,
  tutorialsCompleted: string[]
): GrowthSuggestion[] {
  const challenges: GrowthSuggestion[] = [];
  
  // First project challenge
  if (projectsCompleted === 0) {
    challenges.push({
      id: 'first-project',
      type: 'challenge',
      title: 'Create Your First Project',
      description: 'Start your journey by creating your first web project',
      priority: 'high',
      actionLabel: 'Start Building',
      actionRoute: '/chat',
      icon: 'rocket',
      progress: 0
    });
  }

  // Tutorial challenges
  if (tutorialsCompleted.length === 0) {
    challenges.push({
      id: 'complete-tutorial',
      type: 'challenge',
      title: 'Complete a Tutorial',
      description: 'Learn the basics with a guided tutorial',
      priority: 'high',
      actionLabel: 'Start Tutorial',
      actionRoute: '/chat',
      icon: 'book',
      progress: 0
    });
  }

  // Design challenge based on preferences
  if (profile && !profile.design_preferences?.hasCustomized) {
    challenges.push({
      id: 'design-customization',
      type: 'challenge',
      title: 'Customize Your Design',
      description: 'Try changing colors, fonts, or layouts in your project',
      priority: 'medium',
      actionLabel: 'Try It',
      icon: 'palette'
    });
  }

  // Code improvement challenge
  if (projectsCompleted >= 2 && (!profile?.strengths?.includes('clean-code'))) {
    challenges.push({
      id: 'clean-code',
      type: 'challenge',
      title: 'Write Cleaner Code',
      description: 'Refactor a component to be more maintainable',
      priority: 'medium',
      actionLabel: 'Learn More',
      icon: 'code'
    });
  }

  // Streak challenge
  if (profile && profile.interaction_count > 0 && profile.interaction_count < 7) {
    challenges.push({
      id: 'daily-streak',
      type: 'challenge',
      title: '7-Day Building Streak',
      description: `Build something every day for a week (${profile.interaction_count}/7)`,
      priority: 'medium',
      actionLabel: 'Continue',
      actionRoute: '/chat',
      icon: 'zap',
      progress: Math.round((profile.interaction_count / 7) * 100)
    });
  }

  return challenges;
}

function generateSkillUpgrades(
  skillLevel: string,
  profile: GrokProfile | null,
  projectsCompleted: number
): GrowthSuggestion[] {
  const upgrades: GrowthSuggestion[] = [];

  // Suggest level upgrades
  if (skillLevel === 'tutorial' && projectsCompleted >= 1) {
    upgrades.push({
      id: 'upgrade-beginner',
      type: 'skill_upgrade',
      title: 'Ready for Beginner Mode',
      description: 'You\'ve completed enough to try beginner mode features',
      priority: 'high',
      actionLabel: 'Upgrade',
      icon: 'star'
    });
  }

  if (skillLevel === 'beginner' && projectsCompleted >= 3) {
    upgrades.push({
      id: 'upgrade-pro',
      type: 'skill_upgrade',
      title: 'Unlock Pro Mode',
      description: 'Your experience qualifies you for advanced features',
      priority: 'high',
      actionLabel: 'Go Pro',
      icon: 'trophy'
    });
  }

  if (skillLevel === 'pro' && projectsCompleted >= 5) {
    upgrades.push({
      id: 'upgrade-mad',
      type: 'skill_upgrade',
      title: 'Enter Mad Scientist Mode',
      description: 'You\'re ready for experimental features',
      priority: 'medium',
      actionLabel: 'Experiment',
      icon: 'rocket'
    });
  }

  // Framework upgrades based on usage
  if (profile && profile.preferred_frameworks.length === 0) {
    upgrades.push({
      id: 'learn-framework',
      type: 'skill_upgrade',
      title: 'Master a Framework',
      description: 'Start using React patterns in your projects',
      priority: 'medium',
      actionLabel: 'Learn',
      icon: 'code'
    });
  }

  return upgrades;
}

function generateNextSteps(
  profile: GrokProfile | null,
  projectsCompleted: number,
  tutorialsCompleted: string[]
): GrowthSuggestion[] {
  const nextSteps: GrowthSuggestion[] = [];

  // Based on recent activity
  if (profile?.last_topics?.includes('portfolio')) {
    nextSteps.push({
      id: 'continue-portfolio',
      type: 'next_step',
      title: 'Continue Your Portfolio',
      description: 'Pick up where you left off on your portfolio project',
      priority: 'high',
      actionLabel: 'Continue',
      actionRoute: '/chat',
      icon: 'target'
    });
  }

  // Suggest publishing if they have projects
  if (projectsCompleted >= 1) {
    nextSteps.push({
      id: 'publish-project',
      type: 'next_step',
      title: 'Publish Your Work',
      description: 'Share your project with the world',
      priority: 'medium',
      actionLabel: 'Publish',
      icon: 'rocket'
    });
  }

  // Suggest exploring templates
  if (tutorialsCompleted.length >= 1 && projectsCompleted < 3) {
    nextSteps.push({
      id: 'explore-templates',
      type: 'next_step',
      title: 'Try a New Template',
      description: 'Explore different project types',
      priority: 'low',
      actionLabel: 'Browse',
      actionRoute: '/dashboard',
      icon: 'palette'
    });
  }

  // Improvement areas from profile
  if (profile?.improvement_areas?.length) {
    const area = profile.improvement_areas[0];
    nextSteps.push({
      id: `improve-${area}`,
      type: 'next_step',
      title: `Improve ${area}`,
      description: `Focus on getting better at ${area}`,
      priority: 'medium',
      actionLabel: 'Practice',
      icon: 'target'
    });
  }

  return nextSteps;
}

function generateAchievements(
  profile: GrokProfile | null,
  badges: string[]
): GrowthSuggestion[] {
  const achievements: GrowthSuggestion[] = [];
  const nearMilestones: Array<{ id: string; title: string; current: number; target: number; description: string }> = [];

  // Check near-complete achievements
  if (profile) {
    if (profile.interaction_count >= 8 && profile.interaction_count < 10) {
      nearMilestones.push({
        id: 'interactions-10',
        title: 'Conversation Pro',
        current: profile.interaction_count,
        target: 10,
        description: '10 AI interactions'
      });
    }

    if (profile.successful_completions >= 4 && profile.successful_completions < 5) {
      nearMilestones.push({
        id: 'completions-5',
        title: 'Completion Master',
        current: profile.successful_completions,
        target: 5,
        description: '5 successful completions'
      });
    }

    if (profile.current_skill_score >= 40 && profile.current_skill_score < 50) {
      nearMilestones.push({
        id: 'skill-50',
        title: 'Skill Level 50',
        current: profile.current_skill_score,
        target: 50,
        description: 'Reach skill score 50'
      });
    }
  }

  // Convert near milestones to suggestions
  nearMilestones.forEach(milestone => {
    achievements.push({
      id: milestone.id,
      type: 'achievement',
      title: `Almost There: ${milestone.title}`,
      description: milestone.description,
      priority: 'low',
      actionLabel: 'Keep Going',
      icon: 'trophy',
      progress: Math.round((milestone.current / milestone.target) * 100)
    });
  });

  // Suggest next badge
  if (!badges.includes('first-steps')) {
    achievements.push({
      id: 'badge-first-steps',
      type: 'achievement',
      title: 'Earn: First Steps Badge',
      description: 'Complete your first tutorial',
      priority: 'medium',
      actionLabel: 'Start',
      actionRoute: '/chat',
      icon: 'star',
      progress: 0
    });
  }

  return achievements;
}

export function useGrowthSuggestions() {
  const { skillLevel, tutorialsCompleted, projectsCompleted, badges, loading: skillLoading } = useSkillLevel();
  const { profile, loading: profileLoading } = useGrokProfile();

  const suggestions = useMemo<GrowthSuggestion[]>(() => {
    const challenges = generateChallenges(profile, projectsCompleted, tutorialsCompleted);
    const upgrades = generateSkillUpgrades(skillLevel, profile, projectsCompleted);
    const nextSteps = generateNextSteps(profile, projectsCompleted, tutorialsCompleted);
    const achievements = generateAchievements(profile, badges);

    // Combine and sort by priority
    const all = [...challenges, ...upgrades, ...nextSteps, ...achievements];
    
    const priorityOrder = { high: 0, medium: 1, low: 2 };
    return all.sort((a, b) => priorityOrder[a.priority] - priorityOrder[b.priority]);
  }, [profile, projectsCompleted, tutorialsCompleted, skillLevel, badges]);

  // Get top suggestions by type
  const topChallenges = useMemo(() => 
    suggestions.filter(s => s.type === 'challenge').slice(0, 3),
    [suggestions]
  );

  const topUpgrades = useMemo(() => 
    suggestions.filter(s => s.type === 'skill_upgrade').slice(0, 2),
    [suggestions]
  );

  const topNextSteps = useMemo(() => 
    suggestions.filter(s => s.type === 'next_step').slice(0, 3),
    [suggestions]
  );

  const topAchievements = useMemo(() => 
    suggestions.filter(s => s.type === 'achievement').slice(0, 2),
    [suggestions]
  );

  return {
    suggestions,
    topChallenges,
    topUpgrades,
    topNextSteps,
    topAchievements,
    loading: skillLoading || profileLoading,
    hasHighPriority: suggestions.some(s => s.priority === 'high')
  };
}
