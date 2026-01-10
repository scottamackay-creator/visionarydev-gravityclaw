-- Agent Neo Security System Tables

-- Security event types
CREATE TYPE public.security_severity AS ENUM ('low', 'medium', 'high', 'critical');
CREATE TYPE public.security_event_type AS ENUM ('brute_force', 'mass_change', 'access_violation', 'suspicious_pattern', 'scan_result', 'auth_anomaly', 'rls_violation');
CREATE TYPE public.blocked_entity_type AS ENUM ('ip', 'user');
CREATE TYPE public.scan_status AS ENUM ('running', 'completed', 'failed');

-- Security Events Table - Core event logging
CREATE TABLE public.security_events (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  event_type security_event_type NOT NULL,
  severity security_severity NOT NULL DEFAULT 'low',
  source_ip TEXT,
  user_id UUID,
  details JSONB DEFAULT '{}',
  grok_analysis TEXT,
  recommended_action TEXT,
  resolved BOOLEAN DEFAULT FALSE,
  resolved_at TIMESTAMPTZ,
  resolved_by UUID,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- Blocked Entities Table - IP and user blocks
CREATE TABLE public.blocked_entities (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  entity_type blocked_entity_type NOT NULL,
  entity_value TEXT NOT NULL,
  reason TEXT NOT NULL,
  blocked_by TEXT NOT NULL DEFAULT 'admin',
  expires_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE(entity_type, entity_value)
);

-- Security Scans Table - Scan history
CREATE TABLE public.security_scans (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  scan_type TEXT NOT NULL DEFAULT 'manual',
  status scan_status NOT NULL DEFAULT 'running',
  findings_count INTEGER DEFAULT 0,
  summary TEXT,
  started_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  completed_at TIMESTAMPTZ,
  triggered_by UUID
);

-- Add login tracking columns to profiles
ALTER TABLE public.profiles 
ADD COLUMN IF NOT EXISTS login_attempts INTEGER DEFAULT 0,
ADD COLUMN IF NOT EXISTS last_failed_login TIMESTAMPTZ,
ADD COLUMN IF NOT EXISTS locked_until TIMESTAMPTZ;

-- Enable RLS on all security tables
ALTER TABLE public.security_events ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.blocked_entities ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.security_scans ENABLE ROW LEVEL SECURITY;

-- RLS Policies for security_events (admin only)
CREATE POLICY "Admins can view all security events"
ON public.security_events
FOR SELECT
USING (has_role(auth.uid(), 'admin'::app_role));

CREATE POLICY "Admins can insert security events"
ON public.security_events
FOR INSERT
WITH CHECK (has_role(auth.uid(), 'admin'::app_role));

CREATE POLICY "Admins can update security events"
ON public.security_events
FOR UPDATE
USING (has_role(auth.uid(), 'admin'::app_role));

CREATE POLICY "Admins can delete security events"
ON public.security_events
FOR DELETE
USING (has_role(auth.uid(), 'admin'::app_role));

-- RLS Policies for blocked_entities (admin only)
CREATE POLICY "Admins can view blocked entities"
ON public.blocked_entities
FOR SELECT
USING (has_role(auth.uid(), 'admin'::app_role));

CREATE POLICY "Admins can insert blocked entities"
ON public.blocked_entities
FOR INSERT
WITH CHECK (has_role(auth.uid(), 'admin'::app_role));

CREATE POLICY "Admins can update blocked entities"
ON public.blocked_entities
FOR UPDATE
USING (has_role(auth.uid(), 'admin'::app_role));

CREATE POLICY "Admins can delete blocked entities"
ON public.blocked_entities
FOR DELETE
USING (has_role(auth.uid(), 'admin'::app_role));

-- RLS Policies for security_scans (admin only)
CREATE POLICY "Admins can view security scans"
ON public.security_scans
FOR SELECT
USING (has_role(auth.uid(), 'admin'::app_role));

CREATE POLICY "Admins can insert security scans"
ON public.security_scans
FOR INSERT
WITH CHECK (has_role(auth.uid(), 'admin'::app_role));

CREATE POLICY "Admins can update security scans"
ON public.security_scans
FOR UPDATE
USING (has_role(auth.uid(), 'admin'::app_role));

-- Allow public read of blocked_entities for auth check (users need to know if they're blocked)
CREATE POLICY "Anyone can check if they are blocked"
ON public.blocked_entities
FOR SELECT
USING (true);

-- Function to track login failures (called from edge function)
CREATE OR REPLACE FUNCTION public.track_failed_login(p_user_id UUID, p_ip TEXT)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_attempts INTEGER;
  v_last_failed TIMESTAMPTZ;
BEGIN
  -- Get current attempts
  SELECT login_attempts, last_failed_login INTO v_attempts, v_last_failed
  FROM profiles WHERE user_id = p_user_id;
  
  -- Reset if last failure was more than 15 minutes ago
  IF v_last_failed IS NULL OR v_last_failed < now() - interval '15 minutes' THEN
    v_attempts := 0;
  END IF;
  
  v_attempts := COALESCE(v_attempts, 0) + 1;
  
  -- Update profile
  UPDATE profiles 
  SET login_attempts = v_attempts,
      last_failed_login = now(),
      locked_until = CASE WHEN v_attempts >= 5 THEN now() + interval '30 minutes' ELSE NULL END
  WHERE user_id = p_user_id;
  
  -- Log security event if threshold exceeded
  IF v_attempts >= 5 THEN
    INSERT INTO security_events (event_type, severity, source_ip, user_id, details)
    VALUES (
      'brute_force', 
      'high', 
      p_ip, 
      p_user_id, 
      jsonb_build_object('attempts', v_attempts, 'action', 'account_locked')
    );
  ELSIF v_attempts >= 3 THEN
    INSERT INTO security_events (event_type, severity, source_ip, user_id, details)
    VALUES (
      'brute_force', 
      'medium', 
      p_ip, 
      p_user_id, 
      jsonb_build_object('attempts', v_attempts, 'action', 'warning')
    );
  END IF;
END;
$$;

-- Function to reset login attempts on successful login
CREATE OR REPLACE FUNCTION public.reset_login_attempts(p_user_id UUID)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  UPDATE profiles 
  SET login_attempts = 0, 
      last_failed_login = NULL,
      locked_until = NULL
  WHERE user_id = p_user_id;
END;
$$;

-- Function to check if entity is blocked
CREATE OR REPLACE FUNCTION public.is_entity_blocked(p_entity_type blocked_entity_type, p_entity_value TEXT)
RETURNS BOOLEAN
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1 FROM blocked_entities
    WHERE entity_type = p_entity_type
      AND entity_value = p_entity_value
      AND (expires_at IS NULL OR expires_at > now())
  )
$$;

-- Enable realtime for security events (for live dashboard updates)
ALTER PUBLICATION supabase_realtime ADD TABLE public.security_events;
ALTER PUBLICATION supabase_realtime ADD TABLE public.blocked_entities;