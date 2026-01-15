import { useState, useEffect, useCallback } from "react";
import { useAuth } from "@/contexts/AuthContext";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";

export type BugSeverity = 'critical' | 'high' | 'medium' | 'low';
export type BugStatus = 'pending' | 'confirmed' | 'duplicate' | 'wontfix' | 'fixed' | 'invalid';

export interface BugReport {
  id: string;
  reporter_id: string;
  cohort_id: string | null;
  title: string;
  description: string;
  steps_to_reproduce: string | null;
  expected_behavior: string | null;
  actual_behavior: string | null;
  severity: BugSeverity;
  status: BugStatus;
  affected_area: string | null;
  browser_info: string | null;
  screenshot_url: string | null;
  credits_awarded: number;
  xp_awarded: number;
  reviewer_id: string | null;
  reviewed_at: string | null;
  reviewer_notes: string | null;
  duplicate_of: string | null;
  fixed_in_version: string | null;
  created_at: string;
  updated_at: string;
}

export interface NewBugReport {
  title: string;
  description: string;
  steps_to_reproduce?: string;
  expected_behavior?: string;
  actual_behavior?: string;
  severity: BugSeverity;
  affected_area?: string;
  browser_info?: string;
  screenshot_url?: string;
  cohort_id?: string;
}

// Credit rewards by severity
export const BUG_REWARDS: Record<BugSeverity, { credits: number; xp: number }> = {
  critical: { credits: 500, xp: 500 },
  high: { credits: 200, xp: 200 },
  medium: { credits: 50, xp: 100 },
  low: { credits: 10, xp: 25 },
};

interface UseBugReportsReturn {
  reports: BugReport[];
  loading: boolean;
  submitting: boolean;
  submitReport: (report: NewBugReport) => Promise<boolean>;
  updateReport: (id: string, updates: Partial<BugReport>) => Promise<boolean>;
  refreshReports: () => Promise<void>;
}

export function useBugReports(): UseBugReportsReturn {
  const { user } = useAuth();
  const [reports, setReports] = useState<BugReport[]>([]);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);

  const fetchReports = useCallback(async () => {
    if (!user) {
      setReports([]);
      setLoading(false);
      return;
    }

    try {
      const { data, error } = await supabase
        .from('bug_reports')
        .select('*')
        .eq('reporter_id', user.id)
        .order('created_at', { ascending: false });

      if (error) throw error;
      setReports((data || []) as BugReport[]);
    } catch (error) {
      console.error('Error fetching bug reports:', error);
    } finally {
      setLoading(false);
    }
  }, [user]);

  useEffect(() => {
    fetchReports();
  }, [fetchReports]);

  const submitReport = async (report: NewBugReport): Promise<boolean> => {
    if (!user) {
      toast.error("You must be logged in to submit bug reports");
      return false;
    }

    setSubmitting(true);
    try {
      // Get browser info automatically
      const browserInfo = report.browser_info || `${navigator.userAgent}`;

      const { error } = await supabase
        .from('bug_reports')
        .insert({
          reporter_id: user.id,
          title: report.title,
          description: report.description,
          steps_to_reproduce: report.steps_to_reproduce,
          expected_behavior: report.expected_behavior,
          actual_behavior: report.actual_behavior,
          severity: report.severity,
          affected_area: report.affected_area,
          browser_info: browserInfo,
          screenshot_url: report.screenshot_url,
          cohort_id: report.cohort_id,
        });

      if (error) throw error;

      toast.success("Bug report submitted successfully!", {
        description: "We'll review it and award credits if confirmed.",
      });

      await fetchReports();
      return true;
    } catch (error: any) {
      console.error('Error submitting bug report:', error);
      toast.error("Failed to submit bug report", {
        description: error.message,
      });
      return false;
    } finally {
      setSubmitting(false);
    }
  };

  const updateReport = async (id: string, updates: Partial<BugReport>): Promise<boolean> => {
    try {
      const { error } = await supabase
        .from('bug_reports')
        .update(updates)
        .eq('id', id);

      if (error) throw error;

      await fetchReports();
      return true;
    } catch (error: any) {
      console.error('Error updating bug report:', error);
      toast.error("Failed to update bug report");
      return false;
    }
  };

  return {
    reports,
    loading,
    submitting,
    submitReport,
    updateReport,
    refreshReports: fetchReports,
  };
}

// Hook for admins/moderators to review bug reports
export function useBugReviewQueue() {
  const { user } = useAuth();
  const [reports, setReports] = useState<BugReport[]>([]);
  const [loading, setLoading] = useState(true);

  const fetchPendingReports = useCallback(async () => {
    if (!user) {
      setReports([]);
      setLoading(false);
      return;
    }

    try {
      const { data, error } = await supabase
        .from('bug_reports')
        .select('*')
        .order('created_at', { ascending: true });

      if (error) throw error;
      setReports((data || []) as BugReport[]);
    } catch (error) {
      console.error('Error fetching bug review queue:', error);
    } finally {
      setLoading(false);
    }
  }, [user]);

  useEffect(() => {
    fetchPendingReports();
  }, [fetchPendingReports]);

  const reviewReport = async (
    id: string, 
    status: BugStatus, 
    notes?: string,
    duplicateOf?: string
  ): Promise<boolean> => {
    if (!user) return false;

    try {
      // Get the report to determine severity
      const report = reports.find(r => r.id === id);
      if (!report) return false;

      // Calculate rewards if confirmed
      let credits_awarded = 0;
      let xp_awarded = 0;
      
      if (status === 'confirmed') {
        const rewards = BUG_REWARDS[report.severity];
        credits_awarded = rewards.credits;
        xp_awarded = rewards.xp;
      } else if (status === 'duplicate') {
        // Small reward for duplicates
        credits_awarded = 5;
        xp_awarded = 10;
      }

      const { error } = await supabase
        .from('bug_reports')
        .update({
          status,
          reviewer_id: user.id,
          reviewed_at: new Date().toISOString(),
          reviewer_notes: notes,
          duplicate_of: duplicateOf,
          credits_awarded,
          xp_awarded,
        })
        .eq('id', id);

      if (error) throw error;

      // If confirmed, award credits to reporter
      if (status === 'confirmed' && credits_awarded > 0) {
        await supabase.from('credit_transactions').insert({
          user_id: report.reporter_id,
          amount: credits_awarded,
          type: 'bug_bounty',
          description: `Bug bounty: ${report.title} (${report.severity})`,
          metadata: { bug_report_id: id, severity: report.severity },
        });
      }

      toast.success(`Bug report ${status}`, {
        description: credits_awarded > 0 
          ? `Awarded ${credits_awarded} credits to reporter` 
          : undefined,
      });

      await fetchPendingReports();
      return true;
    } catch (error: any) {
      console.error('Error reviewing bug report:', error);
      toast.error("Failed to review bug report");
      return false;
    }
  };

  return {
    reports,
    loading,
    reviewReport,
    refreshReports: fetchPendingReports,
  };
}
