-- ============================================================================
-- SECURITY FIXES MIGRATION
-- Addressing findings from security scan
-- ============================================================================

-- 1. Add policy for users to view their own security events
CREATE POLICY "Users can view their own security events"
ON public.security_events
FOR SELECT
USING (auth.uid() = user_id);

-- 2. Restrict user_grok_profiles to user-only (remove admin access for privacy)
-- Drop existing admin policy if it exists
DROP POLICY IF EXISTS "Admins can view all profiles" ON public.user_grok_profiles;

-- 3. Add DELETE policy for daily_challenges
CREATE POLICY "Users can delete their own challenges"
ON public.daily_challenges
FOR DELETE
USING (auth.uid() = user_id);

-- 4. Add UPDATE policy for project_versions metadata
CREATE POLICY "Users can update their own version metadata"
ON public.project_versions
FOR UPDATE
USING (
  EXISTS (
    SELECT 1 FROM public.projects 
    WHERE projects.id = project_versions.project_id 
    AND projects.user_id = auth.uid()
  )
);

-- 5. Add UPDATE and DELETE policies for user_achievements
CREATE POLICY "Users can update their own achievements"
ON public.user_achievements
FOR UPDATE
USING (auth.uid() = user_id);

CREATE POLICY "Users can delete their own achievements"
ON public.user_achievements
FOR DELETE
USING (auth.uid() = user_id);

-- 6. Add UPDATE policy for project_assets
CREATE POLICY "Users can update their own project assets"
ON public.project_assets
FOR UPDATE
USING (
  EXISTS (
    SELECT 1 FROM public.projects 
    WHERE projects.id = project_assets.project_id 
    AND projects.user_id = auth.uid()
  )
);

-- 7. Add index for faster RLS checks on chat_messages
CREATE INDEX IF NOT EXISTS idx_chat_messages_session_id ON public.chat_messages(session_id);

-- 8. Add index for security events by user
CREATE INDEX IF NOT EXISTS idx_security_events_user_id ON public.security_events(user_id);

-- 9. Add a check to ensure control_room_changes are only accessible by admins
-- (Already should have RLS from creation, but ensure it's enabled)
ALTER TABLE public.control_room_changes ENABLE ROW LEVEL SECURITY;

-- Verify admin-only access for control_room_changes
DROP POLICY IF EXISTS "Admin access to control room changes" ON public.control_room_changes;
CREATE POLICY "Admin access to control room changes"
ON public.control_room_changes
FOR ALL
USING (
  EXISTS (
    SELECT 1 FROM public.user_roles 
    WHERE user_roles.user_id = auth.uid() 
    AND user_roles.role = 'admin'
  )
);

-- 10. Add a helpful comment to solution_knowledge for documentation
COMMENT ON TABLE public.solution_knowledge IS 'Admin-curated knowledge base of solutions. Admin-only access for curation, read-only for system queries.';

-- 11. Ensure site_components has proper RLS
ALTER TABLE public.site_components ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Admin access to site components" ON public.site_components;
CREATE POLICY "Admin access to site components"
ON public.site_components
FOR ALL
USING (
  EXISTS (
    SELECT 1 FROM public.user_roles 
    WHERE user_roles.user_id = auth.uid() 
    AND user_roles.role = 'admin'
  )
);