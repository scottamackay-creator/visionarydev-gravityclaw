import { useState, useEffect, useCallback } from "react";
import { useAuth } from "@/contexts/AuthContext";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";

export interface TesterCohort {
  id: string;
  name: string;
  description: string | null;
  starts_at: string;
  ends_at: string;
  max_testers: number;
  current_testers: number;
  status: 'draft' | 'recruiting' | 'active' | 'completed' | 'cancelled';
  focus_areas: string[];
  requirements: Record<string, any>;
  rewards: Record<string, any>;
  created_by: string | null;
  created_at: string;
  updated_at: string;
}

export interface CohortApplication {
  id: string;
  user_id: string;
  role: string;
  cohort_id: string | null;
  status: 'pending' | 'approved' | 'rejected' | 'waitlisted';
  application_text: string | null;
  motivation: string | null;
  experience: string | null;
  quiz_score: number | null;
  reviewed_by: string | null;
  reviewed_at: string | null;
  reviewer_notes: string | null;
  created_at: string;
  updated_at: string;
}

interface UseTesterCohortsReturn {
  cohorts: TesterCohort[];
  activeCohort: TesterCohort | null;
  recruitingCohorts: TesterCohort[];
  myApplication: CohortApplication | null;
  loading: boolean;
  applying: boolean;
  applyToCohort: (cohortId: string, application: {
    motivation: string;
    experience: string;
    quizScore?: number;
  }) => Promise<boolean>;
  refreshCohorts: () => Promise<void>;
}

export function useTesterCohorts(): UseTesterCohortsReturn {
  const { user } = useAuth();
  const [cohorts, setCohorts] = useState<TesterCohort[]>([]);
  const [myApplication, setMyApplication] = useState<CohortApplication | null>(null);
  const [loading, setLoading] = useState(true);
  const [applying, setApplying] = useState(false);

  const fetchCohorts = useCallback(async () => {
    try {
      // Fetch active/recruiting cohorts
      const { data: cohortData, error: cohortError } = await supabase
        .from('tester_cohorts')
        .select('*')
        .in('status', ['recruiting', 'active', 'completed'])
        .order('starts_at', { ascending: false });

      if (cohortError) throw cohortError;
      setCohorts((cohortData || []) as TesterCohort[]);

      // Fetch user's application if logged in
      if (user) {
        const { data: appData, error: appError } = await supabase
          .from('role_applications')
          .select('*')
          .eq('user_id', user.id)
          .eq('role', 'tester')
          .order('created_at', { ascending: false })
          .limit(1)
          .maybeSingle();

        if (!appError && appData) {
          setMyApplication(appData as CohortApplication);
        }
      }
    } catch (error) {
      console.error('Error fetching cohorts:', error);
    } finally {
      setLoading(false);
    }
  }, [user]);

  useEffect(() => {
    fetchCohorts();
  }, [fetchCohorts]);

  const activeCohort = cohorts.find(c => c.status === 'active') || null;
  const recruitingCohorts = cohorts.filter(c => c.status === 'recruiting');

  const applyToCohort = async (
    cohortId: string, 
    application: {
      motivation: string;
      experience: string;
      quizScore?: number;
    }
  ): Promise<boolean> => {
    if (!user) {
      toast.error("You must be logged in to apply");
      return false;
    }

    setApplying(true);
    try {
      const { error } = await supabase
        .from('role_applications')
        .insert({
          user_id: user.id,
          role: 'tester',
          cohort_id: cohortId,
          motivation: application.motivation,
          experience: application.experience,
          quiz_score: application.quizScore,
          status: 'pending',
        });

      if (error) throw error;

      toast.success("Application submitted!", {
        description: "We'll review your application and get back to you soon.",
      });

      await fetchCohorts();
      return true;
    } catch (error: any) {
      console.error('Error applying to cohort:', error);
      if (error.code === '23505') {
        toast.error("You've already applied to this cohort");
      } else {
        toast.error("Failed to submit application");
      }
      return false;
    } finally {
      setApplying(false);
    }
  };

  return {
    cohorts,
    activeCohort,
    recruitingCohorts,
    myApplication,
    loading,
    applying,
    applyToCohort,
    refreshCohorts: fetchCohorts,
  };
}

// Hook for admins to manage cohorts
export function useCohortManagement() {
  const { user } = useAuth();
  const [cohorts, setCohorts] = useState<TesterCohort[]>([]);
  const [applications, setApplications] = useState<CohortApplication[]>([]);
  const [loading, setLoading] = useState(true);

  const fetchAll = useCallback(async () => {
    if (!user) return;

    try {
      const [cohortRes, appRes] = await Promise.all([
        supabase.from('tester_cohorts').select('*').order('created_at', { ascending: false }),
        supabase.from('role_applications').select('*').eq('role', 'tester').order('created_at', { ascending: false }),
      ]);

      if (cohortRes.error) throw cohortRes.error;
      if (appRes.error) throw appRes.error;

      setCohorts((cohortRes.data || []) as TesterCohort[]);
      setApplications((appRes.data || []) as CohortApplication[]);
    } catch (error) {
      console.error('Error fetching cohort management data:', error);
    } finally {
      setLoading(false);
    }
  }, [user]);

  useEffect(() => {
    fetchAll();
  }, [fetchAll]);

  const createCohort = async (cohort: Partial<TesterCohort> & { id: string; name: string; starts_at: string; ends_at: string }): Promise<boolean> => {
    if (!user) return false;

    try {
      const { error } = await supabase
        .from('tester_cohorts')
        .insert({
          id: cohort.id,
          name: cohort.name,
          description: cohort.description,
          starts_at: cohort.starts_at,
          ends_at: cohort.ends_at,
          max_testers: cohort.max_testers,
          status: cohort.status || 'draft',
          focus_areas: cohort.focus_areas || [],
          requirements: cohort.requirements || {},
          rewards: cohort.rewards || {},
          created_by: user.id,
        });

      if (error) throw error;
      toast.success("Cohort created successfully");
      await fetchAll();
      return true;
    } catch (error) {
      console.error('Error creating cohort:', error);
      toast.error("Failed to create cohort");
      return false;
    }
  };

  const updateCohort = async (id: string, updates: Partial<TesterCohort>): Promise<boolean> => {
    try {
      const { error } = await supabase
        .from('tester_cohorts')
        .update(updates)
        .eq('id', id);

      if (error) throw error;
      await fetchAll();
      return true;
    } catch (error) {
      console.error('Error updating cohort:', error);
      toast.error("Failed to update cohort");
      return false;
    }
  };

  const reviewApplication = async (
    applicationId: string,
    status: 'approved' | 'rejected' | 'waitlisted',
    notes?: string
  ): Promise<boolean> => {
    if (!user) return false;

    try {
      const app = applications.find(a => a.id === applicationId);
      if (!app) return false;

      // Update application status
      const { error: appError } = await supabase
        .from('role_applications')
        .update({
          status,
          reviewed_by: user.id,
          reviewed_at: new Date().toISOString(),
          reviewer_notes: notes,
        })
        .eq('id', applicationId);

      if (appError) throw appError;

      // If approved, grant tester role
      if (status === 'approved' && app.cohort_id) {
        // Add to user_roles
        await supabase.from('user_roles').upsert({
          user_id: app.user_id,
          role: 'tester',
        }, { onConflict: 'user_id,role' });

        // Add role assignment with cohort info
        const cohort = cohorts.find(c => c.id === app.cohort_id);
        await supabase.from('role_assignments').upsert({
          user_id: app.user_id,
          role: 'tester',
          assigned_by: user.id,
          cohort_id: app.cohort_id,
          expires_at: cohort?.ends_at,
          status: 'active',
        }, { onConflict: 'user_id,role' });

        // Update cohort tester count
        await supabase
          .from('tester_cohorts')
          .update({ current_testers: (cohort?.current_testers || 0) + 1 })
          .eq('id', app.cohort_id);
      }

      toast.success(`Application ${status}`);
      await fetchAll();
      return true;
    } catch (error) {
      console.error('Error reviewing application:', error);
      toast.error("Failed to review application");
      return false;
    }
  };

  return {
    cohorts,
    applications,
    loading,
    createCohort,
    updateCohort,
    reviewApplication,
    refresh: fetchAll,
  };
}
