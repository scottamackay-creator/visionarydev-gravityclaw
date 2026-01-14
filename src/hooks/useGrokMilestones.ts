import { useState, useEffect, useCallback } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/contexts/AuthContext';

interface Milestone {
  id: string;
  type: string;
  name: string;
  description?: string;
  achievedAt: string;
  celebrated: boolean;
  celebrationType?: string;
  metadata?: Record<string, unknown>;
}

interface MilestoneDefinition {
  id: string;
  name: string;
  description: string;
  type: 'achievement' | 'relationship' | 'streak' | 'skill' | 'anniversary';
  condition: (stats: UserStats) => boolean;
}

interface UserStats {
  totalInteractions: number;
  successfulCompletions: number;
  projectsCompleted: number;
  streakDays: number;
  daysActive: number;
  relationshipStage: string;
}

// Define all possible milestones
const MILESTONE_DEFINITIONS: MilestoneDefinition[] = [
  // Achievement milestones
  { id: 'first_creation', name: 'First Creation', description: 'Created your first design with Grok!', type: 'achievement', condition: (s) => s.successfulCompletions >= 1 },
  { id: '10_creations', name: 'Getting Started', description: '10 successful creations!', type: 'achievement', condition: (s) => s.successfulCompletions >= 10 },
  { id: '25_creations', name: 'Creative Streak', description: '25 successful creations!', type: 'achievement', condition: (s) => s.successfulCompletions >= 25 },
  { id: '50_creations', name: 'Design Machine', description: '50 successful creations!', type: 'achievement', condition: (s) => s.successfulCompletions >= 50 },
  { id: '100_creations', name: 'Century Club', description: '100 successful creations!', type: 'achievement', condition: (s) => s.successfulCompletions >= 100 },
  { id: '250_creations', name: 'Power Creator', description: '250 successful creations!', type: 'achievement', condition: (s) => s.successfulCompletions >= 250 },
  { id: '500_creations', name: 'Design Legend', description: '500 successful creations!', type: 'achievement', condition: (s) => s.successfulCompletions >= 500 },
  { id: '1000_creations', name: 'Legendary Creator', description: '1000 successful creations!', type: 'achievement', condition: (s) => s.successfulCompletions >= 1000 },
  
  // Relationship milestones
  { id: 'getting_to_know', name: 'Getting to Know You', description: 'Reached "Getting to Know" status with Grok', type: 'relationship', condition: (s) => s.relationshipStage === 'getting_to_know' },
  { id: 'trusted_partner', name: 'Trusted Partner', description: 'Reached "Trusted Partner" status with Grok', type: 'relationship', condition: (s) => s.relationshipStage === 'trusted_partner' },
  { id: 'best_friend', name: 'Best Friend', description: 'Reached "Best Friend" status with Grok', type: 'relationship', condition: (s) => s.relationshipStage === 'best_friend' },
  
  // Streak milestones
  { id: '3_day_streak', name: '3-Day Streak', description: 'Created for 3 days in a row!', type: 'streak', condition: (s) => s.streakDays >= 3 },
  { id: '7_day_streak', name: 'Week Warrior', description: 'Created for 7 days in a row!', type: 'streak', condition: (s) => s.streakDays >= 7 },
  { id: '14_day_streak', name: 'Two Week Titan', description: 'Created for 14 days in a row!', type: 'streak', condition: (s) => s.streakDays >= 14 },
  { id: '30_day_streak', name: 'Monthly Master', description: 'Created for 30 days in a row!', type: 'streak', condition: (s) => s.streakDays >= 30 },
  
  // Project milestones
  { id: 'first_project', name: 'Project Pioneer', description: 'Completed your first project!', type: 'achievement', condition: (s) => s.projectsCompleted >= 1 },
  { id: '5_projects', name: 'Multi-Project Maven', description: 'Completed 5 projects!', type: 'achievement', condition: (s) => s.projectsCompleted >= 5 },
  { id: '10_projects', name: 'Project Pro', description: 'Completed 10 projects!', type: 'achievement', condition: (s) => s.projectsCompleted >= 10 },
];

export function useGrokMilestones() {
  const { user } = useAuth();
  const [milestones, setMilestones] = useState<Milestone[]>([]);
  const [uncelebratedMilestone, setUncelebratedMilestone] = useState<Milestone | null>(null);
  const [loading, setLoading] = useState(true);

  // Fetch user's achieved milestones
  const fetchMilestones = useCallback(async () => {
    if (!user) return;

    try {
      const { data } = await supabase
        .from('grok_milestones')
        .select('*')
        .eq('user_id', user.id)
        .order('achieved_at', { ascending: false });

      if (data) {
        setMilestones(data.map(m => ({
          id: m.id,
          type: m.milestone_type,
          name: m.milestone_name,
          description: m.milestone_description || undefined,
          achievedAt: m.achieved_at,
          celebrated: m.celebrated,
          celebrationType: m.celebration_type || undefined,
          metadata: m.metadata as Record<string, unknown> || undefined,
        })));

        // Find first uncelebrated milestone
        const uncelebrated = data.find(m => !m.celebrated);
        if (uncelebrated) {
          setUncelebratedMilestone({
            id: uncelebrated.id,
            type: uncelebrated.milestone_type,
            name: uncelebrated.milestone_name,
            description: uncelebrated.milestone_description || undefined,
            achievedAt: uncelebrated.achieved_at,
            celebrated: false,
          });
        }
      }
    } catch (error) {
      console.error('Error fetching milestones:', error);
    } finally {
      setLoading(false);
    }
  }, [user]);

  // Check for new milestones
  const checkForNewMilestones = useCallback(async (stats: UserStats) => {
    if (!user) return [];

    const achievedIds = milestones.map(m => m.name);
    const newMilestones: MilestoneDefinition[] = [];

    for (const definition of MILESTONE_DEFINITIONS) {
      if (!achievedIds.includes(definition.name) && definition.condition(stats)) {
        newMilestones.push(definition);
      }
    }

    // Record new milestones
    for (const milestone of newMilestones) {
      await supabase
        .from('grok_milestones')
        .insert({
          user_id: user.id,
          milestone_type: milestone.type,
          milestone_name: milestone.name,
          milestone_description: milestone.description,
        });
    }

    if (newMilestones.length > 0) {
      await fetchMilestones();
    }

    return newMilestones;
  }, [user, milestones, fetchMilestones]);

  // Mark a milestone as celebrated
  const celebrateMilestone = useCallback(async (milestoneId: string, celebrationType: string = 'confetti') => {
    if (!user) return;

    await supabase
      .from('grok_milestones')
      .update({ 
        celebrated: true, 
        celebration_type: celebrationType 
      })
      .eq('id', milestoneId);

    setMilestones(prev => prev.map(m => 
      m.id === milestoneId 
        ? { ...m, celebrated: true, celebrationType } 
        : m
    ));

    // Check for next uncelebrated
    const next = milestones.find(m => m.id !== milestoneId && !m.celebrated);
    setUncelebratedMilestone(next || null);
  }, [user, milestones]);

  // Get milestone progress
  const getMilestoneProgress = useCallback((stats: UserStats) => {
    const achieved = milestones.length;
    const total = MILESTONE_DEFINITIONS.length;
    
    // Find next milestone to achieve
    const achievedNames = milestones.map(m => m.name);
    const nextMilestones = MILESTONE_DEFINITIONS
      .filter(d => !achievedNames.includes(d.name))
      .slice(0, 3);

    return {
      achieved,
      total,
      percentage: Math.round((achieved / total) * 100),
      nextMilestones: nextMilestones.map(d => ({
        name: d.name,
        description: d.description,
        type: d.type,
      })),
    };
  }, [milestones]);

  // Get milestones by type
  const getMilestonesByType = useCallback((type: string) => {
    return milestones.filter(m => m.type === type);
  }, [milestones]);

  // Initial fetch
  useEffect(() => {
    fetchMilestones();
  }, [fetchMilestones]);

  return {
    milestones,
    uncelebratedMilestone,
    loading,
    checkForNewMilestones,
    celebrateMilestone,
    getMilestoneProgress,
    getMilestonesByType,
    refresh: fetchMilestones,
  };
}
