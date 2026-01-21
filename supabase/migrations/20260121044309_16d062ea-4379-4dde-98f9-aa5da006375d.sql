-- Fix remaining permissive RLS policies (batch 1)

DROP POLICY IF EXISTS "Service role can manage collaboration logs" ON agent_collaboration_log;
CREATE POLICY "Service role can manage collaboration logs"
  ON agent_collaboration_log FOR ALL
  USING (auth.role() = 'service_role')
  WITH CHECK (auth.role() = 'service_role');

DROP POLICY IF EXISTS "Service role can manage ora_creative_patterns" ON aura_creative_patterns;
CREATE POLICY "Service role can manage aura_creative_patterns"
  ON aura_creative_patterns FOR ALL
  USING (auth.role() = 'service_role')
  WITH CHECK (auth.role() = 'service_role');

DROP POLICY IF EXISTS "Service role can manage ora_creative_trends" ON aura_creative_trends;
CREATE POLICY "Service role can manage aura_creative_trends"
  ON aura_creative_trends FOR ALL
  USING (auth.role() = 'service_role')
  WITH CHECK (auth.role() = 'service_role');

DROP POLICY IF EXISTS "Service role can manage ora_evolution_log" ON aura_evolution_log;
CREATE POLICY "Service role can manage aura_evolution_log"
  ON aura_evolution_log FOR ALL
  USING (auth.role() = 'service_role')
  WITH CHECK (auth.role() = 'service_role');

DROP POLICY IF EXISTS "Service role can manage ora_learning_signals" ON aura_learning_signals;
CREATE POLICY "Service role can manage aura_learning_signals"
  ON aura_learning_signals FOR ALL
  USING (auth.role() = 'service_role')
  WITH CHECK (auth.role() = 'service_role');

DROP POLICY IF EXISTS "Service role can manage ora_memory" ON aura_memory;
CREATE POLICY "Service role can manage aura_memory"
  ON aura_memory FOR ALL
  USING (auth.role() = 'service_role')
  WITH CHECK (auth.role() = 'service_role');