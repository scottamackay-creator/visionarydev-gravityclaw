import { useState, useEffect, useCallback } from "react";
import { useAuth } from "@/contexts/AuthContext";
import { supabase } from "@/integrations/supabase/client";
import { useToast } from "@/hooks/use-toast";

interface ReferralStats {
  referralCode: string | null;
  totalReferrals: number;
  creditsEarned: number;
  referredBy: string | null;
}

interface Referral {
  id: string;
  referred_id: string;
  referral_code: string;
  status: string;
  credits_awarded: number;
  created_at: string;
  completed_at: string | null;
  referred_email?: string;
}

export function useReferrals() {
  const { user } = useAuth();
  const { toast } = useToast();
  const [stats, setStats] = useState<ReferralStats | null>(null);
  const [referrals, setReferrals] = useState<Referral[]>([]);
  const [loading, setLoading] = useState(true);

  const fetchStats = useCallback(async () => {
    if (!user) return;

    const { data, error } = await supabase
      .from("profiles")
      .select("referral_code, total_referrals, referral_credits_earned, referred_by")
      .eq("user_id", user.id)
      .single();

    if (!error && data) {
      setStats({
        referralCode: data.referral_code,
        totalReferrals: data.total_referrals ?? 0,
        creditsEarned: data.referral_credits_earned ?? 0,
        referredBy: data.referred_by,
      });
    }
    setLoading(false);
  }, [user]);

  const fetchReferrals = useCallback(async () => {
    if (!user) return;

    const { data, error } = await supabase
      .from("referrals")
      .select("*")
      .eq("referrer_id", user.id)
      .order("created_at", { ascending: false });

    if (!error && data) {
      setReferrals(data);
    }
  }, [user]);

  useEffect(() => {
    fetchStats();
    fetchReferrals();
  }, [fetchStats, fetchReferrals]);

  const applyReferralCode = useCallback(async (code: string): Promise<boolean> => {
    if (!user) return false;

    const { data, error } = await supabase.rpc("process_referral", {
      p_referral_code: code.toUpperCase(),
      p_referred_user_id: user.id,
    });

    if (error) {
      toast({
        title: "Error",
        description: "Failed to apply referral code. Please try again.",
        variant: "destructive",
      });
      return false;
    }

    const creditsAwarded = data as number;
    if (creditsAwarded > 0) {
      toast({
        title: "🎉 Referral Applied!",
        description: "You received 50 bonus credits! Your friend received 100 credits.",
      });
      fetchStats();
      return true;
    } else {
      toast({
        title: "Invalid Code",
        description: "This referral code is invalid or has already been used.",
        variant: "destructive",
      });
      return false;
    }
  }, [user, toast, fetchStats]);

  const getReferralLink = useCallback(() => {
    if (!stats?.referralCode) return null;
    return `${window.location.origin}/auth?ref=${stats.referralCode}`;
  }, [stats?.referralCode]);

  const copyReferralLink = useCallback(async () => {
    const link = getReferralLink();
    if (!link) return;

    try {
      await navigator.clipboard.writeText(link);
      toast({
        title: "Copied!",
        description: "Referral link copied to clipboard.",
      });
    } catch {
      toast({
        title: "Error",
        description: "Failed to copy link. Please try again.",
        variant: "destructive",
      });
    }
  }, [getReferralLink, toast]);

  return {
    stats,
    referrals,
    loading,
    applyReferralCode,
    getReferralLink,
    copyReferralLink,
    refresh: fetchStats,
  };
}
