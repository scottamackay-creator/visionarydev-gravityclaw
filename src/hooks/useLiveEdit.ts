import { useState, useCallback, useEffect } from "react";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";

interface LiveEditSession {
  id: string;
  projectId: string;
  token: string;
  expiresAt: string;
  projectTitle: string;
  changesCount: number;
}

interface LiveEditChange {
  id: string;
  changeType: string;
  grokPrompt: string;
  deployedAt: string;
  status: string;
}

export function useLiveEdit(projectId: string | null) {
  const [session, setSession] = useState<LiveEditSession | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [isDeploying, setIsDeploying] = useState(false);
  const [recentChanges, setRecentChanges] = useState<LiveEditChange[]>([]);

  // Load session from storage
  useEffect(() => {
    if (!projectId) return;
    
    const stored = sessionStorage.getItem(`live_edit_${projectId}`);
    if (stored) {
      try {
        const parsed = JSON.parse(stored);
        if (new Date(parsed.expiresAt) > new Date()) {
          setSession(parsed);
        } else {
          sessionStorage.removeItem(`live_edit_${projectId}`);
        }
      } catch {
        sessionStorage.removeItem(`live_edit_${projectId}`);
      }
    }
  }, [projectId]);

  // Load recent changes
  useEffect(() => {
    if (!session?.id) return;
    
    const loadChanges = async () => {
      const { data } = await supabase
        .from("live_edit_changes")
        .select("id, change_type, grok_prompt, deployed_at, status")
        .eq("session_id", session.id)
        .order("created_at", { ascending: false })
        .limit(10);
      
      if (data) {
        setRecentChanges(data.map(c => ({
          id: c.id,
          changeType: c.change_type,
          grokPrompt: c.grok_prompt || "",
          deployedAt: c.deployed_at || "",
          status: c.status || "pending",
        })));
      }
    };
    
    loadChanges();
  }, [session?.id]);

  const startSession = useCallback(async (domain?: string) => {
    if (!projectId) {
      toast.error("No project selected");
      return null;
    }

    setIsLoading(true);
    try {
      const { data: { session: authSession } } = await supabase.auth.getSession();
      if (!authSession) {
        toast.error("Please log in to enable live editing");
        return null;
      }

      const { data, error } = await supabase.functions.invoke("live-edit-auth", {
        body: { projectId, domain, action: "create" },
      });

      if (error) throw error;
      if (!data.success) throw new Error(data.error);

      const newSession: LiveEditSession = {
        id: data.sessionId,
        projectId,
        token: data.token,
        expiresAt: data.expiresAt,
        projectTitle: data.projectTitle,
        changesCount: 0,
      };

      setSession(newSession);
      sessionStorage.setItem(`live_edit_${projectId}`, JSON.stringify(newSession));
      
      toast.success("Live edit mode activated", {
        description: `Session expires in 15 minutes`,
      });

      return newSession;
    } catch (error) {
      console.error("Start session error:", error);
      toast.error("Failed to start live edit session", {
        description: error instanceof Error ? error.message : "Unknown error",
      });
      return null;
    } finally {
      setIsLoading(false);
    }
  }, [projectId]);

  const validateSession = useCallback(async (): Promise<boolean> => {
    if (!session || !projectId) return false;

    try {
      const { data, error } = await supabase.functions.invoke("live-edit-auth", {
        body: { projectId, token: session.token, action: "validate" },
      });

      if (error || !data.valid) {
        setSession(null);
        sessionStorage.removeItem(`live_edit_${projectId}`);
        return false;
      }

      // Update changes count
      setSession(prev => prev ? { ...prev, changesCount: data.changesCount } : null);
      return true;
    } catch {
      return false;
    }
  }, [session, projectId]);

  const deploy = useCallback(async (
    html: string,
    css?: string,
    js?: string,
    changeType: string = "live_edit",
    grokPrompt?: string,
    grokResponse?: string
  ) => {
    if (!session || !projectId) {
      toast.error("No active session");
      return null;
    }

    // Validate session first
    const isValid = await validateSession();
    if (!isValid) {
      toast.error("Session expired", {
        description: "Please start a new live edit session",
      });
      return null;
    }

    setIsDeploying(true);
    try {
      const { data, error } = await supabase.functions.invoke("live-deploy", {
        body: {
          projectId,
          sessionId: session.id,
          html,
          css,
          js,
          changeType,
          grokPrompt,
          grokResponse,
        },
        headers: {
          "x-live-edit-token": session.token,
        },
      });

      if (error) throw error;
      if (!data.success) throw new Error(data.error);

      // Update session changes count
      setSession(prev => prev ? { ...prev, changesCount: data.changesCount } : null);
      
      // Add to recent changes
      setRecentChanges(prev => [{
        id: data.changeId,
        changeType,
        grokPrompt: grokPrompt || "",
        deployedAt: data.deployedAt,
        status: "deployed",
      }, ...prev.slice(0, 9)]);

      toast.success("Changes deployed!", {
        description: `Live at ${data.url}`,
        action: {
          label: "Open",
          onClick: () => window.open(data.url, "_blank"),
        },
      });

      return data;
    } catch (error) {
      console.error("Deploy error:", error);
      toast.error("Deployment failed", {
        description: error instanceof Error ? error.message : "Unknown error",
      });
      return null;
    } finally {
      setIsDeploying(false);
    }
  }, [session, projectId, validateSession]);

  const endSession = useCallback(async () => {
    if (!projectId) return;

    try {
      await supabase.functions.invoke("live-edit-auth", {
        body: { projectId, action: "revoke" },
      });
    } catch (error) {
      console.error("End session error:", error);
    }

    setSession(null);
    sessionStorage.removeItem(`live_edit_${projectId}`);
    toast.info("Live edit session ended");
  }, [projectId]);

  const extendSession = useCallback(async () => {
    if (!session) return null;
    
    // End current session and start a new one
    await endSession();
    return startSession();
  }, [session, endSession, startSession]);

  return {
    session,
    isLoading,
    isDeploying,
    recentChanges,
    startSession,
    validateSession,
    deploy,
    endSession,
    extendSession,
    isActive: !!session && new Date(session.expiresAt) > new Date(),
  };
}
