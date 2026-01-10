import { useState, useCallback, useEffect, useRef } from "react";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";
import { useGrokChat } from "./useGrokChat";
import type { SkillMode } from "@/components/chat/SkillModeSelector";

export interface InitialContextMessage {
  role: "user" | "assistant";
  content: string;
  createdAt: string;
}

export interface Project {
  id: string;
  title: string;
  description: string | null;
  html_content: string | null;
  css_content: string | null;
  js_content: string | null;
  is_published: boolean;
  published_url: string | null;
  published_at: string | null;
  chat_session_id: string | null;
  initial_context: InitialContextMessage[] | null;
  project_context: string | null;
}

interface UseProjectGrokChatOptions {
  projectId?: string;
  onError?: (error: Error) => void;
}

export function useProjectGrokChat(options: UseProjectGrokChatOptions = {}) {
  const { projectId, onError } = options;
  const [project, setProject] = useState<Project | null>(null);
  const [loadingProject, setLoadingProject] = useState(false);
  const [saving, setSaving] = useState(false);
  const [publishing, setPublishing] = useState(false);
  const [lastSaved, setLastSaved] = useState<Date | null>(null);

  const grokChat = useGrokChat({ onError });
  
  // Extract the specific function to avoid dependency on entire grokChat object
  const { loadSession: loadChatSession } = grokChat;

  // Load project and its linked chat session
  const loadProject = useCallback(async (id: string) => {
    setLoadingProject(true);
    try {
      const { data, error } = await supabase
        .from("projects")
        .select("*")
        .eq("id", id)
        .single();

      if (error) throw error;

      setProject({
        id: data.id,
        title: data.title,
        description: data.description,
        html_content: data.html_content,
        css_content: data.css_content,
        js_content: data.js_content,
        is_published: data.is_published || false,
        published_url: data.published_url,
        published_at: data.published_at,
        chat_session_id: data.chat_session_id,
        initial_context: (data.initial_context as unknown) as InitialContextMessage[] | null,
        project_context: data.project_context,
      });

      // Load linked chat session if exists
      if (data.chat_session_id) {
        await loadChatSession(data.chat_session_id);
      }

      return data;
    } catch (error) {
      console.error("Failed to load project:", error);
      toast.error("Failed to load project");
      onError?.(error as Error);
      return null;
    } finally {
      setLoadingProject(false);
    }
  }, [loadChatSession, onError]);

  // Create a new project
  const createProject = useCallback(async (title: string, description?: string): Promise<string | null> => {
    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) throw new Error("Not authenticated");

      const { data, error } = await supabase
        .from("projects")
        .insert({
          user_id: user.id,
          title,
          description: description || null,
        })
        .select()
        .single();

      if (error) throw error;

      setProject({
        id: data.id,
        title: data.title,
        description: data.description,
        html_content: null,
        css_content: null,
        js_content: null,
        is_published: false,
        published_url: null,
        published_at: null,
        chat_session_id: null,
        initial_context: null,
        project_context: null,
      });

      return data.id;
    } catch (error) {
      console.error("Failed to create project:", error);
      toast.error("Failed to create project");
      onError?.(error as Error);
      return null;
    }
  }, [onError]);

  // Save project content
  const saveProject = useCallback(async (htmlContent: string, cssContent?: string, jsContent?: string) => {
    if (!project) return false;

    setSaving(true);
    try {
      const updateData: Record<string, unknown> = {
        html_content: htmlContent,
        updated_at: new Date().toISOString(),
      };

      if (cssContent !== undefined) updateData.css_content = cssContent;
      if (jsContent !== undefined) updateData.js_content = jsContent;

      // Link chat session if we have one
      if (grokChat.currentSession?.id && !project.chat_session_id) {
        updateData.chat_session_id = grokChat.currentSession.id;
        
        // Also update the chat session to link back to the project
        await supabase
          .from("chat_sessions")
          .update({ project_id: project.id })
          .eq("id", grokChat.currentSession.id);
      }

      const { error } = await supabase
        .from("projects")
        .update(updateData)
        .eq("id", project.id);

      if (error) throw error;

      setProject(prev => prev ? {
        ...prev,
        html_content: htmlContent,
        css_content: cssContent ?? prev.css_content,
        js_content: jsContent ?? prev.js_content,
        chat_session_id: grokChat.currentSession?.id || prev.chat_session_id,
      } : null);

      setLastSaved(new Date());
      return true;
    } catch (error) {
      console.error("Failed to save project:", error);
      toast.error("Failed to save project");
      onError?.(error as Error);
      return false;
    } finally {
      setSaving(false);
    }
  }, [project, grokChat.currentSession, onError]);

  // Update project title
  const updateProjectTitle = useCallback(async (title: string) => {
    if (!project) return false;

    try {
      const { error } = await supabase
        .from("projects")
        .update({ title, updated_at: new Date().toISOString() })
        .eq("id", project.id);

      if (error) throw error;

      setProject(prev => prev ? { ...prev, title } : null);
      return true;
    } catch (error) {
      console.error("Failed to update title:", error);
      return false;
    }
  }, [project]);

  // Publish project
  const publishProject = useCallback(async (htmlContent?: string) => {
    if (!project) return null;

    setPublishing(true);
    try {
      const { data: { session } } = await supabase.auth.getSession();
      if (!session?.access_token) throw new Error("Not authenticated");

      const response = await fetch(
        `${import.meta.env.VITE_SUPABASE_URL}/functions/v1/publish-project`,
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${session.access_token}`,
            apikey: import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY,
          },
          body: JSON.stringify({
            projectId: project.id,
            htmlContent: htmlContent || project.html_content,
            cssContent: project.css_content,
            jsContent: project.js_content,
          }),
        }
      );

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || "Failed to publish");
      }

      setProject(prev => prev ? {
        ...prev,
        is_published: true,
        published_url: data.publishedUrl,
        published_at: new Date().toISOString(),
      } : null);

      toast.success("Project published successfully!");
      return data.publishedUrl;
    } catch (error) {
      console.error("Failed to publish:", error);
      toast.error("Failed to publish project");
      onError?.(error as Error);
      return null;
    } finally {
      setPublishing(false);
    }
  }, [project, onError]);

  // Unpublish project
  const unpublishProject = useCallback(async () => {
    if (!project) return false;

    setPublishing(true);
    try {
      const { data: { session } } = await supabase.auth.getSession();
      if (!session?.access_token) throw new Error("Not authenticated");

      const response = await fetch(
        `${import.meta.env.VITE_SUPABASE_URL}/functions/v1/publish-project`,
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${session.access_token}`,
            apikey: import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY,
          },
          body: JSON.stringify({
            projectId: project.id,
            action: "unpublish",
          }),
        }
      );

      if (!response.ok) {
        const data = await response.json();
        throw new Error(data.error || "Failed to unpublish");
      }

      setProject(prev => prev ? {
        ...prev,
        is_published: false,
        published_url: null,
        published_at: null,
      } : null);

      toast.success("Project unpublished");
      return true;
    } catch (error) {
      console.error("Failed to unpublish:", error);
      toast.error("Failed to unpublish project");
      return false;
    } finally {
      setPublishing(false);
    }
  }, [project]);

  // Use ref to avoid infinite loops with loadProject dependency
  const loadProjectRef = useRef(loadProject);
  loadProjectRef.current = loadProject;

  // Load project on mount if projectId provided
  useEffect(() => {
    if (projectId) {
      loadProjectRef.current(projectId);
    }
  }, [projectId]);

  return {
    // Project state
    project,
    loadingProject,
    saving,
    publishing,
    lastSaved,

    // Project actions
    loadProject,
    createProject,
    saveProject,
    updateProjectTitle,
    publishProject,
    unpublishProject,

    // Grok chat (pass through)
    ...grokChat,
  };
}
