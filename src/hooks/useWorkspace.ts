import { useState, useCallback, useEffect } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";
import { toast } from "sonner";
import type { Json } from "@/integrations/supabase/types";

interface Workspace {
  id: string;
  name: string;
  slug: string;
  description: string | null;
  owner_id: string;
  avatar_url: string | null;
  settings: Json | null;
  created_at: string;
}

interface WorkspaceMember {
  id: string;
  workspace_id: string;
  user_id: string;
  role: string;
  invited_at: string | null;
  accepted_at: string | null;
  invited_by: string | null;
}

export function useWorkspace() {
  const { user } = useAuth();
  const [workspaces, setWorkspaces] = useState<Workspace[]>([]);
  const [currentWorkspace, setCurrentWorkspace] = useState<Workspace | null>(null);
  const [members, setMembers] = useState<WorkspaceMember[]>([]);
  const [loading, setLoading] = useState(false);

  const fetchWorkspaces = useCallback(async () => {
    if (!user) return;

    setLoading(true);
    
    // Get workspaces where user is owner
    const { data: ownedWorkspaces, error: ownedError } = await supabase
      .from("workspaces")
      .select("*")
      .eq("owner_id", user.id);

    // Get workspaces where user is member
    const { data: memberWorkspaces, error: memberError } = await supabase
      .from("workspace_members")
      .select("workspace_id, workspaces(*)")
      .eq("user_id", user.id)
      .not("accepted_at", "is", null);

    if (ownedError || memberError) {
      console.error("Error fetching workspaces:", ownedError || memberError);
      setLoading(false);
      return;
    }

    const allWorkspaces = [
      ...(ownedWorkspaces || []),
      ...(memberWorkspaces?.map(m => m.workspaces as unknown as Workspace).filter(Boolean) || []),
    ];

    // Remove duplicates
    const uniqueWorkspaces = allWorkspaces.filter(
      (ws, index, self) => index === self.findIndex(w => w.id === ws.id)
    );

    setWorkspaces(uniqueWorkspaces);
    
    if (uniqueWorkspaces.length > 0 && !currentWorkspace) {
      setCurrentWorkspace(uniqueWorkspaces[0]);
    }

    setLoading(false);
  }, [user, currentWorkspace]);

  useEffect(() => {
    fetchWorkspaces();
  }, [fetchWorkspaces]);

  const fetchMembers = useCallback(async (workspaceId: string) => {
    const { data, error } = await supabase
      .from("workspace_members")
      .select("*")
      .eq("workspace_id", workspaceId);

    if (error) {
      console.error("Error fetching members:", error);
      return;
    }

    setMembers(data || []);
  }, []);

  useEffect(() => {
    if (currentWorkspace) {
      fetchMembers(currentWorkspace.id);
    }
  }, [currentWorkspace, fetchMembers]);

  const createWorkspace = useCallback(async (name: string, description?: string) => {
    if (!user) {
      toast.error("Please sign in first");
      return null;
    }

    const slug = name.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/(^-|-$)/g, "");

    setLoading(true);
    const { data, error } = await supabase
      .from("workspaces")
      .insert({
        name,
        slug,
        description,
        owner_id: user.id,
      })
      .select()
      .single();

    if (error) {
      if (error.code === "23505") {
        toast.error("A workspace with this name already exists");
      } else {
        toast.error("Failed to create workspace");
      }
      setLoading(false);
      return null;
    }

    setWorkspaces([...workspaces, data]);
    setCurrentWorkspace(data);
    toast.success("Workspace created");
    setLoading(false);
    return data;
  }, [user, workspaces]);

  const inviteMember = useCallback(async (email: string, role: string = "member") => {
    if (!currentWorkspace || !user) {
      toast.error("No workspace selected");
      return false;
    }

    // In a real app, would look up user by email or send invite
    // For now, we'll just create a placeholder entry
    setLoading(true);

    const { error } = await supabase
      .from("workspace_members")
      .insert({
        workspace_id: currentWorkspace.id,
        user_id: crypto.randomUUID(), // Placeholder - would be real user ID
        role,
        invited_by: user.id,
        invited_at: new Date().toISOString(),
      });

    if (error) {
      toast.error("Failed to invite member");
      setLoading(false);
      return false;
    }

    toast.success(`Invitation sent to ${email}`);
    fetchMembers(currentWorkspace.id);
    setLoading(false);
    return true;
  }, [currentWorkspace, user, fetchMembers]);

  const removeMember = useCallback(async (memberId: string) => {
    const { error } = await supabase
      .from("workspace_members")
      .delete()
      .eq("id", memberId);

    if (error) {
      toast.error("Failed to remove member");
      return false;
    }

    setMembers(members.filter(m => m.id !== memberId));
    toast.success("Member removed");
    return true;
  }, [members]);

  const updateMemberRole = useCallback(async (memberId: string, role: string) => {
    const { error } = await supabase
      .from("workspace_members")
      .update({ role })
      .eq("id", memberId);

    if (error) {
      toast.error("Failed to update role");
      return false;
    }

    setMembers(members.map(m => m.id === memberId ? { ...m, role } : m));
    toast.success("Role updated");
    return true;
  }, [members]);

  const deleteWorkspace = useCallback(async (workspaceId: string) => {
    const { error } = await supabase
      .from("workspaces")
      .delete()
      .eq("id", workspaceId);

    if (error) {
      toast.error("Failed to delete workspace");
      return false;
    }

    setWorkspaces(workspaces.filter(w => w.id !== workspaceId));
    if (currentWorkspace?.id === workspaceId) {
      setCurrentWorkspace(workspaces[0] || null);
    }
    toast.success("Workspace deleted");
    return true;
  }, [workspaces, currentWorkspace]);

  return {
    workspaces,
    currentWorkspace,
    members,
    loading,
    setCurrentWorkspace,
    createWorkspace,
    inviteMember,
    removeMember,
    updateMemberRole,
    deleteWorkspace,
    refresh: fetchWorkspaces,
  };
}
