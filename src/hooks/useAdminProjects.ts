import { useState, useEffect, useCallback } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";
import { toast } from "sonner";

export type AdminProjectType = 'site' | 'component' | 'experiment' | 'template' | 'campaign';
export type AdminProjectStatus = 'draft' | 'building' | 'review' | 'live' | 'archived';
export type DeployTarget = 'r2' | 'supabase_storage' | 'self_host' | 'custom_domain';

export interface AdminProject {
  id: string;
  admin_id: string;
  title: string;
  description: string | null;
  html_content: string;
  css_content: string;
  js_content: string;
  is_published: boolean;
  published_url: string | null;
  custom_domain: string | null;
  deploy_target: DeployTarget;
  project_type: AdminProjectType;
  status: AdminProjectStatus;
  chat_session_id: string | null;
  thumbnail_url: string | null;
  health_score: number;
  last_health_check: string | null;
  created_at: string;
  updated_at: string;
}

export interface AdminProjectFile {
  id: string;
  project_id: string;
  file_path: string;
  file_name: string;
  file_type: string;
  content: string;
  is_entry_point: boolean;
  created_at: string;
  updated_at: string;
}

export interface AdminProjectVersion {
  id: string;
  project_id: string;
  version_number: number;
  version_name: string | null;
  html_content: string | null;
  css_content: string | null;
  js_content: string | null;
  description: string | null;
  created_at: string;
}

interface CreateProjectInput {
  title: string;
  description?: string;
  project_type?: AdminProjectType;
  html_content?: string;
  css_content?: string;
  js_content?: string;
}

interface UpdateProjectInput {
  title?: string;
  description?: string;
  html_content?: string;
  css_content?: string;
  js_content?: string;
  status?: AdminProjectStatus;
  deploy_target?: DeployTarget;
  custom_domain?: string;
}

export function useAdminProjects() {
  const { user } = useAuth();
  const [projects, setProjects] = useState<AdminProject[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const fetchProjects = useCallback(async () => {
    if (!user) return;
    
    setLoading(true);
    setError(null);
    
    try {
      const { data, error: fetchError } = await supabase
        .from("admin_projects")
        .select("*")
        .order("updated_at", { ascending: false });

      if (fetchError) throw fetchError;
      setProjects((data || []) as AdminProject[]);
    } catch (err) {
      const message = err instanceof Error ? err.message : "Failed to fetch projects";
      setError(message);
      console.error("Error fetching admin projects:", err);
    } finally {
      setLoading(false);
    }
  }, [user]);

  useEffect(() => {
    fetchProjects();
  }, [fetchProjects]);

  // Real-time subscription
  useEffect(() => {
    if (!user) return;

    const channel = supabase
      .channel("admin-projects-changes")
      .on(
        "postgres_changes",
        {
          event: "*",
          schema: "public",
          table: "admin_projects",
        },
        (payload) => {
          if (payload.eventType === "INSERT") {
            setProjects((prev) => [payload.new as AdminProject, ...prev]);
          } else if (payload.eventType === "UPDATE") {
            setProjects((prev) =>
              prev.map((p) => (p.id === payload.new.id ? (payload.new as AdminProject) : p))
            );
          } else if (payload.eventType === "DELETE") {
            setProjects((prev) => prev.filter((p) => p.id !== payload.old.id));
          }
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [user]);

  const createProject = async (input: CreateProjectInput): Promise<AdminProject | null> => {
    if (!user) {
      toast.error("Not authenticated");
      return null;
    }

    try {
      const { data, error: createError } = await supabase
        .from("admin_projects")
        .insert({
          admin_id: user.id,
          title: input.title,
          description: input.description || null,
          project_type: input.project_type || "site",
          html_content: input.html_content || getDefaultHtml(input.title),
          css_content: input.css_content || getDefaultCss(),
          js_content: input.js_content || "",
        })
        .select()
        .single();

      if (createError) throw createError;

      toast.success("Project created successfully");
      return data as AdminProject;
    } catch (err) {
      const message = err instanceof Error ? err.message : "Failed to create project";
      toast.error(message);
      return null;
    }
  };

  const updateProject = async (
    projectId: string,
    input: UpdateProjectInput
  ): Promise<boolean> => {
    try {
      const { error: updateError } = await supabase
        .from("admin_projects")
        .update({
          ...input,
          updated_at: new Date().toISOString(),
        })
        .eq("id", projectId);

      if (updateError) throw updateError;

      toast.success("Project updated");
      return true;
    } catch (err) {
      const message = err instanceof Error ? err.message : "Failed to update project";
      toast.error(message);
      return false;
    }
  };

  const deleteProject = async (projectId: string): Promise<boolean> => {
    try {
      const { error: deleteError } = await supabase
        .from("admin_projects")
        .delete()
        .eq("id", projectId);

      if (deleteError) throw deleteError;

      toast.success("Project deleted");
      return true;
    } catch (err) {
      const message = err instanceof Error ? err.message : "Failed to delete project";
      toast.error(message);
      return false;
    }
  };

  const duplicateProject = async (projectId: string): Promise<AdminProject | null> => {
    const project = projects.find((p) => p.id === projectId);
    if (!project) {
      toast.error("Project not found");
      return null;
    }

    return createProject({
      title: `${project.title} (Copy)`,
      description: project.description || undefined,
      project_type: project.project_type,
      html_content: project.html_content,
      css_content: project.css_content,
      js_content: project.js_content,
    });
  };

  const createVersion = async (
    projectId: string,
    versionName?: string,
    description?: string
  ): Promise<boolean> => {
    const project = projects.find((p) => p.id === projectId);
    if (!project) {
      toast.error("Project not found");
      return false;
    }

    try {
      // Get current version count
      const { count } = await supabase
        .from("admin_project_versions")
        .select("*", { count: "exact", head: true })
        .eq("project_id", projectId);

      const { error: versionError } = await supabase
        .from("admin_project_versions")
        .insert({
          project_id: projectId,
          version_number: (count || 0) + 1,
          version_name: versionName || `Version ${(count || 0) + 1}`,
          html_content: project.html_content,
          css_content: project.css_content,
          js_content: project.js_content,
          description,
        });

      if (versionError) throw versionError;

      toast.success("Version saved");
      return true;
    } catch (err) {
      const message = err instanceof Error ? err.message : "Failed to create version";
      toast.error(message);
      return false;
    }
  };

  const getVersions = async (projectId: string): Promise<AdminProjectVersion[]> => {
    try {
      const { data, error: fetchError } = await supabase
        .from("admin_project_versions")
        .select("*")
        .eq("project_id", projectId)
        .order("version_number", { ascending: false });

      if (fetchError) throw fetchError;
      return (data || []) as AdminProjectVersion[];
    } catch (err) {
      console.error("Error fetching versions:", err);
      return [];
    }
  };

  const restoreVersion = async (projectId: string, versionId: string): Promise<boolean> => {
    try {
      const { data: version, error: fetchError } = await supabase
        .from("admin_project_versions")
        .select("*")
        .eq("id", versionId)
        .single();

      if (fetchError) throw fetchError;

      const { error: updateError } = await supabase
        .from("admin_projects")
        .update({
          html_content: version.html_content,
          css_content: version.css_content,
          js_content: version.js_content,
          updated_at: new Date().toISOString(),
        })
        .eq("id", projectId);

      if (updateError) throw updateError;

      toast.success("Version restored");
      return true;
    } catch (err) {
      const message = err instanceof Error ? err.message : "Failed to restore version";
      toast.error(message);
      return false;
    }
  };

  return {
    projects,
    loading,
    error,
    fetchProjects,
    createProject,
    updateProject,
    deleteProject,
    duplicateProject,
    createVersion,
    getVersions,
    restoreVersion,
  };
}

// Default templates
function getDefaultHtml(title: string): string {
  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>${title}</title>
</head>
<body>
  <main class="container">
    <h1>${title}</h1>
    <p>Start building your site here...</p>
  </main>
</body>
</html>`;
}

function getDefaultCss(): string {
  return `* {
  margin: 0;
  padding: 0;
  box-sizing: border-box;
}

body {
  font-family: system-ui, -apple-system, sans-serif;
  line-height: 1.6;
  color: #1a1a1a;
  background: #fafafa;
}

.container {
  max-width: 1200px;
  margin: 0 auto;
  padding: 2rem;
}

h1 {
  font-size: 2.5rem;
  margin-bottom: 1rem;
}`;
}
