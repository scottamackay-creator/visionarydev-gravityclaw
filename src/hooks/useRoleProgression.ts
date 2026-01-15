import { useState, useEffect, useCallback } from "react";
import { useAuth } from "@/contexts/AuthContext";
import { supabase } from "@/integrations/supabase/client";

export type RoleType = 'admin' | 'moderator' | 'tester' | 'user';

export interface RoleAssignment {
  role: RoleType;
  tier_level: number;
  status: string;
  cohort_id: string | null;
  expires_at: string | null;
  assigned_at: string;
}

export interface ModeratorTier {
  level: number;
  name: string;
  icon: string;
  color: string;
  requiredActions: number;
  benefits: string[];
}

export const MODERATOR_TIERS: ModeratorTier[] = [
  {
    level: 1,
    name: "Guardian I",
    icon: "🛡️",
    color: "text-amber-600",
    requiredActions: 0,
    benefits: ["Pro tier access", "500 monthly credits", "Priority support"],
  },
  {
    level: 2,
    name: "Guardian II",
    icon: "🛡️",
    color: "text-gray-400",
    requiredActions: 50,
    benefits: ["650 monthly credits", "Custom badge", "Mentoring access"],
  },
  {
    level: 3,
    name: "Guardian III",
    icon: "🛡️",
    color: "text-yellow-500",
    requiredActions: 150,
    benefits: ["800 monthly credits", "5% referral revenue", "Exclusive events"],
  },
  {
    level: 4,
    name: "Guardian Elite",
    icon: "👑",
    color: "text-purple-500",
    requiredActions: 500,
    benefits: ["1000 monthly credits", "Swag package", "Product advisory"],
  },
];

export interface TesterStats {
  total_reports: number;
  confirmed_reports: number;
  pending_reports: number;
  acceptance_rate: number;
  total_credits_earned: number;
  total_xp_earned: number;
}

interface UseRoleProgressionReturn {
  roles: RoleAssignment[];
  loading: boolean;
  isModerator: boolean;
  isTester: boolean;
  moderatorTier: ModeratorTier | null;
  monthlyActions: number;
  testerStats: TesterStats | null;
  currentCohort: string | null;
  refreshRoles: () => Promise<void>;
  getProgressToNextTier: () => { current: number; required: number; percentage: number };
}

export function useRoleProgression(): UseRoleProgressionReturn {
  const { user } = useAuth();
  const [roles, setRoles] = useState<RoleAssignment[]>([]);
  const [loading, setLoading] = useState(true);
  const [monthlyActions, setMonthlyActions] = useState(0);
  const [testerStats, setTesterStats] = useState<TesterStats | null>(null);

  const fetchRoleDetails = useCallback(async () => {
    if (!user) {
      setRoles([]);
      setLoading(false);
      return;
    }

    try {
      // Get role assignments
      const { data: roleData, error: roleError } = await supabase
        .rpc('get_user_role_details', { _user_id: user.id });

      if (roleError) throw roleError;
      setRoles(roleData || []);

      // Get monthly moderator actions if moderator
      const isMod = roleData?.some((r: RoleAssignment) => r.role === 'moderator');
      if (isMod) {
        const { data: actionsData } = await supabase
          .rpc('count_monthly_mod_actions', { _user_id: user.id });
        setMonthlyActions(actionsData || 0);
      }

      // Get tester stats if tester
      const testerRole = roleData?.find((r: RoleAssignment) => r.role === 'tester');
      if (testerRole) {
        const { data: statsData } = await supabase
          .rpc('get_tester_bug_stats', { 
            _user_id: user.id, 
            _cohort_id: testerRole.cohort_id 
          });
        if (statsData && statsData.length > 0) {
          setTesterStats(statsData[0]);
        }
      }
    } catch (error) {
      console.error('Error fetching role details:', error);
    } finally {
      setLoading(false);
    }
  }, [user]);

  useEffect(() => {
    fetchRoleDetails();
  }, [fetchRoleDetails]);

  const isModerator = roles.some(r => r.role === 'moderator' && r.status === 'active');
  const isTester = roles.some(r => r.role === 'tester' && r.status === 'active');
  
  const moderatorRole = roles.find(r => r.role === 'moderator');
  const moderatorTier = moderatorRole 
    ? MODERATOR_TIERS.find(t => t.level === moderatorRole.tier_level) || MODERATOR_TIERS[0]
    : null;

  const currentCohort = roles.find(r => r.role === 'tester')?.cohort_id || null;

  const getProgressToNextTier = useCallback(() => {
    if (!moderatorTier) return { current: 0, required: 0, percentage: 0 };
    
    const nextTier = MODERATOR_TIERS.find(t => t.level === moderatorTier.level + 1);
    if (!nextTier) return { current: monthlyActions, required: monthlyActions, percentage: 100 };
    
    const current = monthlyActions;
    const required = nextTier.requiredActions;
    const percentage = Math.min(100, Math.round((current / required) * 100));
    
    return { current, required, percentage };
  }, [moderatorTier, monthlyActions]);

  return {
    roles,
    loading,
    isModerator,
    isTester,
    moderatorTier,
    monthlyActions,
    testerStats,
    currentCohort,
    refreshRoles: fetchRoleDetails,
    getProgressToNextTier,
  };
}
