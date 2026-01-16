import { useState, useCallback } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { useToast } from "@/hooks/use-toast";

export interface LegalFinding {
  id: string;
  regulation: string;
  requirement: string;
  status: "pass" | "fail" | "warning" | "not_applicable";
  severity: "critical" | "high" | "medium" | "low" | "info";
  description: string;
  remediation?: string;
}

export interface LegalAudit {
  id: string;
  project_id: string | null;
  user_id: string;
  region: string;
  status: "pending" | "running" | "completed" | "failed";
  findings: LegalFinding[];
  score: number | null;
  recommendations: string[];
  regulations_checked: string[];
  created_at: string;
  completed_at: string | null;
}

export interface LegalRegulation {
  id: string;
  region: string;
  regulation_name: string;
  regulation_code: string;
  requirements: Array<{
    id: string;
    name: string;
    required: boolean;
    description: string;
  }>;
  description: string | null;
  official_url: string | null;
}

export function useLegalAudit(projectId?: string) {
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const [isRunning, setIsRunning] = useState(false);

  // Fetch user's audit history
  const { data: audits, isLoading: auditsLoading } = useQuery({
    queryKey: ["legal-audits", projectId],
    queryFn: async () => {
      let query = supabase
        .from("legal_audits")
        .select("*")
        .order("created_at", { ascending: false })
        .limit(20);

      if (projectId) {
        query = query.eq("project_id", projectId);
      }

      const { data, error } = await query;
      if (error) throw error;
      return (data || []).map((item) => ({
        ...item,
        findings: Array.isArray(item.findings) ? item.findings : [],
        recommendations: Array.isArray(item.recommendations) ? item.recommendations : [],
        status: item.status,
      })) as unknown as LegalAudit[];
    },
  });

  // Fetch available regulations
  const { data: regulations } = useQuery({
    queryKey: ["legal-regulations"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("legal_regulations")
        .select("*")
        .eq("is_active", true)
        .order("region");

      if (error) throw error;
      return (data || []).map((item) => ({
        ...item,
        requirements: Array.isArray(item.requirements) ? item.requirements : [],
      })) as unknown as LegalRegulation[];
    },
  });

  // Run a new legal audit
  const runAudit = useMutation({
    mutationFn: async ({
      region,
      projectId: auditProjectId,
    }: {
      region: string;
      projectId?: string;
    }) => {
      setIsRunning(true);

      const { data: { user } } = await supabase.auth.getUser();
      if (!user) throw new Error("Not authenticated");

      const { data, error } = await supabase.functions.invoke("agent-lex", {
        body: {
          action: "audit",
          data: {
            region,
            projectId: auditProjectId || projectId,
          },
        },
      });

      if (error) throw error;
      return data;
    },
    onSuccess: (data) => {
      setIsRunning(false);
      queryClient.invalidateQueries({ queryKey: ["legal-audits"] });
      
      const score = data.audit?.score ?? 0;
      const scoreEmoji = score >= 80 ? "✅" : score >= 50 ? "⚠️" : "❌";
      
      toast({
        title: `${scoreEmoji} Audit Complete`,
        description: `Compliance score: ${score}/100. Found ${data.audit?.findings?.length || 0} items.`,
      });
    },
    onError: (error) => {
      setIsRunning(false);
      toast({
        title: "Audit Failed",
        description: error instanceof Error ? error.message : "Unknown error",
        variant: "destructive",
      });
    },
  });

  // Quick compliance check for a specific regulation
  const checkCompliance = useCallback(
    async (regulationCode: string) => {
      try {
        const { data, error } = await supabase.functions.invoke("agent-lex", {
          body: {
            action: "check_compliance",
            data: {
              regulation: regulationCode,
              projectId,
            },
          },
        });

        if (error) throw error;
        return data;
      } catch (error) {
        toast({
          title: "Compliance Check Failed",
          description: error instanceof Error ? error.message : "Unknown error",
          variant: "destructive",
        });
        return null;
      }
    },
    [projectId, toast]
  );

  // Generate legal documents
  const generateDocument = useCallback(
    async (type: "privacy" | "terms" | "cookies" | "gdpr" | "ccpa") => {
      try {
        const { data, error } = await supabase.functions.invoke("agent-lex", {
          body: {
            action: "generate_documents",
            data: {
              documentType: type,
              projectId,
            },
          },
        });

        if (error) throw error;

        toast({
          title: "Document Generated",
          description: `${type.charAt(0).toUpperCase() + type.slice(1)} document is ready.`,
        });

        return data;
      } catch (error) {
        toast({
          title: "Generation Failed",
          description: error instanceof Error ? error.message : "Unknown error",
          variant: "destructive",
        });
        return null;
      }
    },
    [projectId, toast]
  );

  // Compare regions
  const compareRegions = useCallback(
    async (regions: string[]) => {
      try {
        const { data, error } = await supabase.functions.invoke("agent-lex", {
          body: {
            action: "compare_regions",
            data: { regions },
          },
        });

        if (error) throw error;
        return data;
      } catch (error) {
        toast({
          title: "Comparison Failed",
          description: error instanceof Error ? error.message : "Unknown error",
          variant: "destructive",
        });
        return null;
      }
    },
    [toast]
  );

  // Get the latest audit
  const latestAudit = audits?.[0];

  // Group regulations by region
  const regulationsByRegion = regulations?.reduce(
    (acc, reg) => {
      if (!acc[reg.region]) {
        acc[reg.region] = [];
      }
      acc[reg.region].push(reg);
      return acc;
    },
    {} as Record<string, LegalRegulation[]>
  );

  return {
    // Data
    audits,
    latestAudit,
    regulations,
    regulationsByRegion,

    // State
    auditsLoading,
    isRunning,

    // Actions
    runAudit: runAudit.mutate,
    checkCompliance,
    generateDocument,
    compareRegions,
  };
}
