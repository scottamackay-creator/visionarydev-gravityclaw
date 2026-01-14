-- Phase 1: Fix infinite recursion in workspace RLS policies

-- Create a security definer helper function to check workspace membership without triggering RLS
CREATE OR REPLACE FUNCTION public.is_workspace_member(p_workspace_id UUID, p_user_id UUID)
RETURNS BOOLEAN
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1 FROM workspace_members 
    WHERE workspace_id = p_workspace_id AND user_id = p_user_id
  );
$$;

-- Create a security definer helper function to check workspace ownership
CREATE OR REPLACE FUNCTION public.is_workspace_owner(p_workspace_id UUID, p_user_id UUID)
RETURNS BOOLEAN
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1 FROM workspaces 
    WHERE id = p_workspace_id AND owner_id = p_user_id
  );
$$;

-- Drop existing problematic policies on workspaces
DROP POLICY IF EXISTS "Members can view workspaces" ON public.workspaces;
DROP POLICY IF EXISTS "Users can view workspaces they belong to" ON public.workspaces;

-- Recreate workspaces SELECT policy using helper function (breaks circular dependency)
CREATE POLICY "Users can view their workspaces" ON public.workspaces
  FOR SELECT USING (
    owner_id = auth.uid() 
    OR public.is_workspace_member(id, auth.uid())
  );

-- Drop existing problematic policies on workspace_members
DROP POLICY IF EXISTS "Members can view workspace members" ON public.workspace_members;
DROP POLICY IF EXISTS "Users can view members of their workspaces" ON public.workspace_members;

-- Recreate workspace_members SELECT policy using helper function
CREATE POLICY "Users can view workspace members" ON public.workspace_members
  FOR SELECT USING (
    user_id = auth.uid()
    OR public.is_workspace_owner(workspace_id, auth.uid())
  );