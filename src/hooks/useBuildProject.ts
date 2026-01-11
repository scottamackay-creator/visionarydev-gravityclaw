import { useState, useCallback } from "react";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";
import type { Json } from "@/integrations/supabase/types";

interface BuildLog {
  id: string;
  project_id: string;
  build_number: number;
  status: string;
  started_at: string | null;
  completed_at: string | null;
  error_message: string | null;
  logs: string[];
  artifacts: Json | null;
}

export function useBuildProject(projectId?: string | null) {
  const [building, setBuilding] = useState(false);
  const [buildLogs, setBuildLogs] = useState<BuildLog[]>([]);
  const [currentBuild, setCurrentBuild] = useState<BuildLog | null>(null);

  const fetchBuildLogs = useCallback(async () => {
    if (!projectId) return;

    const { data, error } = await supabase
      .from("build_logs")
      .select("*")
      .eq("project_id", projectId)
      .order("build_number", { ascending: false })
      .limit(10);

    if (error) {
      console.error("Error fetching build logs:", error);
      return;
    }

    setBuildLogs(data || []);
  }, [projectId]);

  const buildProject = useCallback(async (optimize: boolean = true) => {
    if (!projectId) {
      toast.error("No project selected");
      return null;
    }

    setBuilding(true);
    toast.info("Starting build...");

    try {
      const { data, error } = await supabase.functions.invoke("build-project", {
        body: { projectId, optimize },
      });

      if (error) throw error;

      if (data.success) {
        toast.success(`Build #${data.buildNumber} complete!`);
        fetchBuildLogs();
        return data.output;
      } else {
        throw new Error(data.error || "Build failed");
      }
    } catch (error: unknown) {
      const errMsg = error instanceof Error ? error.message : "Build failed";
      console.error("Build error:", error);
      toast.error(errMsg);
      return null;
    } finally {
      setBuilding(false);
    }
  }, [projectId, fetchBuildLogs]);

  const getBuildOutput = useCallback(async (buildId: string) => {
    const { data, error } = await supabase
      .from("build_logs")
      .select("artifacts")
      .eq("id", buildId)
      .single();

    if (error || !data || !data.artifacts) return null;
    
    // Safely access artifacts.html
    const artifacts = data.artifacts as Record<string, unknown>;
    return typeof artifacts.html === "string" ? artifacts.html : null;
  }, []);

  return {
    building,
    buildLogs,
    currentBuild,
    buildProject,
    fetchBuildLogs,
    getBuildOutput,
  };
}
