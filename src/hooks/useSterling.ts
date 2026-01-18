import { useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useToast } from "@/hooks/use-toast";

interface SterlingEvolution {
  id: string;
  agent_id: string;
  evolution_stage: number;
  stage_name: string;
  total_actions: number;
  successful_actions: number;
  stores_created: number;
  pricing_optimizations: number;
  checkout_audits: number;
}

interface MonetizationAnalysis {
  hasMonetization: boolean;
  businessModel: string;
  recommendations: string[];
  score: number;
  opportunities: { type: string; potentialLift: string }[];
}

interface PricingSuggestions {
  model: string;
  market: string;
  strategies: { name: string; description: string; recommended: boolean }[];
  psychologyTips: string[];
}

interface CheckoutAudit {
  score: number;
  findings: { item: string; status: string; score: number; issue?: string }[];
  recommendations: { action: string; impact: string; effort: string }[];
  priorityActions: string[];
}

export function useSterling() {
  const [loading, setLoading] = useState(false);
  const [evolution, setEvolution] = useState<SterlingEvolution | null>(null);
  const { toast } = useToast();

  const callSterling = async (action: string, data?: Record<string, unknown>) => {
    setLoading(true);
    try {
      const { data: result, error } = await supabase.functions.invoke('sterling-revenue', {
        body: { action, ...data },
      });

      if (error) throw error;
      return result;
    } catch (error: any) {
      console.error('[Sterling Hook] Error:', error);
      toast({
        title: "Sterling encountered an issue",
        description: error.message || "Unable to process your request",
        variant: "destructive",
      });
      return null;
    } finally {
      setLoading(false);
    }
  };

  const getEvolution = async () => {
    const result = await callSterling('get_evolution');
    if (result?.success) {
      setEvolution(result.evolution);
    }
    return result?.evolution;
  };

  const analyzeMonetization = async (projectId: string, userId: string): Promise<MonetizationAnalysis | null> => {
    const result = await callSterling('analyze_monetization', { projectId, userId });
    return result?.analysis || null;
  };

  const suggestPricing = async (businessModel: string, targetMarket: string): Promise<PricingSuggestions | null> => {
    const result = await callSterling('suggest_pricing', { 
      data: { businessModel, targetMarket } 
    });
    return result?.suggestions || null;
  };

  const createMonetizationProfile = async (
    projectId: string, 
    userId: string, 
    profileData: Record<string, unknown>
  ) => {
    const result = await callSterling('create_monetization_profile', {
      projectId,
      userId,
      data: profileData,
    });
    if (result?.success) {
      toast({
        title: "Monetization profile created!",
        description: "Sterling is ready to help you optimize revenue.",
      });
    }
    return result?.profile;
  };

  const auditCheckout = async (projectId: string, userId: string): Promise<CheckoutAudit | null> => {
    const result = await callSterling('audit_checkout', { projectId, userId });
    return result?.audit || null;
  };

  const getMarketInsights = async (industry?: string, category?: string) => {
    const result = await callSterling('get_market_insights', { 
      data: { industry, category } 
    });
    return result?.insights || [];
  };

  const getPricingTemplates = async (category?: string) => {
    const result = await callSterling('get_pricing_templates', { 
      data: { category } 
    });
    return result?.templates || [];
  };

  const generateRevenueReport = async (projectId: string, userId: string) => {
    const result = await callSterling('generate_revenue_report', { projectId, userId });
    return result?.report || null;
  };

  const chatWithSterling = async (message: string, context?: Record<string, unknown>) => {
    const result = await callSterling('chat', { 
      data: { message, context } 
    });
    return result?.response || null;
  };

  return {
    loading,
    evolution,
    getEvolution,
    analyzeMonetization,
    suggestPricing,
    createMonetizationProfile,
    auditCheckout,
    getMarketInsights,
    getPricingTemplates,
    generateRevenueReport,
    chatWithSterling,
  };
}
