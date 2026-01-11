import { useState, useCallback, useEffect } from "react";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";

interface GitHubConnection {
  id: string;
  project_id: string;
  repo_owner: string;
  repo_name: string;
  branch: string;
  last_sync_at: string | null;
  sync_status: string;
  last_commit_sha: string | null;
  auto_sync: boolean;
}

export function useGitHubConnection(projectId?: string | null) {
  const [connection, setConnection] = useState<GitHubConnection | null>(null);
  const [loading, setLoading] = useState(false);
  const [syncing, setSyncing] = useState(false);

  const fetchConnection = useCallback(async () => {
    if (!projectId) return;

    setLoading(true);
    const { data, error } = await supabase
      .from("github_connections")
      .select("*")
      .eq("project_id", projectId)
      .maybeSingle();

    if (error && error.code !== 'PGRST116') {
      console.error("Error fetching GitHub connection:", error);
    } else if (data) {
      setConnection(data);
    }
    setLoading(false);
  }, [projectId]);

  useEffect(() => {
    fetchConnection();
  }, [fetchConnection]);

  const connectRepo = useCallback(async (
    repoOwner: string,
    repoName: string,
    branch: string = "main"
  ) => {
    if (!projectId) {
      toast.error("No project selected");
      return false;
    }

    setLoading(true);
    const { data: userData } = await supabase.auth.getUser();
    
    if (!userData.user) {
      toast.error("Please sign in first");
      setLoading(false);
      return false;
    }

    const { data, error } = await supabase
      .from("github_connections")
      .upsert({
        project_id: projectId,
        user_id: userData.user.id,
        repo_owner: repoOwner,
        repo_name: repoName,
        branch,
        sync_status: "connected",
        auto_sync: true,
      }, { onConflict: 'project_id' })
      .select()
      .single();

    if (error) {
      console.error("Error connecting repo:", error);
      toast.error("Failed to connect repository");
      setLoading(false);
      return false;
    }

    setConnection(data);
    toast.success(`Connected to ${repoOwner}/${repoName}`);
    setLoading(false);
    return true;
  }, [projectId]);

  const disconnectRepo = useCallback(async () => {
    if (!connection) return;

    setLoading(true);
    const { error } = await supabase
      .from("github_connections")
      .delete()
      .eq("id", connection.id);

    if (error) {
      console.error("Error disconnecting repo:", error);
      toast.error("Failed to disconnect repository");
      setLoading(false);
      return false;
    }

    setConnection(null);
    toast.success("Repository disconnected");
    setLoading(false);
    return true;
  }, [connection]);

  const syncRepo = useCallback(async () => {
    if (!connection) return;

    setSyncing(true);
    
    // Update sync status
    await supabase
      .from("github_connections")
      .update({
        sync_status: "syncing",
        last_sync_at: new Date().toISOString(),
      })
      .eq("id", connection.id);

    // Simulate sync (in real app, would call edge function)
    await new Promise(resolve => setTimeout(resolve, 2000));

    const { error } = await supabase
      .from("github_connections")
      .update({
        sync_status: "synced",
        last_sync_at: new Date().toISOString(),
      })
      .eq("id", connection.id);

    if (error) {
      toast.error("Sync failed");
    } else {
      toast.success("Repository synced");
      fetchConnection();
    }

    setSyncing(false);
  }, [connection, fetchConnection]);

  const updateAutoSync = useCallback(async (enabled: boolean) => {
    if (!connection) return;

    const { error } = await supabase
      .from("github_connections")
      .update({ auto_sync: enabled })
      .eq("id", connection.id);

    if (error) {
      toast.error("Failed to update auto-sync");
    } else {
      setConnection({ ...connection, auto_sync: enabled });
      toast.success(`Auto-sync ${enabled ? "enabled" : "disabled"}`);
    }
  }, [connection]);

  return {
    connection,
    loading,
    syncing,
    connectRepo,
    disconnectRepo,
    syncRepo,
    updateAutoSync,
    refresh: fetchConnection,
  };
}
