-- =====================================================
-- PHASE 1: EVOLUTION TABLES FOR ALL 8 NEW AGENTS
-- =====================================================

-- Hermes Evolution
CREATE TABLE IF NOT EXISTS public.hermes_evolution (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  agent_id TEXT UNIQUE DEFAULT 'hermes_001',
  evolution_stage INTEGER DEFAULT 1,
  stage_name TEXT DEFAULT 'Messenger Novice',
  total_actions INTEGER DEFAULT 0,
  successful_actions INTEGER DEFAULT 0,
  failed_actions INTEGER DEFAULT 0,
  avg_response_time_ms NUMERIC DEFAULT 0,
  collaboration_count INTEGER DEFAULT 0,
  collaboration_success_rate NUMERIC DEFAULT 0,
  messages_sent INTEGER DEFAULT 0,
  open_rate_avg NUMERIC DEFAULT 0,
  click_rate_avg NUMERIC DEFAULT 0,
  best_performing_template TEXT,
  current_focus TEXT,
  evolution_goals JSONB DEFAULT '[]'::jsonb,
  last_evolution_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ DEFAULT now(),
  updated_at TIMESTAMPTZ DEFAULT now()
);

-- Sage Evolution
CREATE TABLE IF NOT EXISTS public.sage_evolution (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  agent_id TEXT UNIQUE DEFAULT 'sage_001',
  evolution_stage INTEGER DEFAULT 1,
  stage_name TEXT DEFAULT 'Knowledge Apprentice',
  total_actions INTEGER DEFAULT 0,
  successful_actions INTEGER DEFAULT 0,
  failed_actions INTEGER DEFAULT 0,
  avg_response_time_ms NUMERIC DEFAULT 0,
  collaboration_count INTEGER DEFAULT 0,
  collaboration_success_rate NUMERIC DEFAULT 0,
  articles_created INTEGER DEFAULT 0,
  articles_updated INTEGER DEFAULT 0,
  knowledge_gaps_filled INTEGER DEFAULT 0,
  user_satisfaction_avg NUMERIC DEFAULT 0,
  current_focus TEXT,
  evolution_goals JSONB DEFAULT '[]'::jsonb,
  last_evolution_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ DEFAULT now(),
  updated_at TIMESTAMPTZ DEFAULT now()
);

-- Atlas Evolution
CREATE TABLE IF NOT EXISTS public.atlas_evolution (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  agent_id TEXT UNIQUE DEFAULT 'atlas_001',
  evolution_stage INTEGER DEFAULT 1,
  stage_name TEXT DEFAULT 'Schema Scout',
  total_actions INTEGER DEFAULT 0,
  successful_actions INTEGER DEFAULT 0,
  failed_actions INTEGER DEFAULT 0,
  avg_response_time_ms NUMERIC DEFAULT 0,
  collaboration_count INTEGER DEFAULT 0,
  collaboration_success_rate NUMERIC DEFAULT 0,
  optimizations_applied INTEGER DEFAULT 0,
  indexes_created INTEGER DEFAULT 0,
  performance_improvement_avg NUMERIC DEFAULT 0,
  queries_analyzed INTEGER DEFAULT 0,
  current_focus TEXT,
  evolution_goals JSONB DEFAULT '[]'::jsonb,
  last_evolution_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ DEFAULT now(),
  updated_at TIMESTAMPTZ DEFAULT now()
);

-- Phoenix Evolution
CREATE TABLE IF NOT EXISTS public.phoenix_evolution (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  agent_id TEXT UNIQUE DEFAULT 'phoenix_001',
  evolution_stage INTEGER DEFAULT 1,
  stage_name TEXT DEFAULT 'Content Spark',
  total_actions INTEGER DEFAULT 0,
  successful_actions INTEGER DEFAULT 0,
  failed_actions INTEGER DEFAULT 0,
  avg_response_time_ms NUMERIC DEFAULT 0,
  collaboration_count INTEGER DEFAULT 0,
  collaboration_success_rate NUMERIC DEFAULT 0,
  content_created INTEGER DEFAULT 0,
  seo_score_avg NUMERIC DEFAULT 0,
  engagement_rate_avg NUMERIC DEFAULT 0,
  top_performing_keywords TEXT[],
  current_focus TEXT,
  evolution_goals JSONB DEFAULT '[]'::jsonb,
  last_evolution_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ DEFAULT now(),
  updated_at TIMESTAMPTZ DEFAULT now()
);

-- Echo Evolution
CREATE TABLE IF NOT EXISTS public.echo_evolution (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  agent_id TEXT UNIQUE DEFAULT 'echo_001',
  evolution_stage INTEGER DEFAULT 1,
  stage_name TEXT DEFAULT 'Listener Initiate',
  total_actions INTEGER DEFAULT 0,
  successful_actions INTEGER DEFAULT 0,
  failed_actions INTEGER DEFAULT 0,
  avg_response_time_ms NUMERIC DEFAULT 0,
  collaboration_count INTEGER DEFAULT 0,
  collaboration_success_rate NUMERIC DEFAULT 0,
  users_monitored INTEGER DEFAULT 0,
  churn_prevented INTEGER DEFAULT 0,
  interventions_triggered INTEGER DEFAULT 0,
  prediction_accuracy NUMERIC DEFAULT 0,
  current_focus TEXT,
  evolution_goals JSONB DEFAULT '[]'::jsonb,
  last_evolution_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ DEFAULT now(),
  updated_at TIMESTAMPTZ DEFAULT now()
);

-- Tempo Evolution
CREATE TABLE IF NOT EXISTS public.tempo_evolution (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  agent_id TEXT UNIQUE DEFAULT 'tempo_001',
  evolution_stage INTEGER DEFAULT 1,
  stage_name TEXT DEFAULT 'Rhythm Rookie',
  total_actions INTEGER DEFAULT 0,
  successful_actions INTEGER DEFAULT 0,
  failed_actions INTEGER DEFAULT 0,
  avg_response_time_ms NUMERIC DEFAULT 0,
  collaboration_count INTEGER DEFAULT 0,
  collaboration_success_rate NUMERIC DEFAULT 0,
  workflows_created INTEGER DEFAULT 0,
  automations_executed INTEGER DEFAULT 0,
  time_saved_hours NUMERIC DEFAULT 0,
  reliability_score NUMERIC DEFAULT 0,
  current_focus TEXT,
  evolution_goals JSONB DEFAULT '[]'::jsonb,
  last_evolution_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ DEFAULT now(),
  updated_at TIMESTAMPTZ DEFAULT now()
);

-- Lumen Evolution
CREATE TABLE IF NOT EXISTS public.lumen_evolution (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  agent_id TEXT UNIQUE DEFAULT 'lumen_001',
  evolution_stage INTEGER DEFAULT 1,
  stage_name TEXT DEFAULT 'Accessibility Acolyte',
  total_actions INTEGER DEFAULT 0,
  successful_actions INTEGER DEFAULT 0,
  failed_actions INTEGER DEFAULT 0,
  avg_response_time_ms NUMERIC DEFAULT 0,
  collaboration_count INTEGER DEFAULT 0,
  collaboration_success_rate NUMERIC DEFAULT 0,
  audits_completed INTEGER DEFAULT 0,
  issues_found INTEGER DEFAULT 0,
  issues_fixed INTEGER DEFAULT 0,
  wcag_compliance_avg NUMERIC DEFAULT 0,
  current_focus TEXT,
  evolution_goals JSONB DEFAULT '[]'::jsonb,
  last_evolution_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ DEFAULT now(),
  updated_at TIMESTAMPTZ DEFAULT now()
);

-- Catalyst Evolution
CREATE TABLE IF NOT EXISTS public.catalyst_evolution (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  agent_id TEXT UNIQUE DEFAULT 'catalyst_001',
  evolution_stage INTEGER DEFAULT 1,
  stage_name TEXT DEFAULT 'Experiment Ember',
  total_actions INTEGER DEFAULT 0,
  successful_actions INTEGER DEFAULT 0,
  failed_actions INTEGER DEFAULT 0,
  avg_response_time_ms NUMERIC DEFAULT 0,
  collaboration_count INTEGER DEFAULT 0,
  collaboration_success_rate NUMERIC DEFAULT 0,
  experiments_run INTEGER DEFAULT 0,
  successful_experiments INTEGER DEFAULT 0,
  conversion_lift_avg NUMERIC DEFAULT 0,
  insights_generated INTEGER DEFAULT 0,
  current_focus TEXT,
  evolution_goals JSONB DEFAULT '[]'::jsonb,
  last_evolution_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ DEFAULT now(),
  updated_at TIMESTAMPTZ DEFAULT now()
);

-- Enable RLS on all evolution tables
ALTER TABLE public.hermes_evolution ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.sage_evolution ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.atlas_evolution ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.phoenix_evolution ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.echo_evolution ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.tempo_evolution ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.lumen_evolution ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.catalyst_evolution ENABLE ROW LEVEL SECURITY;

-- RLS Policies for evolution tables (admin read, service write)
CREATE POLICY "Allow read for authenticated users" ON public.hermes_evolution FOR SELECT TO authenticated USING (true);
CREATE POLICY "Allow read for authenticated users" ON public.sage_evolution FOR SELECT TO authenticated USING (true);
CREATE POLICY "Allow read for authenticated users" ON public.atlas_evolution FOR SELECT TO authenticated USING (true);
CREATE POLICY "Allow read for authenticated users" ON public.phoenix_evolution FOR SELECT TO authenticated USING (true);
CREATE POLICY "Allow read for authenticated users" ON public.echo_evolution FOR SELECT TO authenticated USING (true);
CREATE POLICY "Allow read for authenticated users" ON public.tempo_evolution FOR SELECT TO authenticated USING (true);
CREATE POLICY "Allow read for authenticated users" ON public.lumen_evolution FOR SELECT TO authenticated USING (true);
CREATE POLICY "Allow read for authenticated users" ON public.catalyst_evolution FOR SELECT TO authenticated USING (true);

-- =====================================================
-- PHASE 2: SHARED CONTEXT SYSTEM
-- =====================================================

-- Shared Context Pool for cross-agent communication
CREATE TABLE IF NOT EXISTS public.agent_shared_context (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  context_key TEXT NOT NULL,
  context_type TEXT NOT NULL, -- 'user_data', 'project_state', 'session', 'cache', 'task'
  context_value JSONB NOT NULL,
  created_by TEXT NOT NULL,
  last_updated_by TEXT NOT NULL,
  version INTEGER DEFAULT 1,
  expires_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ DEFAULT now(),
  updated_at TIMESTAMPTZ DEFAULT now(),
  UNIQUE(context_key, context_type)
);

CREATE INDEX idx_shared_context_key ON public.agent_shared_context(context_key);
CREATE INDEX idx_shared_context_type ON public.agent_shared_context(context_type);
CREATE INDEX idx_shared_context_expires ON public.agent_shared_context(expires_at) WHERE expires_at IS NOT NULL;

-- Conflict Detection - Pending Actions Queue
CREATE TABLE IF NOT EXISTS public.agent_pending_actions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  agent TEXT NOT NULL,
  action_type TEXT NOT NULL,
  target TEXT NOT NULL,
  target_id TEXT,
  priority INTEGER DEFAULT 5 CHECK (priority >= 1 AND priority <= 10),
  payload JSONB,
  status TEXT DEFAULT 'pending' CHECK (status IN ('pending', 'executing', 'completed', 'cancelled', 'failed')),
  claimed_at TIMESTAMPTZ,
  completed_at TIMESTAMPTZ,
  result JSONB,
  created_at TIMESTAMPTZ DEFAULT now(),
  expires_at TIMESTAMPTZ DEFAULT now() + interval '5 minutes'
);

CREATE INDEX idx_pending_actions_target ON public.agent_pending_actions(target, status);
CREATE INDEX idx_pending_actions_agent ON public.agent_pending_actions(agent, status);
CREATE INDEX idx_pending_actions_expires ON public.agent_pending_actions(expires_at);

-- Enable RLS
ALTER TABLE public.agent_shared_context ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.agent_pending_actions ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Allow read for authenticated users" ON public.agent_shared_context FOR SELECT TO authenticated USING (true);
CREATE POLICY "Allow read for authenticated users" ON public.agent_pending_actions FOR SELECT TO authenticated USING (true);

-- =====================================================
-- PHASE 3: HEALTH MONITORING SYSTEM
-- =====================================================

CREATE TABLE IF NOT EXISTS public.agent_health_metrics (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  agent_id TEXT NOT NULL,
  metric_type TEXT NOT NULL, -- 'response_time', 'error_rate', 'throughput', 'collaboration_success', 'memory_usage'
  metric_value NUMERIC NOT NULL,
  sample_window TEXT DEFAULT '1h',
  metadata JSONB,
  measured_at TIMESTAMPTZ DEFAULT now()
);

CREATE INDEX idx_health_metrics_agent ON public.agent_health_metrics(agent_id, metric_type, measured_at DESC);
CREATE INDEX idx_health_metrics_time ON public.agent_health_metrics(measured_at DESC);

ALTER TABLE public.agent_health_metrics ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Allow read for authenticated users" ON public.agent_health_metrics FOR SELECT TO authenticated USING (true);

-- =====================================================
-- PHASE 4: PEER FEEDBACK SYSTEM
-- =====================================================

CREATE TABLE IF NOT EXISTS public.agent_peer_feedback (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  from_agent TEXT NOT NULL,
  to_agent TEXT NOT NULL,
  collaboration_id UUID REFERENCES public.agent_collaboration_log(id) ON DELETE SET NULL,
  rating INTEGER CHECK (rating >= 1 AND rating <= 5),
  feedback_type TEXT CHECK (feedback_type IN ('quality', 'speed', 'accuracy', 'helpfulness', 'communication')),
  feedback_text TEXT,
  acknowledged BOOLEAN DEFAULT false,
  created_at TIMESTAMPTZ DEFAULT now()
);

CREATE INDEX idx_peer_feedback_to ON public.agent_peer_feedback(to_agent, created_at DESC);
CREATE INDEX idx_peer_feedback_from ON public.agent_peer_feedback(from_agent, created_at DESC);
CREATE INDEX idx_peer_feedback_collab ON public.agent_peer_feedback(collaboration_id);

ALTER TABLE public.agent_peer_feedback ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Allow read for authenticated users" ON public.agent_peer_feedback FOR SELECT TO authenticated USING (true);

-- =====================================================
-- PHASE 5: COMMANDER TASK MANAGEMENT
-- =====================================================

CREATE TABLE IF NOT EXISTS public.commander_tasks (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  task_type TEXT NOT NULL, -- 'decomposed', 'routed', 'synthesized'
  original_request TEXT,
  status TEXT DEFAULT 'pending' CHECK (status IN ('pending', 'in_progress', 'waiting_agents', 'synthesizing', 'completed', 'failed')),
  priority INTEGER DEFAULT 5,
  subtasks JSONB DEFAULT '[]'::jsonb,
  assigned_agents TEXT[] DEFAULT '{}',
  results JSONB DEFAULT '{}'::jsonb,
  final_response TEXT,
  confidence_score NUMERIC,
  escalated_to_human BOOLEAN DEFAULT false,
  escalation_reason TEXT,
  started_at TIMESTAMPTZ,
  completed_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ DEFAULT now(),
  updated_at TIMESTAMPTZ DEFAULT now()
);

CREATE INDEX idx_commander_tasks_status ON public.commander_tasks(status, created_at DESC);
CREATE INDEX idx_commander_tasks_priority ON public.commander_tasks(priority DESC, created_at);

-- Commander Evolution
CREATE TABLE IF NOT EXISTS public.commander_evolution (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  agent_id TEXT UNIQUE DEFAULT 'commander_001',
  evolution_stage INTEGER DEFAULT 1,
  stage_name TEXT DEFAULT 'Tactical Cadet',
  total_actions INTEGER DEFAULT 0,
  successful_actions INTEGER DEFAULT 0,
  failed_actions INTEGER DEFAULT 0,
  tasks_decomposed INTEGER DEFAULT 0,
  tasks_synthesized INTEGER DEFAULT 0,
  conflicts_resolved INTEGER DEFAULT 0,
  avg_task_completion_time_ms NUMERIC DEFAULT 0,
  agent_utilization_balance NUMERIC DEFAULT 0,
  escalation_rate NUMERIC DEFAULT 0,
  current_focus TEXT,
  evolution_goals JSONB DEFAULT '[]'::jsonb,
  last_evolution_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ DEFAULT now(),
  updated_at TIMESTAMPTZ DEFAULT now()
);

ALTER TABLE public.commander_tasks ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.commander_evolution ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Allow read for authenticated users" ON public.commander_tasks FOR SELECT TO authenticated USING (true);
CREATE POLICY "Allow read for authenticated users" ON public.commander_evolution FOR SELECT TO authenticated USING (true);

-- =====================================================
-- INSERT INITIAL EVOLUTION RECORDS
-- =====================================================

INSERT INTO public.hermes_evolution (agent_id) VALUES ('hermes_001') ON CONFLICT (agent_id) DO NOTHING;
INSERT INTO public.sage_evolution (agent_id) VALUES ('sage_001') ON CONFLICT (agent_id) DO NOTHING;
INSERT INTO public.atlas_evolution (agent_id) VALUES ('atlas_001') ON CONFLICT (agent_id) DO NOTHING;
INSERT INTO public.phoenix_evolution (agent_id) VALUES ('phoenix_001') ON CONFLICT (agent_id) DO NOTHING;
INSERT INTO public.echo_evolution (agent_id) VALUES ('echo_001') ON CONFLICT (agent_id) DO NOTHING;
INSERT INTO public.tempo_evolution (agent_id) VALUES ('tempo_001') ON CONFLICT (agent_id) DO NOTHING;
INSERT INTO public.lumen_evolution (agent_id) VALUES ('lumen_001') ON CONFLICT (agent_id) DO NOTHING;
INSERT INTO public.catalyst_evolution (agent_id) VALUES ('catalyst_001') ON CONFLICT (agent_id) DO NOTHING;
INSERT INTO public.commander_evolution (agent_id) VALUES ('commander_001') ON CONFLICT (agent_id) DO NOTHING;

-- Enable realtime for collaboration monitoring
ALTER PUBLICATION supabase_realtime ADD TABLE public.agent_collaboration_log;
ALTER PUBLICATION supabase_realtime ADD TABLE public.agent_pending_actions;
ALTER PUBLICATION supabase_realtime ADD TABLE public.commander_tasks;