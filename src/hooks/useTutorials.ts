import { useState, useEffect } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/contexts/AuthContext';
import { toast } from 'sonner';

export interface Tutorial {
  id: string;
  title: string;
  description: string | null;
  category: string;
  difficulty: string;
  video_url: string | null;
  thumbnail_url: string | null;
  duration_seconds: number | null;
  transcript: string | null;
  steps: { title: string; description: string }[] | null;
  xp_reward: number;
  order_index: number;
  is_featured: boolean;
  view_count: number;
  created_at: string;
}

export interface TutorialProgress {
  id: string;
  user_id: string;
  tutorial_id: string;
  completed_at: string | null;
  current_step: number;
  xp_claimed: boolean;
}

export function useTutorials() {
  const { user } = useAuth();
  const [tutorials, setTutorials] = useState<Tutorial[]>([]);
  const [progress, setProgress] = useState<Record<string, TutorialProgress>>({});
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchTutorials();
  }, []);

  useEffect(() => {
    if (user) {
      fetchProgress();
    }
  }, [user]);

  async function fetchTutorials() {
    try {
      const { data, error } = await supabase
        .from('tutorials')
        .select('*')
        .order('order_index');

      if (error) throw error;
      
      // Parse steps JSON for each tutorial
      const parsedData = (data || []).map(tutorial => ({
        ...tutorial,
        steps: tutorial.steps ? (typeof tutorial.steps === 'string' ? JSON.parse(tutorial.steps) : tutorial.steps) : null
      }));
      
      setTutorials(parsedData as Tutorial[]);
    } catch (error) {
      console.error('Error fetching tutorials:', error);
    } finally {
      setLoading(false);
    }
  }

  async function fetchProgress() {
    if (!user) return;

    try {
      const { data, error } = await supabase
        .from('user_tutorial_progress')
        .select('*')
        .eq('user_id', user.id);

      if (error) throw error;

      const progressMap: Record<string, TutorialProgress> = {};
      (data || []).forEach((p) => {
        progressMap[p.tutorial_id] = p as TutorialProgress;
      });
      setProgress(progressMap);
    } catch (error) {
      console.error('Error fetching progress:', error);
    }
  }

  async function startTutorial(tutorialId: string) {
    if (!user) {
      toast.error('Please sign in to track progress');
      return;
    }

    try {
      const { error } = await supabase
        .from('user_tutorial_progress')
        .upsert({
          user_id: user.id,
          tutorial_id: tutorialId,
          current_step: 0,
        });

      if (error) throw error;
      await fetchProgress();
    } catch (error) {
      console.error('Error starting tutorial:', error);
    }
  }

  async function updateStep(tutorialId: string, step: number) {
    if (!user) return;

    try {
      const { error } = await supabase
        .from('user_tutorial_progress')
        .upsert({
          user_id: user.id,
          tutorial_id: tutorialId,
          current_step: step,
        });

      if (error) throw error;
      await fetchProgress();
    } catch (error) {
      console.error('Error updating step:', error);
    }
  }

  async function completeTutorial(tutorialId: string) {
    if (!user) return;

    const tutorial = tutorials.find(t => t.id === tutorialId);
    
    try {
      const { error } = await supabase
        .from('user_tutorial_progress')
        .upsert({
          user_id: user.id,
          tutorial_id: tutorialId,
          completed_at: new Date().toISOString(),
          xp_claimed: true,
        });

      if (error) throw error;

      if (tutorial) {
        toast.success(`Tutorial completed! +${tutorial.xp_reward} XP`);
      }
      
      await fetchProgress();
    } catch (error) {
      console.error('Error completing tutorial:', error);
    }
  }

  const featuredTutorials = tutorials.filter(t => t.is_featured);
  const completedCount = Object.values(progress).filter(p => p.completed_at).length;
  const totalXpEarned = tutorials
    .filter(t => progress[t.id]?.xp_claimed)
    .reduce((sum, t) => sum + t.xp_reward, 0);

  return {
    tutorials,
    progress,
    loading,
    featuredTutorials,
    completedCount,
    totalXpEarned,
    startTutorial,
    updateStep,
    completeTutorial,
    refetch: fetchTutorials,
  };
}
