-- =====================================================
-- AGENT BOUNDARY FIX: Remove overlaps, add collaboration tracking
-- =====================================================

-- 1. Add hermes_request_id to echo_interventions (Echo delegates to Hermes)
ALTER TABLE IF EXISTS echo_interventions 
ADD COLUMN IF NOT EXISTS hermes_request_id UUID;

-- 2. Create agent collaboration log table
CREATE TABLE IF NOT EXISTS agent_collaboration_log (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  from_agent TEXT NOT NULL,
  to_agent TEXT NOT NULL,
  collaboration_type TEXT NOT NULL CHECK (collaboration_type IN ('delegation', 'request', 'notification', 'data_share')),
  action_requested TEXT,
  context JSONB DEFAULT '{}',
  status TEXT DEFAULT 'pending' CHECK (status IN ('pending', 'completed', 'failed')),
  result JSONB,
  created_at TIMESTAMPTZ DEFAULT now(),
  completed_at TIMESTAMPTZ
);

-- Enable RLS
ALTER TABLE agent_collaboration_log ENABLE ROW LEVEL SECURITY;

-- Allow service role access (agent functions use service role)
CREATE POLICY "Service role can manage collaborations"
  ON agent_collaboration_log FOR ALL
  USING (true)
  WITH CHECK (true);

-- Add indexes for performance
CREATE INDEX IF NOT EXISTS idx_agent_collab_from ON agent_collaboration_log(from_agent);
CREATE INDEX IF NOT EXISTS idx_agent_collab_to ON agent_collaboration_log(to_agent);
CREATE INDEX IF NOT EXISTS idx_agent_collab_created ON agent_collaboration_log(created_at DESC);

-- 3. Add learning metrics columns to evolution tables
-- Hermes: Add communication-specific metrics
ALTER TABLE IF EXISTS hermes_evolution
ADD COLUMN IF NOT EXISTS avg_open_rate DECIMAL(5,2) DEFAULT 0,
ADD COLUMN IF NOT EXISTS avg_click_rate DECIMAL(5,2) DEFAULT 0,
ADD COLUMN IF NOT EXISTS best_send_hour INTEGER,
ADD COLUMN IF NOT EXISTS templates_created INTEGER DEFAULT 0;

-- Sage: Add knowledge-specific metrics  
ALTER TABLE IF EXISTS sage_evolution
ADD COLUMN IF NOT EXISTS articles_published INTEGER DEFAULT 0,
ADD COLUMN IF NOT EXISTS avg_helpfulness_score DECIMAL(5,2) DEFAULT 0,
ADD COLUMN IF NOT EXISTS knowledge_gaps_filled INTEGER DEFAULT 0,
ADD COLUMN IF NOT EXISTS search_success_rate DECIMAL(5,2) DEFAULT 0;

-- Atlas: Add infrastructure metrics
ALTER TABLE IF EXISTS atlas_evolution
ADD COLUMN IF NOT EXISTS optimizations_applied INTEGER DEFAULT 0,
ADD COLUMN IF NOT EXISTS avg_query_improvement DECIMAL(5,2) DEFAULT 0,
ADD COLUMN IF NOT EXISTS indexes_suggested INTEGER DEFAULT 0,
ADD COLUMN IF NOT EXISTS schema_health_trend JSONB DEFAULT '[]';

-- Phoenix: Add content/SEO metrics
ALTER TABLE IF EXISTS phoenix_evolution
ADD COLUMN IF NOT EXISTS content_published INTEGER DEFAULT 0,
ADD COLUMN IF NOT EXISTS avg_seo_score DECIMAL(5,2) DEFAULT 0,
ADD COLUMN IF NOT EXISTS total_views INTEGER DEFAULT 0,
ADD COLUMN IF NOT EXISTS top_keywords TEXT[] DEFAULT '{}';

-- Echo: Add user success metrics
ALTER TABLE IF EXISTS echo_evolution
ADD COLUMN IF NOT EXISTS users_saved_from_churn INTEGER DEFAULT 0,
ADD COLUMN IF NOT EXISTS intervention_success_rate DECIMAL(5,2) DEFAULT 0,
ADD COLUMN IF NOT EXISTS avg_health_improvement DECIMAL(5,2) DEFAULT 0,
ADD COLUMN IF NOT EXISTS milestones_celebrated INTEGER DEFAULT 0;

-- Tempo: Add orchestration metrics
ALTER TABLE IF EXISTS tempo_evolution
ADD COLUMN IF NOT EXISTS workflows_created INTEGER DEFAULT 0,
ADD COLUMN IF NOT EXISTS automations_run INTEGER DEFAULT 0,
ADD COLUMN IF NOT EXISTS time_saved_hours DECIMAL(10,2) DEFAULT 0,
ADD COLUMN IF NOT EXISTS cross_agent_orchestrations INTEGER DEFAULT 0;

-- Lumen: Add accessibility metrics
ALTER TABLE IF EXISTS lumen_evolution
ADD COLUMN IF NOT EXISTS pages_audited INTEGER DEFAULT 0,
ADD COLUMN IF NOT EXISTS issues_fixed INTEGER DEFAULT 0,
ADD COLUMN IF NOT EXISTS wcag_compliance_rate DECIMAL(5,2) DEFAULT 0,
ADD COLUMN IF NOT EXISTS accessibility_score_improvement DECIMAL(5,2) DEFAULT 0;

-- Catalyst: Add growth experiment metrics
ALTER TABLE IF EXISTS catalyst_evolution
ADD COLUMN IF NOT EXISTS experiments_completed INTEGER DEFAULT 0,
ADD COLUMN IF NOT EXISTS winning_experiments INTEGER DEFAULT 0,
ADD COLUMN IF NOT EXISTS conversion_improvements DECIMAL(5,2) DEFAULT 0,
ADD COLUMN IF NOT EXISTS insights_actioned INTEGER DEFAULT 0;