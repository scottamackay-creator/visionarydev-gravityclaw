import { useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useToast } from "@/hooks/use-toast";

interface MadisonEvolution {
  id: string;
  agent_id: string;
  evolution_stage: number;
  stage_name: string;
  total_actions: number;
  successful_actions: number;
  campaigns_created: number;
  ad_placements_optimized: number;
  avg_ux_score: number;
}

interface AdPlacementAnalysis {
  currentPlacements: number;
  overallUxScore: number;
  recommendations: { action: string; reason: string }[];
  warnings: string[];
  opportunities: { position: string; type: string; impact?: string; revenue?: string }[];
}

interface UserFlowImpact {
  flowType: string;
  uxScore: number;
  bottlenecks: { type: string; impact: string; suggestion: string }[];
  recommendations: string[];
  adInterference: 'none' | 'low' | 'medium' | 'high';
}

interface AdStrategy {
  businessType: string;
  audience: string;
  recommendedPlacements: { type: string; position: string; reason: string }[];
  avoidPlacements: string[];
  platformRecommendations: { platform: string; suitability: string; reason: string }[];
  budgetAllocation: Record<string, number>;
}

export function useMadison() {
  const [loading, setLoading] = useState(false);
  const [evolution, setEvolution] = useState<MadisonEvolution | null>(null);
  const { toast } = useToast();

  const callMadison = async (action: string, data?: Record<string, unknown>) => {
    setLoading(true);
    try {
      const { data: result, error } = await supabase.functions.invoke('madison-advertising', {
        body: { action, ...data },
      });

      if (error) throw error;
      return result;
    } catch (error: any) {
      console.error('[Madison Hook] Error:', error);
      toast({
        title: "Madison encountered an issue",
        description: error.message || "Unable to process your request",
        variant: "destructive",
      });
      return null;
    } finally {
      setLoading(false);
    }
  };

  const getEvolution = async () => {
    const result = await callMadison('get_evolution');
    if (result?.success) {
      setEvolution(result.evolution);
    }
    return result?.evolution;
  };

  const analyzeAdPlacement = async (projectId: string, userId: string): Promise<AdPlacementAnalysis | null> => {
    const result = await callMadison('analyze_ad_placement', { projectId, userId });
    return result?.analysis || null;
  };

  const checkUserFlowImpact = async (
    projectId: string, 
    userId: string, 
    flowType?: string
  ): Promise<UserFlowImpact | null> => {
    const result = await callMadison('check_user_flow_impact', { 
      projectId, 
      userId, 
      data: { flowType } 
    });
    return result?.impact || null;
  };

  const suggestAdStrategy = async (
    businessType: string, 
    audience: string
  ): Promise<AdStrategy | null> => {
    const result = await callMadison('suggest_ad_strategy', { 
      data: { businessType, audience } 
    });
    return result?.strategy || null;
  };

  const createAdPlacement = async (
    projectId: string,
    userId: string,
    placementData: {
      placementType: string;
      position: string;
      config?: Record<string, unknown>;
    }
  ) => {
    const result = await callMadison('create_ad_placement', {
      projectId,
      userId,
      data: placementData,
    });
    if (result?.success) {
      toast({
        title: "Ad placement created!",
        description: `UX Impact Score: ${Math.round((result.placement.ux_impact_score || 0.85) * 100)}%`,
      });
    }
    return result?.placement;
  };

  const getCampaignTemplates = async (campaignType?: string, platform?: string) => {
    const result = await callMadison('get_campaign_templates', { 
      data: { campaignType, platform } 
    });
    return result?.templates || [];
  };

  const analyzePerformance = async (projectId: string, placementId?: string) => {
    const result = await callMadison('analyze_performance', { 
      projectId, 
      data: { placementId } 
    });
    return result?.performance || null;
  };

  const getPlatformUpdates = async (platform?: string) => {
    const result = await callMadison('get_platform_updates', { 
      data: { platform } 
    });
    return result?.updates || [];
  };

  const chatWithMadison = async (message: string, context?: Record<string, unknown>) => {
    const result = await callMadison('chat', { 
      data: { message, context } 
    });
    return result?.response || null;
  };

  return {
    loading,
    evolution,
    getEvolution,
    analyzeAdPlacement,
    checkUserFlowImpact,
    suggestAdStrategy,
    createAdPlacement,
    getCampaignTemplates,
    analyzePerformance,
    getPlatformUpdates,
    chatWithMadison,
  };
}
