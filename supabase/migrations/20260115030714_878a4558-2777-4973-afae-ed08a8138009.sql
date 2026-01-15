-- Table: active_sessions for tracking concurrent logins
CREATE TABLE public.active_sessions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE NOT NULL,
  session_id TEXT NOT NULL UNIQUE,
  device_fingerprint TEXT,
  device_name TEXT,
  device_type TEXT,
  ip_address TEXT,
  location TEXT,
  workspace_mode TEXT DEFAULT 'primary',
  last_activity TIMESTAMPTZ DEFAULT now(),
  created_at TIMESTAMPTZ DEFAULT now(),
  is_current BOOLEAN DEFAULT false
);

-- Indexes for fast lookups
CREATE INDEX idx_active_sessions_user_id ON public.active_sessions(user_id);
CREATE INDEX idx_active_sessions_last_activity ON public.active_sessions(last_activity);

-- Enable RLS
ALTER TABLE public.active_sessions ENABLE ROW LEVEL SECURITY;

-- Users can view their own sessions
CREATE POLICY "Users can view own sessions"
  ON public.active_sessions FOR SELECT
  TO authenticated
  USING (user_id = auth.uid());

-- Users can insert their own sessions
CREATE POLICY "Users can insert own sessions"
  ON public.active_sessions FOR INSERT
  TO authenticated
  WITH CHECK (user_id = auth.uid());

-- Users can update their own sessions
CREATE POLICY "Users can update own sessions"
  ON public.active_sessions FOR UPDATE
  TO authenticated
  USING (user_id = auth.uid());

-- Users can delete their own sessions
CREATE POLICY "Users can delete own sessions"
  ON public.active_sessions FOR DELETE
  TO authenticated
  USING (user_id = auth.uid());

-- Admins can view all sessions
CREATE POLICY "Admins can view all sessions"
  ON public.active_sessions FOR SELECT
  TO authenticated
  USING (public.has_role(auth.uid(), 'admin'));

-- Table: session_limits (configurable per role)
CREATE TABLE public.session_limits (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  role app_role NOT NULL UNIQUE,
  max_sessions INTEGER NOT NULL DEFAULT 2,
  warn_on_exceed BOOLEAN DEFAULT true,
  updated_at TIMESTAMPTZ DEFAULT now()
);

-- Enable RLS on session_limits
ALTER TABLE public.session_limits ENABLE ROW LEVEL SECURITY;

-- Everyone can read session limits
CREATE POLICY "Anyone can read session limits"
  ON public.session_limits FOR SELECT
  TO authenticated
  USING (true);

-- Only admins can modify session limits
CREATE POLICY "Admins can manage session limits"
  ON public.session_limits FOR ALL
  TO authenticated
  USING (public.has_role(auth.uid(), 'admin'));

-- Seed default limits
INSERT INTO public.session_limits (role, max_sessions, warn_on_exceed) VALUES
  ('user', 2, true),
  ('moderator', 3, true),
  ('admin', 4, false);

-- Function: get_session_limit for a user
CREATE OR REPLACE FUNCTION public.get_session_limit(_user_id UUID)
RETURNS TABLE(max_sessions INTEGER, warn_on_exceed BOOLEAN)
LANGUAGE sql STABLE SECURITY DEFINER
SET search_path = public
AS $$
  SELECT COALESCE(sl.max_sessions, 2), COALESCE(sl.warn_on_exceed, true)
  FROM public.session_limits sl
  JOIN public.user_roles ur ON ur.role = sl.role
  WHERE ur.user_id = _user_id
  ORDER BY sl.max_sessions DESC
  LIMIT 1;
$$;

-- Function: cleanup stale sessions (older than 24 hours)
CREATE OR REPLACE FUNCTION public.cleanup_stale_sessions()
RETURNS void
LANGUAGE plpgsql SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  DELETE FROM public.active_sessions
  WHERE last_activity < now() - INTERVAL '24 hours';
END;
$$;

-- Enable realtime for live monitoring
ALTER PUBLICATION supabase_realtime ADD TABLE public.active_sessions;