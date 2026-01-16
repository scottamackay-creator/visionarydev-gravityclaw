-- Fix infinite RLS recursion on workspaces and workspace_members tables
-- Drop old overlapping policies that may cause recursion

-- Drop old workspace policies that don't use helper functions
DROP POLICY IF EXISTS "Users can view workspaces they own or are members of" ON public.workspaces;
DROP POLICY IF EXISTS "Users can view their workspaces" ON public.workspaces;

-- Drop old workspace_members policies that may conflict
DROP POLICY IF EXISTS "Members can view their workspace membership" ON public.workspace_members;
DROP POLICY IF EXISTS "Users can view workspace members" ON public.workspace_members;

-- Ensure the helper functions exist with proper SECURITY DEFINER
CREATE OR REPLACE FUNCTION public.is_workspace_owner(p_workspace_id uuid, p_user_id uuid)
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.workspaces
    WHERE id = p_workspace_id AND owner_id = p_user_id
  )
$$;

CREATE OR REPLACE FUNCTION public.is_workspace_member(p_workspace_id uuid, p_user_id uuid)
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.workspace_members
    WHERE workspace_id = p_workspace_id AND user_id = p_user_id
  )
$$;

-- Recreate clean policies using SECURITY DEFINER functions
-- Workspaces: Users can view workspaces they own or are members of
CREATE POLICY "workspace_select_policy" ON public.workspaces
  FOR SELECT USING (
    owner_id = auth.uid() 
    OR public.is_workspace_member(id, auth.uid())
  );

-- Workspace members: Users can view members of workspaces they belong to
CREATE POLICY "workspace_members_select_policy" ON public.workspace_members
  FOR SELECT USING (
    user_id = auth.uid()
    OR public.is_workspace_owner(workspace_id, auth.uid())
  );