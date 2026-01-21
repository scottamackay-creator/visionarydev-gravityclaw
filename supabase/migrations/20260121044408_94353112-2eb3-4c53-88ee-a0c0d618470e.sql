-- Fix remaining permissive RLS policies (batch 2 - verified tables only)

DROP POLICY IF EXISTS "Service role can manage cloud usage" ON cloud_usage;
CREATE POLICY "Service role can manage cloud usage"
  ON cloud_usage FOR ALL
  USING (auth.role() = 'service_role')
  WITH CHECK (auth.role() = 'service_role');

DROP POLICY IF EXISTS "Service role can manage ethics scores" ON grok_ethics_scores;
CREATE POLICY "Service role can manage ethics scores"
  ON grok_ethics_scores FOR ALL
  USING (auth.role() = 'service_role')
  WITH CHECK (auth.role() = 'service_role');

DROP POLICY IF EXISTS "System can manage improvement items" ON review_improvement_items;
CREATE POLICY "Service role can manage improvement items"
  ON review_improvement_items FOR ALL
  USING (auth.role() = 'service_role')
  WITH CHECK (auth.role() = 'service_role');

DROP POLICY IF EXISTS "Admins can manage all cohorts" ON tester_cohorts;
CREATE POLICY "Admins can manage all cohorts"
  ON tester_cohorts FOR ALL
  USING (has_role(auth.uid(), 'admin'::app_role))
  WITH CHECK (has_role(auth.uid(), 'admin'::app_role));