-- Add RLS policy to allow anyone to view published projects
-- This is needed because the projects_public view uses security_invoker=on
-- which respects RLS policies on the underlying table

CREATE POLICY "Anyone can view published projects" 
ON public.projects 
FOR SELECT 
USING (is_published = true);

-- Note: This policy is safe because:
-- 1. It only allows SELECT (read-only)
-- 2. It only shows projects where is_published = true
-- 3. The projects_public view already filters out sensitive columns (user_id, context fields)
-- 4. Users still need their own policies to manage their projects (already exist)