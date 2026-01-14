-- Add missing RLS policies for team_permissions and project_branches

-- Team permissions UPDATE policy (uses team_id, not project_id)
CREATE POLICY "Users can update their own team permissions"
ON public.team_permissions
FOR UPDATE
TO authenticated
USING (user_id = auth.uid() OR granted_by = auth.uid());

-- Team permissions DELETE policy
CREATE POLICY "Users can delete team permissions they granted"
ON public.team_permissions
FOR DELETE
TO authenticated
USING (granted_by = auth.uid());

-- Project branches UPDATE policy
CREATE POLICY "Users can update branches for their projects"
ON public.project_branches
FOR UPDATE
TO authenticated
USING (
  EXISTS (
    SELECT 1 FROM public.projects p
    WHERE p.id = project_branches.project_id
    AND p.user_id = auth.uid()
  )
  OR created_by = auth.uid()
);

-- Project branches DELETE policy
CREATE POLICY "Users can delete branches for their projects"
ON public.project_branches
FOR DELETE
TO authenticated
USING (
  EXISTS (
    SELECT 1 FROM public.projects p
    WHERE p.id = project_branches.project_id
    AND p.user_id = auth.uid()
  )
  OR created_by = auth.uid()
);