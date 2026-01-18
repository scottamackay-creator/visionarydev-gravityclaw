import { useState, useEffect, useCallback } from "react";
import { useAuth } from "@/contexts/AuthContext";
import { supabase } from "@/integrations/supabase/client";
import { useToast } from "@/hooks/use-toast";

interface CreditBalance {
  balance: number;
  usedThisMonth: number;
  rollover: number;
  lastDailyBonus: string | null;
}

interface CreditTransaction {
  id: string;
  amount: number;
  type: string;
  description: string | null;
  created_at: string;
}

export function useCredits() {
  const { user } = useAuth();
  const { toast } = useToast();
  const [balance, setBalance] = useState<CreditBalance | null>(null);
  const [transactions, setTransactions] = useState<CreditTransaction[]>([]);
  const [loading, setLoading] = useState(true);

  const fetchBalance = useCallback(async () => {
    if (!user) return;

    const { data, error } = await supabase
      .from("profiles")
      .select("credits_balance, credits_used_this_month, credits_rollover, last_daily_bonus")
      .eq("user_id", user.id)
      .single();

    if (!error && data) {
      setBalance({
        balance: data.credits_balance ?? 50,
        usedThisMonth: data.credits_used_this_month ?? 0,
        rollover: data.credits_rollover ?? 0,
        lastDailyBonus: data.last_daily_bonus,
      });
    }
    setLoading(false);
  }, [user]);

  const fetchTransactions = useCallback(async (limit = 20) => {
    if (!user) return;

    const { data, error } = await supabase
      .from("credit_transactions")
      .select("*")
      .eq("user_id", user.id)
      .order("created_at", { ascending: false })
      .limit(limit);

    if (!error && data) {
      setTransactions(data);
    }
  }, [user]);

  useEffect(() => {
    fetchBalance();
    fetchTransactions();
  }, [fetchBalance, fetchTransactions]);

  // SECURITY: Use Edge Function instead of direct RPC call
  // This prevents users from manipulating the p_user_id parameter
  const consumeCredits = useCallback(async (
    amount: number,
    description: string,
    metadata: Record<string, string | number | boolean> = {}
  ): Promise<boolean> => {
    if (!user) return false;
    if (!balance || balance.balance < amount) {
      toast({
        title: "Insufficient Credits",
        description: `You need ${amount} credits but only have ${balance?.balance ?? 0}. Please top up!`,
        variant: "destructive",
      });
      return false;
    }

    // Call the secure Edge Function
    const { data, error } = await supabase.functions.invoke("consume-credits", {
      body: { amount, description, metadata },
    });

    if (error) {
      console.error("Error consuming credits:", error);
      toast({
        title: "Error",
        description: "Failed to consume credits. Please try again.",
        variant: "destructive",
      });
      return false;
    }

    if (data?.success === true) {
      setBalance(prev => prev ? {
        ...prev,
        balance: prev.balance - amount,
        usedThisMonth: prev.usedThisMonth + amount,
      } : null);
      return true;
    }

    // Handle insufficient credits response
    if (data?.error === "Insufficient credits") {
      toast({
        title: "Insufficient Credits",
        description: data.message || "You don't have enough credits. Please top up!",
        variant: "destructive",
      });
    }

    return false;
  }, [user, balance, toast]);

  // SECURITY: Use Edge Function instead of direct RPC call
  // This prevents users from claiming bonuses for other users
  const claimDailyBonus = useCallback(async (): Promise<number> => {
    if (!user) return 0;

    // Check if already claimed today (client-side check for better UX)
    if (balance?.lastDailyBonus) {
      const lastBonus = new Date(balance.lastDailyBonus);
      const today = new Date();
      if (lastBonus.toDateString() === today.toDateString()) {
        toast({
          title: "Already Claimed",
          description: "You've already claimed your daily bonus today!",
        });
        return 0;
      }
    }

    // Call the secure Edge Function
    const { data, error } = await supabase.functions.invoke("claim-daily-bonus", {
      body: {},
    });

    if (error) {
      console.error("Error claiming daily bonus:", error);
      toast({
        title: "Error",
        description: "Failed to claim daily bonus. Please try again.",
        variant: "destructive",
      });
      return 0;
    }

    if (data?.success === false) {
      toast({
        title: "Already Claimed",
        description: data.message || "You've already claimed your daily bonus today!",
      });
      return 0;
    }

    const bonusAmount = data?.bonus_amount as number || 0;
    if (bonusAmount > 0) {
      setBalance(prev => prev ? {
        ...prev,
        balance: prev.balance + bonusAmount,
        lastDailyBonus: new Date().toISOString(),
      } : null);
      toast({
        title: "🎉 Daily Bonus Claimed!",
        description: `You received ${bonusAmount} bonus credits!`,
      });
    }

    return bonusAmount;
  }, [user, balance, toast]);

  const canClaimDailyBonus = useCallback((): boolean => {
    if (!balance?.lastDailyBonus) return true;
    const lastBonus = new Date(balance.lastDailyBonus);
    const today = new Date();
    return lastBonus.toDateString() !== today.toDateString();
  }, [balance]);

  const checkCredits = useCallback((amount: number): boolean => {
    return (balance?.balance ?? 0) >= amount;
  }, [balance]);

  return {
    balance: balance?.balance ?? 0,
    usedThisMonth: balance?.usedThisMonth ?? 0,
    rollover: balance?.rollover ?? 0,
    transactions,
    loading,
    consumeCredits,
    claimDailyBonus,
    canClaimDailyBonus,
    checkCredits,
    refresh: fetchBalance,
  };
}

export function useCreditCheck(requiredCredits: number) {
  const { balance, checkCredits } = useCredits();
  return {
    hasEnough: checkCredits(requiredCredits),
    balance,
    needed: Math.max(0, requiredCredits - balance),
  };
}
