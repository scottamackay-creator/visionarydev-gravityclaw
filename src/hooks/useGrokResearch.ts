import { useState, useCallback } from "react";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";

export interface CompetitorInsight {
  name: string;
  url: string;
  features: string[];
  designPatterns: string[];
  uniqueElements?: string[];
}

export interface ResearchBrief {
  category: string;
  competitors: CompetitorInsight[];
  recommendedFeatures: string[];
  designTrends: string[];
  uniqueDifferentiators: string[];
  suggestedAPIs: Array<{
    name: string;
    purpose: string;
    cost: string;
    difficulty: string;
  }>;
  summary: string;
}

export interface ResearchResult {
  success: boolean;
  brief: ResearchBrief;
  sources: {
    perplexityCitations: string[];
    scrapedSites: string[];
  };
}

type ResearchStage = 
  | "idle" 
  | "searching" 
  | "analyzing" 
  | "synthesizing" 
  | "complete" 
  | "error";

export function useGrokResearch() {
  const [isResearching, setIsResearching] = useState(false);
  const [stage, setStage] = useState<ResearchStage>("idle");
  const [stageMessage, setStageMessage] = useState("");
  const [researchResult, setResearchResult] = useState<ResearchResult | null>(null);
  const [error, setError] = useState<string | null>(null);

  const conductResearch = useCallback(async (
    projectIdea: string,
    options?: {
      category?: string;
      depth?: "quick" | "standard" | "deep";
      onStageChange?: (stage: ResearchStage, message: string) => void;
    }
  ): Promise<ResearchResult | null> => {
    const { category, depth = "standard", onStageChange } = options || {};

    setIsResearching(true);
    setError(null);
    setResearchResult(null);

    const updateStage = (newStage: ResearchStage, message: string) => {
      setStage(newStage);
      setStageMessage(message);
      onStageChange?.(newStage, message);
    };

    try {
      // Get session for auth
      const { data: { session } } = await supabase.auth.getSession();
      if (!session) {
        throw new Error("Not authenticated");
      }

      // Stage 1: Searching
      updateStage("searching", `🔍 Researching the best ${category || "products"} in the market...`);
      await new Promise(resolve => setTimeout(resolve, 500)); // Small delay for UX

      // Stage 2: Analyzing
      updateStage("analyzing", "📊 Analyzing competitor designs and features...");

      // Call the research edge function
      const { data, error: invokeError } = await supabase.functions.invoke("grok-research", {
        body: {
          projectIdea,
          category,
          depth,
        },
      });

      if (invokeError) {
        throw new Error(invokeError.message);
      }

      if (!data?.success) {
        throw new Error(data?.error || "Research failed");
      }

      // Stage 3: Synthesizing
      updateStage("synthesizing", "✨ Creating your personalized design brief...");
      await new Promise(resolve => setTimeout(resolve, 300));

      // Stage 4: Complete
      updateStage("complete", "🚀 Research complete! Building your preview...");

      setResearchResult(data);
      setIsResearching(false);

      return data;

    } catch (err) {
      console.error("Research error:", err);
      const errorMessage = err instanceof Error ? err.message : "Research failed";
      setError(errorMessage);
      updateStage("error", `❌ ${errorMessage}`);
      setIsResearching(false);
      
      // Show toast but don't throw - allow graceful degradation
      toast.error("Research unavailable", {
        description: "Building with default templates instead.",
      });
      
      return null;
    }
  }, []);

  const resetResearch = useCallback(() => {
    setIsResearching(false);
    setStage("idle");
    setStageMessage("");
    setResearchResult(null);
    setError(null);
  }, []);

  const formatResearchForPrompt = useCallback((result: ResearchResult): string => {
    if (!result?.brief) return "";

    const { brief, sources } = result;

    return `
═══════════════════════════════════════════════════════════════════════════════
REAL-TIME COMPETITIVE RESEARCH (Live Web Data)
═══════════════════════════════════════════════════════════════════════════════

CATEGORY: ${brief.category.toUpperCase()}

TOP COMPETITORS ANALYZED:
${brief.competitors.map((c, i) => `
${i + 1}. ${c.name} (${c.url})
   - Key Features: ${c.features.join(", ") || "Modern design patterns"}
   - Design Patterns: ${c.designPatterns.join(", ")}
   ${c.uniqueElements?.length ? `- Unique Elements: ${c.uniqueElements.join(", ")}` : ""}
`).join("")}

RECOMMENDED FEATURES TO INCLUDE:
${brief.recommendedFeatures.map((f, i) => `${i + 1}. ${f}`).join("\n")}

CURRENT DESIGN TRENDS (2025-2026):
${brief.designTrends.map((t, i) => `• ${t}`).join("\n")}

YOUR UNIQUE DIFFERENTIATORS:
${brief.uniqueDifferentiators.map((d, i) => `★ ${d}`).join("\n")}

SUGGESTED API INTEGRATIONS:
${brief.suggestedAPIs.map(api => `
• ${api.name}: ${api.purpose}
  Cost: ${api.cost} | Difficulty: ${api.difficulty}
`).join("")}

STRATEGY SUMMARY: ${brief.summary}

Sources: ${sources.perplexityCitations.length} web results, ${sources.scrapedSites.length} sites analyzed
═══════════════════════════════════════════════════════════════════════════════
`;
  }, []);

  return {
    // State
    isResearching,
    stage,
    stageMessage,
    researchResult,
    error,

    // Actions
    conductResearch,
    resetResearch,
    formatResearchForPrompt,
  };
}
