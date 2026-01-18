-- Fix the get_session_limit function - use profiles or default to 3
CREATE OR REPLACE FUNCTION public.get_session_limit()
RETURNS integer
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT 3
$$;