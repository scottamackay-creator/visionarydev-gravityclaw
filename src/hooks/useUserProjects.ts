import { useCallback } from "react";
import { supabase } from "@/integrations/supabase/client";

export interface ProjectSummary {
  id: string;
  title: string;
  description: string | null;
  html_content: string | null;
  project_context: string | null;
  updated_at: string;
}

export interface ProjectWithHistory {
  project: ProjectSummary;
  messages: Array<{
    role: string;
    content: string;
  }>;
}

/**
 * Hook for accessing user's projects across the platform
 * Enables cross-project reference capabilities
 */
export function useUserProjects() {
  /**
   * Fetch summaries of all user's projects
   * Used for cross-project reference detection
   */
  const fetchProjectSummaries = useCallback(async (): Promise<ProjectSummary[]> => {
    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) return [];

      const { data, error } = await supabase
        .from("projects")
        .select("id, title, description, html_content, project_context, updated_at")
        .eq("user_id", user.id)
        .order("updated_at", { ascending: false })
        .limit(20);

      if (error) throw error;
      return data || [];
    } catch (error) {
      console.error("Failed to fetch project summaries:", error);
      return [];
    }
  }, []);

  /**
   * Get full project context including chat history
   * Used when user explicitly references another project
   */
  const getProjectContext = useCallback(async (projectId: string): Promise<ProjectWithHistory | null> => {
    try {
      const { data: project, error: projectError } = await supabase
        .from("projects")
        .select("id, title, description, html_content, project_context, updated_at, chat_session_id")
        .eq("id", projectId)
        .single();

      if (projectError) throw projectError;

      let messages: Array<{ role: string; content: string }> = [];

      // Fetch chat history if available
      if (project.chat_session_id) {
        const { data: chatMessages } = await supabase
          .from("chat_messages")
          .select("role, content")
          .eq("session_id", project.chat_session_id)
          .order("created_at", { ascending: true })
          .limit(50);

        messages = chatMessages || [];
      }

      return {
        project: {
          id: project.id,
          title: project.title,
          description: project.description,
          html_content: project.html_content,
          project_context: project.project_context,
          updated_at: project.updated_at,
        },
        messages,
      };
    } catch (error) {
      console.error("Failed to get project context:", error);
      return null;
    }
  }, []);

  /**
   * Build a context string for Grok from project summaries
   * Used to inject awareness of other projects
   */
  const buildProjectsContextString = useCallback((projects: ProjectSummary[], excludeId?: string): string => {
    const filtered = projects.filter(p => p.id !== excludeId);
    if (filtered.length === 0) return "";

    const summaries = filtered.slice(0, 5).map(p => 
      `- "${p.title}": ${p.description || p.project_context || "No description"}`
    ).join("\n");

    return `\n[USER'S OTHER PROJECTS]\nThe user has ${filtered.length} other project(s):\n${summaries}\n\nIf they ask about these, you can reference them.`;
  }, []);

  return {
    fetchProjectSummaries,
    getProjectContext,
    buildProjectsContextString,
  };
}
