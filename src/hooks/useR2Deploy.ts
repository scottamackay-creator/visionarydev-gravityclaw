import { useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";

interface DeployOptions {
  projectId: string;
  html: string;
  css?: string;
  js?: string;
  title: string;
  customDomain?: string;
}

interface DeployResult {
  success: boolean;
  url?: string;
  subdomainUrl?: string;
  r2Url?: string;
  key?: string;
  siteName?: string;
  deployedAt?: string;
  error?: string;
}

export function useR2Deploy() {
  const [isDeploying, setIsDeploying] = useState(false);
  const [lastDeployment, setLastDeployment] = useState<DeployResult | null>(null);

  const deploy = async (options: DeployOptions): Promise<DeployResult> => {
    setIsDeploying(true);

    try {
      // Get the current session for auth
      const { data: { session } } = await supabase.auth.getSession();
      if (!session) {
        throw new Error("Not authenticated");
      }

      const response = await supabase.functions.invoke("r2-deploy", {
        body: options,
      });

      if (response.error) {
        throw new Error(response.error.message || "Deployment failed");
      }

      const result = response.data as DeployResult;

      if (result.success) {
        setLastDeployment(result);
        const displayUrl = result.subdomainUrl || result.url;
        toast.success("Project deployed successfully!", {
          description: `Available at: ${displayUrl}`,
          action: {
            label: "Open",
            onClick: () => window.open(displayUrl, "_blank"),
          },
        });
      } else {
        throw new Error(result.error || "Unknown deployment error");
      }

      return result;
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : "Deployment failed";
      toast.error("Deployment failed", { description: errorMessage });
      return { success: false, error: errorMessage };
    } finally {
      setIsDeploying(false);
    }
  };

  return {
    deploy,
    isDeploying,
    lastDeployment,
  };
}
