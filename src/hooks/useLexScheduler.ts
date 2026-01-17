import { useState, useCallback } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/contexts/AuthContext';
import { toast } from 'sonner';

export interface ScheduledAudit {
  id: string;
  user_id: string;
  project_id: string | null;
  frequency: 'daily' | 'weekly' | 'biweekly' | 'monthly';
  regions: string[];
  next_run: string;
  last_run: string | null;
  last_run_score: number | null;
  is_active: boolean;
  alert_threshold: number;
  email_on_complete: boolean;
  created_at: string;
  updated_at: string;
}

export interface CreateScheduleParams {
  frequency: ScheduledAudit['frequency'];
  regions: string[];
  projectId?: string;
  alertThreshold?: number;
  emailOnComplete?: boolean;
}

function calculateNextRun(frequency: ScheduledAudit['frequency']): string {
  const now = new Date();
  switch (frequency) {
    case 'daily':
      now.setDate(now.getDate() + 1);
      break;
    case 'weekly':
      now.setDate(now.getDate() + 7);
      break;
    case 'biweekly':
      now.setDate(now.getDate() + 14);
      break;
    case 'monthly':
      now.setMonth(now.getMonth() + 1);
      break;
  }
  now.setHours(9, 0, 0, 0); // Run at 9 AM
  return now.toISOString();
}

export function useLexScheduler() {
  const { user } = useAuth();
  const queryClient = useQueryClient();
  const [error, setError] = useState<string | null>(null);

  // Fetch user's scheduled audits
  const { data: schedules, isLoading } = useQuery({
    queryKey: ['scheduled-audits', user?.id],
    queryFn: async () => {
      if (!user) return [];
      const { data, error } = await supabase
        .from('scheduled_audits')
        .select('*')
        .eq('user_id', user.id)
        .order('created_at', { ascending: false });
      if (error) throw error;
      return data as ScheduledAudit[];
    },
    enabled: !!user,
  });

  // Create new schedule
  const createScheduleMutation = useMutation({
    mutationFn: async (params: CreateScheduleParams) => {
      if (!user) throw new Error('Not authenticated');
      
      const nextRun = calculateNextRun(params.frequency);
      
      const { data, error } = await supabase
        .from('scheduled_audits')
        .insert({
          user_id: user.id,
          project_id: params.projectId || null,
          frequency: params.frequency,
          regions: params.regions,
          next_run: nextRun,
          alert_threshold: params.alertThreshold || 70,
          email_on_complete: params.emailOnComplete ?? true,
        })
        .select()
        .single();
      
      if (error) throw error;
      return data as ScheduledAudit;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['scheduled-audits'] });
      toast.success('Scheduled audit created', {
        description: 'Lex will automatically run compliance checks on schedule.',
      });
    },
    onError: (err: Error) => {
      setError(err.message);
      toast.error('Failed to create schedule', { description: err.message });
    },
  });

  // Update schedule
  const updateScheduleMutation = useMutation({
    mutationFn: async ({ 
      id, 
      ...updates 
    }: Partial<ScheduledAudit> & { id: string }) => {
      const updateData: Record<string, unknown> = {};
      
      if (updates.frequency) {
        updateData.frequency = updates.frequency;
        updateData.next_run = calculateNextRun(updates.frequency);
      }
      if (updates.regions) updateData.regions = updates.regions;
      if (updates.is_active !== undefined) updateData.is_active = updates.is_active;
      if (updates.alert_threshold !== undefined) updateData.alert_threshold = updates.alert_threshold;
      if (updates.email_on_complete !== undefined) updateData.email_on_complete = updates.email_on_complete;
      
      const { data, error } = await supabase
        .from('scheduled_audits')
        .update(updateData)
        .eq('id', id)
        .select()
        .single();
      
      if (error) throw error;
      return data as ScheduledAudit;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['scheduled-audits'] });
      toast.success('Schedule updated');
    },
    onError: (err: Error) => {
      setError(err.message);
      toast.error('Failed to update schedule', { description: err.message });
    },
  });

  // Delete schedule
  const deleteScheduleMutation = useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase
        .from('scheduled_audits')
        .delete()
        .eq('id', id);
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['scheduled-audits'] });
      toast.success('Schedule deleted');
    },
    onError: (err: Error) => {
      setError(err.message);
      toast.error('Failed to delete schedule', { description: err.message });
    },
  });

  // Toggle schedule active status
  const toggleSchedule = useCallback(async (id: string, isActive: boolean) => {
    await updateScheduleMutation.mutateAsync({ id, is_active: isActive });
  }, [updateScheduleMutation]);

  return {
    schedules: schedules || [],
    isLoading,
    error,
    createSchedule: createScheduleMutation.mutate,
    updateSchedule: updateScheduleMutation.mutate,
    deleteSchedule: deleteScheduleMutation.mutate,
    toggleSchedule,
    isCreating: createScheduleMutation.isPending,
    isUpdating: updateScheduleMutation.isPending,
    isDeleting: deleteScheduleMutation.isPending,
  };
}
