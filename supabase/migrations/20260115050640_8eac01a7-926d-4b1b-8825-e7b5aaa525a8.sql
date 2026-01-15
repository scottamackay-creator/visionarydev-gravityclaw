-- ============================================
-- SYNTHETICS: AI Testing Agents System
-- Phase 1: Complete Database Schema
-- ============================================

-- Create enum for agent personas
CREATE TYPE synthetic_agent_persona AS ENUM (
  'visitor', 'basic', 'power', 'admin', 'chaos', 'mobile'
);

-- Create enum for access levels
CREATE TYPE synthetic_access_level AS ENUM (
  'none', 'authenticated', 'elevated', 'admin'
);

-- Create enum for test run status
CREATE TYPE synthetic_run_status AS ENUM (
  'pending', 'running', 'completed', 'failed', 'cancelled'
);

-- Create enum for session status  
CREATE TYPE synthetic_session_status AS ENUM (
  'active', 'completed', 'crashed', 'timeout'
);

-- Create enum for finding types
CREATE TYPE synthetic_finding_type AS ENUM (
  'bug', 'performance', 'accessibility', 'ux', 'security', 'seo'
);

-- Create enum for finding severity
CREATE TYPE synthetic_finding_severity AS ENUM (
  'critical', 'high', 'medium', 'low', 'info'
);

-- Create enum for finding status
CREATE TYPE synthetic_finding_status AS ENUM (
  'open', 'confirmed', 'fixed', 'wontfix', 'duplicate'
);

-- ============================================
-- Table: synthetic_agents (Agent Personas)
-- ============================================
CREATE TABLE public.synthetic_agents (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  persona synthetic_agent_persona NOT NULL,
  avatar_url TEXT,
  description TEXT NOT NULL,
  behavior_config JSONB NOT NULL DEFAULT '{}'::jsonb,
  access_level synthetic_access_level NOT NULL DEFAULT 'none',
  capabilities TEXT[] NOT NULL DEFAULT '{}',
  is_active BOOLEAN NOT NULL DEFAULT true,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Insert default agent personas
INSERT INTO public.synthetic_agents (id, name, persona, avatar_url, description, behavior_config, access_level, capabilities) VALUES
('visitor_bot', 'Sarah Visitor', 'visitor', '👀', 'Anonymous visitor with short attention span. Browses without login, leaves quickly if confused.', 
 '{"patience_level": 0.3, "scroll_speed": "fast", "click_delay_ms": 500, "abandonment_threshold": 0.7}'::jsonb,
 'none', ARRAY['navigate', 'click', 'scroll', 'screenshot', 'measurePerformance', 'checkConsole']),
 
('basic_user_bot', 'Mike Newbie', 'basic', '🙂', 'New registered user who follows the happy path. Gives up easily and needs hand-holding.',
 '{"patience_level": 0.5, "scroll_speed": "medium", "click_delay_ms": 1000, "error_tolerance": 0.3}'::jsonb,
 'authenticated', ARRAY['navigate', 'click', 'type', 'scroll', 'screenshot', 'register', 'login', 'logout', 'measurePerformance']),

('power_user_bot', 'Alex Pro', 'power', '💪', 'Experienced user who uses keyboard shortcuts, expects speed, and tries advanced features.',
 '{"patience_level": 0.8, "scroll_speed": "fast", "click_delay_ms": 200, "uses_shortcuts": true, "explores_edges": true}'::jsonb,
 'authenticated', ARRAY['navigate', 'click', 'type', 'scroll', 'screenshot', 'login', 'logout', 'measurePerformance', 'checkAccessibility']),

('admin_bot', 'Dana Admin', 'admin', '👑', 'Site administrator testing admin panels, bulk operations, and user management.',
 '{"patience_level": 0.9, "scroll_speed": "medium", "click_delay_ms": 300, "test_bulk_ops": true, "verify_permissions": true}'::jsonb,
 'admin', ARRAY['navigate', 'click', 'type', 'scroll', 'screenshot', 'login', 'logout', 'measurePerformance', 'checkAccessibility', 'checkConsole']),

('chaos_gremlin', 'Chaos Gremlin', 'chaos', '👹', 'Adversarial tester with rapid clicks, back button spam, invalid inputs, and tab switching.',
 '{"patience_level": 0.1, "scroll_speed": "chaotic", "click_delay_ms": 50, "rapid_fire": true, "input_fuzzing": true, "back_spam": true}'::jsonb,
 'authenticated', ARRAY['navigate', 'click', 'type', 'scroll', 'screenshot', 'rapidFire', 'inputFuzz', 'checkConsole']),

('mobile_bot', 'Sam Mobile', 'mobile', '📱', 'Mobile-first user with touch gestures, small viewport, and poor network simulation.',
 '{"patience_level": 0.4, "scroll_speed": "touch", "viewport": {"width": 375, "height": 812}, "network_throttle": "3g"}'::jsonb,
 'authenticated', ARRAY['navigate', 'click', 'type', 'scroll', 'screenshot', 'networkThrottle', 'measurePerformance']);

-- Enable RLS
ALTER TABLE public.synthetic_agents ENABLE ROW LEVEL SECURITY;

-- Agents are readable by all authenticated users
CREATE POLICY "Agents readable by authenticated users"
  ON public.synthetic_agents FOR SELECT
  TO authenticated
  USING (true);

-- ============================================
-- Table: synthetic_test_runs (Test Executions)
-- ============================================
CREATE TABLE public.synthetic_test_runs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  project_id UUID NOT NULL REFERENCES public.projects(id) ON DELETE CASCADE,
  initiated_by UUID NOT NULL,
  agents TEXT[] NOT NULL,
  test_plan JSONB NOT NULL DEFAULT '{}'::jsonb,
  focus_areas TEXT[] DEFAULT '{}',
  status synthetic_run_status NOT NULL DEFAULT 'pending',
  started_at TIMESTAMP WITH TIME ZONE,
  completed_at TIMESTAMP WITH TIME ZONE,
  summary JSONB DEFAULT '{}'::jsonb,
  error_message TEXT,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Enable RLS
ALTER TABLE public.synthetic_test_runs ENABLE ROW LEVEL SECURITY;

-- Users can view runs for their projects
CREATE POLICY "Users can view own project test runs"
  ON public.synthetic_test_runs FOR SELECT
  TO authenticated
  USING (
    project_id IN (
      SELECT id FROM public.projects WHERE user_id = auth.uid()
    )
  );

-- Users can create runs for their projects  
CREATE POLICY "Users can create test runs for own projects"
  ON public.synthetic_test_runs FOR INSERT
  TO authenticated
  WITH CHECK (
    project_id IN (
      SELECT id FROM public.projects WHERE user_id = auth.uid()
    ) AND initiated_by = auth.uid()
  );

-- Users can update their own runs
CREATE POLICY "Users can update own test runs"
  ON public.synthetic_test_runs FOR UPDATE
  TO authenticated
  USING (initiated_by = auth.uid());

-- ============================================
-- Table: synthetic_sessions (Agent Sessions)
-- ============================================
CREATE TABLE public.synthetic_sessions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  run_id UUID NOT NULL REFERENCES public.synthetic_test_runs(id) ON DELETE CASCADE,
  agent_id TEXT NOT NULL REFERENCES public.synthetic_agents(id),
  project_id UUID NOT NULL REFERENCES public.projects(id) ON DELETE CASCADE,
  status synthetic_session_status NOT NULL DEFAULT 'active',
  auth_token_encrypted TEXT,
  test_account_id UUID,
  started_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  ended_at TIMESTAMP WITH TIME ZONE,
  pages_visited INTEGER NOT NULL DEFAULT 0,
  actions_performed INTEGER NOT NULL DEFAULT 0,
  errors_encountered INTEGER NOT NULL DEFAULT 0,
  findings_count INTEGER NOT NULL DEFAULT 0,
  metadata JSONB DEFAULT '{}'::jsonb,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Enable RLS
ALTER TABLE public.synthetic_sessions ENABLE ROW LEVEL SECURITY;

-- Users can view sessions for their project runs
CREATE POLICY "Users can view own project sessions"
  ON public.synthetic_sessions FOR SELECT
  TO authenticated
  USING (
    project_id IN (
      SELECT id FROM public.projects WHERE user_id = auth.uid()
    )
  );

-- ============================================
-- Table: synthetic_actions (Action Log)
-- ============================================
CREATE TABLE public.synthetic_actions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  session_id UUID NOT NULL REFERENCES public.synthetic_sessions(id) ON DELETE CASCADE,
  action_type TEXT NOT NULL,
  target TEXT,
  target_selector TEXT,
  value TEXT,
  result TEXT NOT NULL DEFAULT 'pending',
  response_time_ms INTEGER,
  screenshot_url TEXT,
  console_logs JSONB,
  network_requests JSONB,
  error_message TEXT,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Create index for faster session lookups
CREATE INDEX idx_synthetic_actions_session ON public.synthetic_actions(session_id);
CREATE INDEX idx_synthetic_actions_created ON public.synthetic_actions(created_at DESC);

-- Enable RLS
ALTER TABLE public.synthetic_actions ENABLE ROW LEVEL SECURITY;

-- Users can view actions for their sessions
CREATE POLICY "Users can view own session actions"
  ON public.synthetic_actions FOR SELECT
  TO authenticated
  USING (
    session_id IN (
      SELECT s.id FROM public.synthetic_sessions s
      JOIN public.projects p ON s.project_id = p.id
      WHERE p.user_id = auth.uid()
    )
  );

-- ============================================
-- Table: synthetic_findings (Issues Found)
-- ============================================
CREATE TABLE public.synthetic_findings (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  session_id UUID REFERENCES public.synthetic_sessions(id) ON DELETE SET NULL,
  run_id UUID NOT NULL REFERENCES public.synthetic_test_runs(id) ON DELETE CASCADE,
  project_id UUID NOT NULL REFERENCES public.projects(id) ON DELETE CASCADE,
  agent_id TEXT NOT NULL REFERENCES public.synthetic_agents(id),
  type synthetic_finding_type NOT NULL,
  severity synthetic_finding_severity NOT NULL,
  title TEXT NOT NULL,
  description TEXT NOT NULL,
  element_selector TEXT,
  page_url TEXT,
  screenshot_url TEXT,
  reproduction_steps JSONB,
  ai_suggestion TEXT,
  ai_analysis JSONB,
  status synthetic_finding_status NOT NULL DEFAULT 'open',
  reviewed_by UUID,
  reviewed_at TIMESTAMP WITH TIME ZONE,
  fixed_at TIMESTAMP WITH TIME ZONE,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Create indexes
CREATE INDEX idx_synthetic_findings_project ON public.synthetic_findings(project_id);
CREATE INDEX idx_synthetic_findings_run ON public.synthetic_findings(run_id);
CREATE INDEX idx_synthetic_findings_severity ON public.synthetic_findings(severity);
CREATE INDEX idx_synthetic_findings_status ON public.synthetic_findings(status);

-- Enable RLS
ALTER TABLE public.synthetic_findings ENABLE ROW LEVEL SECURITY;

-- Users can view findings for their projects
CREATE POLICY "Users can view own project findings"
  ON public.synthetic_findings FOR SELECT
  TO authenticated
  USING (
    project_id IN (
      SELECT id FROM public.projects WHERE user_id = auth.uid()
    )
  );

-- Users can update findings status
CREATE POLICY "Users can update own project findings"
  ON public.synthetic_findings FOR UPDATE
  TO authenticated
  USING (
    project_id IN (
      SELECT id FROM public.projects WHERE user_id = auth.uid()
    )
  );

-- ============================================
-- Table: synthetic_agent_accounts (Test Accounts)
-- ============================================
CREATE TABLE public.synthetic_agent_accounts (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  project_id UUID NOT NULL REFERENCES public.projects(id) ON DELETE CASCADE,
  agent_id TEXT NOT NULL REFERENCES public.synthetic_agents(id),
  email TEXT NOT NULL,
  password_hash TEXT NOT NULL,
  profile_data JSONB NOT NULL DEFAULT '{}'::jsonb,
  access_level synthetic_access_level NOT NULL,
  is_active BOOLEAN NOT NULL DEFAULT true,
  last_used_at TIMESTAMP WITH TIME ZONE,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  UNIQUE(project_id, agent_id)
);

-- Enable RLS
ALTER TABLE public.synthetic_agent_accounts ENABLE ROW LEVEL SECURITY;

-- Users can manage test accounts for their projects
CREATE POLICY "Users can view own project test accounts"
  ON public.synthetic_agent_accounts FOR SELECT
  TO authenticated
  USING (
    project_id IN (
      SELECT id FROM public.projects WHERE user_id = auth.uid()
    )
  );

CREATE POLICY "Users can insert test accounts for own projects"
  ON public.synthetic_agent_accounts FOR INSERT
  TO authenticated
  WITH CHECK (
    project_id IN (
      SELECT id FROM public.projects WHERE user_id = auth.uid()
    )
  );

-- ============================================
-- Table: synthetic_certifications (Pre-Launch Badges)
-- ============================================
CREATE TABLE public.synthetic_certifications (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  project_id UUID NOT NULL REFERENCES public.projects(id) ON DELETE CASCADE,
  run_id UUID NOT NULL REFERENCES public.synthetic_test_runs(id),
  certification_type TEXT NOT NULL DEFAULT 'launch_ready',
  score INTEGER NOT NULL,
  passed BOOLEAN NOT NULL,
  criteria_results JSONB NOT NULL DEFAULT '{}'::jsonb,
  valid_until TIMESTAMP WITH TIME ZONE,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  UNIQUE(project_id, certification_type)
);

-- Enable RLS
ALTER TABLE public.synthetic_certifications ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view own certifications"
  ON public.synthetic_certifications FOR SELECT
  TO authenticated
  USING (
    project_id IN (
      SELECT id FROM public.projects WHERE user_id = auth.uid()
    )
  );

-- ============================================
-- Function: can_run_synthetics
-- ============================================
CREATE OR REPLACE FUNCTION public.can_run_synthetics(p_user_id UUID, p_project_id UUID)
RETURNS BOOLEAN
LANGUAGE sql
STABLE
SECURITY DEFINER
AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.projects 
    WHERE id = p_project_id 
    AND user_id = p_user_id
  );
$$;

-- ============================================
-- Function: get_synthetic_run_stats
-- ============================================
CREATE OR REPLACE FUNCTION public.get_synthetic_run_stats(p_project_id UUID)
RETURNS TABLE (
  total_runs BIGINT,
  completed_runs BIGINT,
  total_findings BIGINT,
  critical_findings BIGINT,
  avg_score NUMERIC
)
LANGUAGE sql
STABLE
SECURITY DEFINER
AS $$
  SELECT 
    COUNT(DISTINCT r.id) as total_runs,
    COUNT(DISTINCT r.id) FILTER (WHERE r.status = 'completed') as completed_runs,
    COUNT(DISTINCT f.id) as total_findings,
    COUNT(DISTINCT f.id) FILTER (WHERE f.severity = 'critical') as critical_findings,
    COALESCE(AVG((r.summary->>'score')::numeric), 0) as avg_score
  FROM public.synthetic_test_runs r
  LEFT JOIN public.synthetic_findings f ON f.run_id = r.id
  WHERE r.project_id = p_project_id;
$$;

-- ============================================
-- Triggers for updated_at
-- ============================================
CREATE TRIGGER update_synthetic_agents_updated_at
  BEFORE UPDATE ON public.synthetic_agents
  FOR EACH ROW
  EXECUTE FUNCTION public.update_updated_at_column();

CREATE TRIGGER update_synthetic_test_runs_updated_at
  BEFORE UPDATE ON public.synthetic_test_runs
  FOR EACH ROW
  EXECUTE FUNCTION public.update_updated_at_column();

CREATE TRIGGER update_synthetic_findings_updated_at
  BEFORE UPDATE ON public.synthetic_findings
  FOR EACH ROW
  EXECUTE FUNCTION public.update_updated_at_column();

CREATE TRIGGER update_synthetic_agent_accounts_updated_at
  BEFORE UPDATE ON public.synthetic_agent_accounts
  FOR EACH ROW
  EXECUTE FUNCTION public.update_updated_at_column();

-- Enable realtime for live monitoring
ALTER PUBLICATION supabase_realtime ADD TABLE public.synthetic_sessions;
ALTER PUBLICATION supabase_realtime ADD TABLE public.synthetic_actions;
ALTER PUBLICATION supabase_realtime ADD TABLE public.synthetic_findings;