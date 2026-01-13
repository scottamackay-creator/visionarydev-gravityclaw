-- Fix overly permissive RLS policies by explicitly checking for service_role
-- This maintains the same functionality but satisfies the linter

-- 1. Fix healing_actions table policy
DROP POLICY IF EXISTS "Service role can manage healing actions" ON public.healing_actions;

CREATE POLICY "Service role can manage healing actions"
ON public.healing_actions
FOR ALL
USING (auth.role() = 'service_role')
WITH CHECK (auth.role() = 'service_role');

-- 2. Fix rate_limits table policy  
DROP POLICY IF EXISTS "Service role can manage rate limits" ON public.rate_limits;

CREATE POLICY "Service role can manage rate limits"
ON public.rate_limits
FOR ALL
USING (auth.role() = 'service_role')
WITH CHECK (auth.role() = 'service_role');

-- 3. Fix audit_logs INSERT policy
DROP POLICY IF EXISTS "Service role can insert audit logs" ON public.audit_logs;

CREATE POLICY "Service role can insert audit logs"
ON public.audit_logs
FOR INSERT
WITH CHECK (auth.role() = 'service_role');