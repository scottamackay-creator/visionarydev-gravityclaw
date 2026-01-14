-- Fix the permissive INSERT policy on grok_evolution_log
-- This should be service role only, not public insertable

DROP POLICY IF EXISTS "System can insert evolution log" ON public.grok_evolution_log;

-- Only service role can insert (edge functions use service role)
-- No RLS policy needed for INSERT as we'll use service role key