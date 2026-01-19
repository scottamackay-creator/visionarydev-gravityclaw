-- Only drop the overly permissive authenticated INSERT policy
-- The service_role policy already exists
DROP POLICY IF EXISTS "Authenticated can insert usage" ON public.agent_usage_log;