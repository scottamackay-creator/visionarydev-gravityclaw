-- ============================================
-- SECURITY HARDENING v2: Convert to PERMISSIVE with explicit auth checks
-- Drop the RESTRICTIVE policies and add proper PERMISSIVE ones
-- ============================================

-- Drop all the RESTRICTIVE policies we just created (they don't work as intended)
DROP POLICY IF EXISTS "Deny anonymous profiles access" ON public.profiles;
DROP POLICY IF EXISTS "Deny anonymous chat_messages access" ON public.chat_messages;
DROP POLICY IF EXISTS "Deny anonymous chat_sessions access" ON public.chat_sessions;
DROP POLICY IF EXISTS "Deny anonymous user_grok_profiles access" ON public.user_grok_profiles;
DROP POLICY IF EXISTS "Deny anonymous daily_challenges access" ON public.daily_challenges;
DROP POLICY IF EXISTS "Deny anonymous user_achievements access" ON public.user_achievements;
DROP POLICY IF EXISTS "Deny anonymous tutorial_progress access" ON public.tutorial_progress;
DROP POLICY IF EXISTS "Deny anonymous project_health_status access" ON public.project_health_status;
DROP POLICY IF EXISTS "Deny anonymous project_versions access" ON public.project_versions;
DROP POLICY IF EXISTS "Deny anonymous project_assets access" ON public.project_assets;
DROP POLICY IF EXISTS "Deny anonymous project_analytics access" ON public.project_analytics;
DROP POLICY IF EXISTS "Deny anonymous user_roles access" ON public.user_roles;

-- Now update existing policies to include explicit auth.uid() IS NOT NULL checks

-- PROFILES: Update the existing policies to require auth
DROP POLICY IF EXISTS "Users can view their own profile" ON public.profiles;
DROP POLICY IF EXISTS "Admins can view all profiles" ON public.profiles;
DROP POLICY IF EXISTS "Users can insert their own profile" ON public.profiles;
DROP POLICY IF EXISTS "Users can update their own profile" ON public.profiles;

CREATE POLICY "Users can view their own profile" 
ON public.profiles FOR SELECT 
USING (auth.uid() IS NOT NULL AND user_id = auth.uid());

CREATE POLICY "Admins can view all profiles" 
ON public.profiles FOR SELECT 
USING (auth.uid() IS NOT NULL AND EXISTS (SELECT 1 FROM public.user_roles WHERE user_id = auth.uid() AND role = 'admin'));

CREATE POLICY "Users can insert their own profile" 
ON public.profiles FOR INSERT 
WITH CHECK (auth.uid() IS NOT NULL AND user_id = auth.uid());

CREATE POLICY "Users can update their own profile" 
ON public.profiles FOR UPDATE 
USING (auth.uid() IS NOT NULL AND user_id = auth.uid());

-- CHAT_MESSAGES: Update existing policies
DROP POLICY IF EXISTS "Users can view messages from their sessions" ON public.chat_messages;
DROP POLICY IF EXISTS "Users can insert messages to their sessions" ON public.chat_messages;
DROP POLICY IF EXISTS "Admins can view all chat messages" ON public.chat_messages;

CREATE POLICY "Users can view messages from their sessions" 
ON public.chat_messages FOR SELECT 
USING (
  auth.uid() IS NOT NULL AND
  EXISTS (
    SELECT 1 FROM public.chat_sessions cs 
    WHERE cs.id = session_id AND cs.user_id = auth.uid()
  )
);

CREATE POLICY "Users can insert messages to their sessions" 
ON public.chat_messages FOR INSERT 
WITH CHECK (
  auth.uid() IS NOT NULL AND
  EXISTS (
    SELECT 1 FROM public.chat_sessions cs 
    WHERE cs.id = session_id AND cs.user_id = auth.uid()
  )
);

CREATE POLICY "Admins can view all chat messages" 
ON public.chat_messages FOR SELECT 
USING (auth.uid() IS NOT NULL AND EXISTS (SELECT 1 FROM public.user_roles WHERE user_id = auth.uid() AND role = 'admin'));

-- CHAT_SESSIONS: Update existing policies
DROP POLICY IF EXISTS "Users can view their own chat sessions" ON public.chat_sessions;
DROP POLICY IF EXISTS "Users can create their own chat sessions" ON public.chat_sessions;
DROP POLICY IF EXISTS "Users can update their own chat sessions" ON public.chat_sessions;
DROP POLICY IF EXISTS "Users can delete their own chat sessions" ON public.chat_sessions;
DROP POLICY IF EXISTS "Admins can view all chat sessions" ON public.chat_sessions;

CREATE POLICY "Users can view their own chat sessions" 
ON public.chat_sessions FOR SELECT 
USING (auth.uid() IS NOT NULL AND user_id = auth.uid());

CREATE POLICY "Users can create their own chat sessions" 
ON public.chat_sessions FOR INSERT 
WITH CHECK (auth.uid() IS NOT NULL AND user_id = auth.uid());

CREATE POLICY "Users can update their own chat sessions" 
ON public.chat_sessions FOR UPDATE 
USING (auth.uid() IS NOT NULL AND user_id = auth.uid());

CREATE POLICY "Users can delete their own chat sessions" 
ON public.chat_sessions FOR DELETE 
USING (auth.uid() IS NOT NULL AND user_id = auth.uid());

CREATE POLICY "Admins can view all chat sessions" 
ON public.chat_sessions FOR SELECT 
USING (auth.uid() IS NOT NULL AND EXISTS (SELECT 1 FROM public.user_roles WHERE user_id = auth.uid() AND role = 'admin'));

-- USER_GROK_PROFILES: Update existing policies
DROP POLICY IF EXISTS "Users can view their own grok profile" ON public.user_grok_profiles;
DROP POLICY IF EXISTS "Users can insert their own grok profile" ON public.user_grok_profiles;
DROP POLICY IF EXISTS "Users can update their own grok profile" ON public.user_grok_profiles;

CREATE POLICY "Users can view their own grok profile" 
ON public.user_grok_profiles FOR SELECT 
USING (auth.uid() IS NOT NULL AND user_id = auth.uid());

CREATE POLICY "Users can insert their own grok profile" 
ON public.user_grok_profiles FOR INSERT 
WITH CHECK (auth.uid() IS NOT NULL AND user_id = auth.uid());

CREATE POLICY "Users can update their own grok profile" 
ON public.user_grok_profiles FOR UPDATE 
USING (auth.uid() IS NOT NULL AND user_id = auth.uid());

-- DAILY_CHALLENGES: Update existing policies
DROP POLICY IF EXISTS "Users can view their own challenges" ON public.daily_challenges;
DROP POLICY IF EXISTS "Users can insert their own challenges" ON public.daily_challenges;
DROP POLICY IF EXISTS "Users can update their own challenges" ON public.daily_challenges;

CREATE POLICY "Users can view their own challenges" 
ON public.daily_challenges FOR SELECT 
USING (auth.uid() IS NOT NULL AND user_id = auth.uid());

CREATE POLICY "Users can insert their own challenges" 
ON public.daily_challenges FOR INSERT 
WITH CHECK (auth.uid() IS NOT NULL AND user_id = auth.uid());

CREATE POLICY "Users can update their own challenges" 
ON public.daily_challenges FOR UPDATE 
USING (auth.uid() IS NOT NULL AND user_id = auth.uid());

-- USER_ACHIEVEMENTS: Update existing policies
DROP POLICY IF EXISTS "Users can view their own achievements" ON public.user_achievements;
DROP POLICY IF EXISTS "Users can insert their own achievements" ON public.user_achievements;

CREATE POLICY "Users can view their own achievements" 
ON public.user_achievements FOR SELECT 
USING (auth.uid() IS NOT NULL AND user_id = auth.uid());

CREATE POLICY "Users can insert their own achievements" 
ON public.user_achievements FOR INSERT 
WITH CHECK (auth.uid() IS NOT NULL AND user_id = auth.uid());

-- TUTORIAL_PROGRESS: Update existing policies
DROP POLICY IF EXISTS "Users can view their own tutorial progress" ON public.tutorial_progress;
DROP POLICY IF EXISTS "Users can insert their own tutorial progress" ON public.tutorial_progress;
DROP POLICY IF EXISTS "Users can update their own tutorial progress" ON public.tutorial_progress;

CREATE POLICY "Users can view their own tutorial progress" 
ON public.tutorial_progress FOR SELECT 
USING (auth.uid() IS NOT NULL AND user_id = auth.uid());

CREATE POLICY "Users can insert their own tutorial progress" 
ON public.tutorial_progress FOR INSERT 
WITH CHECK (auth.uid() IS NOT NULL AND user_id = auth.uid());

CREATE POLICY "Users can update their own tutorial progress" 
ON public.tutorial_progress FOR UPDATE 
USING (auth.uid() IS NOT NULL AND user_id = auth.uid());