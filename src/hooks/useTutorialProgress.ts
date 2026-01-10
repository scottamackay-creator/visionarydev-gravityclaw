import { useState, useEffect, useCallback } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/contexts/AuthContext';
import { TUTORIAL_TRACKS, type TutorialType, type TutorialStep } from '@/data/tutorialContent';

interface TutorialProgress {
  id: string;
  tutorialType: TutorialType;
  currentStep: number;
  totalSteps: number;
  completed: boolean;
  projectId?: string;
}

export function useTutorialProgress(projectId?: string) {
  const { user } = useAuth();
  const [progress, setProgress] = useState<TutorialProgress | null>(null);
  const [loading, setLoading] = useState(true);

  // Load existing progress for this project
  useEffect(() => {
    if (!user || !projectId) {
      setLoading(false);
      return;
    }

    const loadProgress = async () => {
      const { data, error } = await supabase
        .from('tutorial_progress')
        .select('*')
        .eq('project_id', projectId)
        .eq('user_id', user.id)
        .maybeSingle();

      if (!error && data) {
        setProgress({
          id: data.id,
          tutorialType: data.tutorial_type as TutorialType,
          currentStep: data.current_step,
          totalSteps: data.total_steps,
          completed: data.completed,
          projectId: data.project_id || undefined
        });
      }
      setLoading(false);
    };

    loadProgress();
  }, [user, projectId]);

  // Start a new tutorial
  const startTutorial = useCallback(async (tutorialType: TutorialType, linkedProjectId?: string) => {
    if (!user) return null;

    const track = TUTORIAL_TRACKS[tutorialType];
    if (!track) return null;

    const { data, error } = await supabase
      .from('tutorial_progress')
      .insert({
        user_id: user.id,
        project_id: linkedProjectId,
        tutorial_type: tutorialType,
        current_step: 1,
        total_steps: track.steps.length,
        completed: false
      })
      .select()
      .single();

    if (!error && data) {
      const newProgress: TutorialProgress = {
        id: data.id,
        tutorialType: data.tutorial_type as TutorialType,
        currentStep: data.current_step,
        totalSteps: data.total_steps,
        completed: data.completed,
        projectId: data.project_id || undefined
      };
      setProgress(newProgress);
      return newProgress;
    }
    return null;
  }, [user]);

  // Advance to next step
  const nextStep = useCallback(async () => {
    if (!user || !progress) return false;

    const newStep = Math.min(progress.currentStep + 1, progress.totalSteps);
    const isCompleted = newStep === progress.totalSteps;

    const updateData: Record<string, unknown> = {
      current_step: newStep,
      completed: isCompleted
    };
    
    if (isCompleted) {
      updateData.completed_at = new Date().toISOString();
    }

    const { error } = await supabase
      .from('tutorial_progress')
      .update(updateData)
      .eq('id', progress.id);

    if (!error) {
      setProgress(prev => prev ? {
        ...prev,
        currentStep: newStep,
        completed: isCompleted
      } : null);
      return true;
    }
    return false;
  }, [user, progress]);

  // Go to specific step
  const goToStep = useCallback(async (step: number) => {
    if (!user || !progress || step < 1 || step > progress.totalSteps) return false;

    const { error } = await supabase
      .from('tutorial_progress')
      .update({ current_step: step })
      .eq('id', progress.id);

    if (!error) {
      setProgress(prev => prev ? { ...prev, currentStep: step } : null);
      return true;
    }
    return false;
  }, [user, progress]);

  // Get current step data
  const getCurrentStep = useCallback((): TutorialStep | null => {
    if (!progress) return null;
    const track = TUTORIAL_TRACKS[progress.tutorialType];
    if (!track) return null;
    return track.steps[progress.currentStep - 1] || null;
  }, [progress]);

  // Get track info
  const getTrack = useCallback(() => {
    if (!progress) return null;
    return TUTORIAL_TRACKS[progress.tutorialType];
  }, [progress]);

  // Link project to tutorial
  const linkProject = useCallback(async (newProjectId: string) => {
    if (!user || !progress) return false;

    const { error } = await supabase
      .from('tutorial_progress')
      .update({ project_id: newProjectId })
      .eq('id', progress.id);

    if (!error) {
      setProgress(prev => prev ? { ...prev, projectId: newProjectId } : null);
      return true;
    }
    return false;
  }, [user, progress]);

  return {
    progress,
    loading,
    startTutorial,
    nextStep,
    goToStep,
    getCurrentStep,
    getTrack,
    linkProject,
    isInTutorial: !!progress && !progress.completed
  };
}
