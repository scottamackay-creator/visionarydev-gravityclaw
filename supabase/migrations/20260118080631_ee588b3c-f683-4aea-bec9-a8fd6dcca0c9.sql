-- Fix remaining functions missing SET search_path = public

-- 1. Fix get_session_limit (overloaded function - both versions)
CREATE OR REPLACE FUNCTION public.get_session_limit()
RETURNS integer AS $$
  SELECT 3
$$ LANGUAGE sql STABLE
SET search_path = public;

CREATE OR REPLACE FUNCTION public.get_session_limit(_user_id uuid)
RETURNS TABLE(max_sessions integer, warn_on_exceed boolean) AS $$
  SELECT COALESCE(sl.max_sessions, 2), COALESCE(sl.warn_on_exceed, true)
  FROM public.session_limits sl
  JOIN public.user_roles ur ON ur.role = sl.role
  WHERE ur.user_id = _user_id
  ORDER BY sl.max_sessions DESC
  LIMIT 1;
$$ LANGUAGE sql STABLE
SET search_path = public;

-- 2. Fix update_jadeevaluation_updated_at if it exists
CREATE OR REPLACE FUNCTION public.update_jadeevaluation_updated_at()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql
SET search_path = public;

-- 3. Fix update_templates_updated_at if it exists
CREATE OR REPLACE FUNCTION public.update_templates_updated_at()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql
SET search_path = public;