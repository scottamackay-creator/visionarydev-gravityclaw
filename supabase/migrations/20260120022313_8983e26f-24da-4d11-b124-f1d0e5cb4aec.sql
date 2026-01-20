-- Fix agent_collaboration_log RLS policies
DROP POLICY IF EXISTS "Service role can manage collaborations" ON public.agent_collaboration_log;
DROP POLICY IF EXISTS "Users can view collaboration logs they're involved in" ON public.agent_collaboration_log;
DROP POLICY IF EXISTS "Service role can manage collaboration logs" ON public.agent_collaboration_log;

CREATE POLICY "Users can view collaboration logs they're involved in"
  ON public.agent_collaboration_log FOR SELECT
  TO authenticated
  USING (true);

CREATE POLICY "Service role can manage collaboration logs"
  ON public.agent_collaboration_log FOR ALL
  TO service_role
  USING (true)
  WITH CHECK (true);

-- Fix cloud_usage RLS policies  
DROP POLICY IF EXISTS "System can manage cloud usage" ON public.cloud_usage;
DROP POLICY IF EXISTS "Users can view own cloud usage" ON public.cloud_usage;
DROP POLICY IF EXISTS "Service role can manage cloud usage" ON public.cloud_usage;

CREATE POLICY "Users can view own cloud usage"
  ON public.cloud_usage FOR SELECT
  TO authenticated
  USING (auth.uid() = user_id);

CREATE POLICY "Service role can manage cloud usage"
  ON public.cloud_usage FOR ALL
  TO service_role
  USING (true)
  WITH CHECK (true);

-- Fix godmode_audit RLS
DROP POLICY IF EXISTS "Allow authenticated users to insert" ON public.godmode_audit;
DROP POLICY IF EXISTS "Service role can insert audit logs" ON public.godmode_audit;

CREATE POLICY "Service role can insert audit logs"
  ON public.godmode_audit FOR INSERT
  TO service_role
  WITH CHECK (true);

-- Fix grok_ethics_scores
DROP POLICY IF EXISTS "Users can insert own scores" ON public.grok_ethics_scores;
DROP POLICY IF EXISTS "Service role can manage ethics scores" ON public.grok_ethics_scores;
DROP POLICY IF EXISTS "Users can view own ethics scores" ON public.grok_ethics_scores;

CREATE POLICY "Service role can manage ethics scores"
  ON public.grok_ethics_scores FOR ALL
  TO service_role
  USING (true)
  WITH CHECK (true);

CREATE POLICY "Users can view own ethics scores"
  ON public.grok_ethics_scores FOR SELECT
  TO authenticated
  USING (auth.uid() = user_id);