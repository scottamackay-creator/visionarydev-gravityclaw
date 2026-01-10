import { useState, useCallback } from "react";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";

interface ProjectVersion {
  id: string;
  project_id: string;
  version_number: number;
  version_name: string;
  description: string | null;
  html_content: string | null;
  css_content: string | null;
  js_content: string | null;
  created_at: string;
  is_auto_save: boolean;
  trigger_action: string | null;
}

interface CreateVersionParams {
  projectId: string;
  versionName: string;
  description?: string;
  htmlContent?: string;
  cssContent?: string;
  jsContent?: string;
  isAutoSave?: boolean;
  triggerAction?: string;
}

export function useProjectVersions(projectId?: string) {
  const [versions, setVersions] = useState<ProjectVersion[]>([]);
  const [loading, setLoading] = useState(false);
  const [creating, setCreating] = useState(false);

  const fetchVersions = useCallback(async () => {
    if (!projectId) return;
    
    setLoading(true);
    const { data, error } = await supabase
      .from("project_versions")
      .select("*")
      .eq("project_id", projectId)
      .order("created_at", { ascending: false });

    if (error) {
      console.error("Error fetching versions:", error);
    } else {
      setVersions(data || []);
    }
    setLoading(false);
  }, [projectId]);

  const createVersion = useCallback(async ({
    projectId,
    versionName,
    description,
    htmlContent,
    cssContent,
    jsContent,
    isAutoSave = false,
    triggerAction,
  }: CreateVersionParams): Promise<ProjectVersion | null> => {
    setCreating(true);

    // Get the next version number
    const { data: latestVersion } = await supabase
      .from("project_versions")
      .select("version_number")
      .eq("project_id", projectId)
      .order("version_number", { ascending: false })
      .limit(1)
      .single();

    const nextVersionNumber = (latestVersion?.version_number || 0) + 1;

    const { data, error } = await supabase
      .from("project_versions")
      .insert({
        project_id: projectId,
        version_number: nextVersionNumber,
        version_name: versionName,
        description,
        html_content: htmlContent,
        css_content: cssContent,
        js_content: jsContent,
        is_auto_save: isAutoSave,
        trigger_action: triggerAction,
      })
      .select()
      .single();

    setCreating(false);

    if (error) {
      console.error("Error creating version:", error);
      toast.error("Failed to save version");
      return null;
    }

    if (!isAutoSave) {
      toast.success(`Saved: ${versionName}`);
    }

    // Update local state
    setVersions((prev) => [data, ...prev]);
    return data;
  }, []);

  const restoreVersion = useCallback(async (version: ProjectVersion): Promise<boolean> => {
    if (!version.html_content) {
      toast.error("Version has no content to restore");
      return false;
    }

    // Update the project with the version content
    const { error } = await supabase
      .from("projects")
      .update({
        html_content: version.html_content,
        css_content: version.css_content,
        js_content: version.js_content,
        updated_at: new Date().toISOString(),
      })
      .eq("id", version.project_id);

    if (error) {
      toast.error("Failed to restore version");
      return false;
    }

    toast.success(`Restored: ${version.version_name}`);
    return true;
  }, []);

  const deleteVersion = useCallback(async (versionId: string): Promise<boolean> => {
    const { error } = await supabase
      .from("project_versions")
      .delete()
      .eq("id", versionId);

    if (error) {
      toast.error("Failed to delete version");
      return false;
    }

    setVersions((prev) => prev.filter((v) => v.id !== versionId));
    toast.success("Version deleted");
    return true;
  }, []);

  // Auto-save before major changes
  const createCheckpoint = useCallback(async (
    projectId: string,
    currentHtml: string,
    actionDescription: string
  ): Promise<ProjectVersion | null> => {
    const versionName = `Before: ${actionDescription}`;
    return createVersion({
      projectId,
      versionName,
      description: `Auto-saved before ${actionDescription}`,
      htmlContent: currentHtml,
      isAutoSave: true,
      triggerAction: actionDescription,
    });
  }, [createVersion]);

  return {
    versions,
    loading,
    creating,
    fetchVersions,
    createVersion,
    restoreVersion,
    deleteVersion,
    createCheckpoint,
  };
}
