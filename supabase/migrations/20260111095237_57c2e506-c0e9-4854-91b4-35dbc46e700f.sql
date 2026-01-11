-- ============================================
-- SECURITY HARDENING: Add explicit authentication checks
-- Prevents anonymous users from probing sensitive tables
-- ============================================

-- 1. Profiles table - Deny anonymous access
CREATE POLICY "Deny anonymous profiles access" 
ON public.profiles 
FOR SELECT 
USING (auth.uid() IS NOT NULL);

-- 2. Chat messages - Add explicit auth check
CREATE POLICY "Deny anonymous chat_messages access" 
ON public.chat_messages 
FOR SELECT 
USING (auth.uid() IS NOT NULL);

-- 3. Chat sessions - Deny anonymous access
CREATE POLICY "Deny anonymous chat_sessions access" 
ON public.chat_sessions 
FOR SELECT 
USING (auth.uid() IS NOT NULL);

-- 4. User grok profiles - Deny anonymous access
CREATE POLICY "Deny anonymous user_grok_profiles access" 
ON public.user_grok_profiles 
FOR SELECT 
USING (auth.uid() IS NOT NULL);

-- 5. Daily challenges - Deny anonymous access
CREATE POLICY "Deny anonymous daily_challenges access" 
ON public.daily_challenges 
FOR SELECT 
USING (auth.uid() IS NOT NULL);

-- 6. User achievements - Deny anonymous access
CREATE POLICY "Deny anonymous user_achievements access" 
ON public.user_achievements 
FOR SELECT 
USING (auth.uid() IS NOT NULL);

-- 7. Tutorial progress - Deny anonymous access
CREATE POLICY "Deny anonymous tutorial_progress access" 
ON public.tutorial_progress 
FOR SELECT 
USING (auth.uid() IS NOT NULL);

-- 8. Project health status - Deny anonymous access
CREATE POLICY "Deny anonymous project_health_status access" 
ON public.project_health_status 
FOR SELECT 
USING (auth.uid() IS NOT NULL);

-- 9. Project versions - Deny anonymous access  
CREATE POLICY "Deny anonymous project_versions access" 
ON public.project_versions 
FOR SELECT 
USING (auth.uid() IS NOT NULL);

-- 10. Project assets - Deny anonymous access
CREATE POLICY "Deny anonymous project_assets access" 
ON public.project_assets 
FOR SELECT 
USING (auth.uid() IS NOT NULL);

-- 11. Project analytics - Deny anonymous access
CREATE POLICY "Deny anonymous project_analytics access" 
ON public.project_analytics 
FOR SELECT 
USING (auth.uid() IS NOT NULL);

-- 12. User roles - Deny anonymous access
CREATE POLICY "Deny anonymous user_roles access" 
ON public.user_roles 
FOR SELECT 
USING (auth.uid() IS NOT NULL);

-- 13. Update blocked_entities policy to be more restrictive
-- Drop the overly permissive policy and replace with a specific check
DROP POLICY IF EXISTS "Anyone can check if they are blocked" ON public.blocked_entities;

CREATE POLICY "Check specific block status only" 
ON public.blocked_entities 
FOR SELECT 
USING (
  -- Allow admins to see all
  EXISTS (SELECT 1 FROM public.user_roles WHERE user_id = auth.uid() AND role = 'admin')
  OR
  -- Allow users to check only their own block status
  (auth.uid() IS NOT NULL AND entity_type = 'user' AND entity_value = auth.uid()::text)
);

-- 14. Consolidate project visibility - Add index for faster queries
CREATE INDEX IF NOT EXISTS idx_projects_visibility 
ON public.projects (is_published, is_public);

-- 15. Add index for faster session lookups
CREATE INDEX IF NOT EXISTS idx_chat_sessions_user_project 
ON public.chat_sessions (user_id, project_id);

-- 16. Add index for faster message queries
CREATE INDEX IF NOT EXISTS idx_chat_messages_session 
ON public.chat_messages (session_id, created_at DESC);