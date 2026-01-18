-- Review Board Sessions - master record for each review
CREATE TABLE IF NOT EXISTS public.review_board_sessions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  project_id TEXT NOT NULL,
  project_url TEXT,
  project_title TEXT,
  trigger_type TEXT NOT NULL CHECK (trigger_type IN ('pre_publish', 'manual_request', 'scheduled', 'post_publish')),
  status TEXT DEFAULT 'pending' CHECK (status IN ('pending', 'in_progress', 'completed', 'failed', 'bypassed')),
  
  -- Aggregated results
  overall_score NUMERIC(5,2),
  overall_grade TEXT,
  publish_approved BOOLEAN DEFAULT false,
  blocking_issues INTEGER DEFAULT 0,
  warning_issues INTEGER DEFAULT 0,
  
  -- User bypass option
  user_bypassed BOOLEAN DEFAULT false,
  bypass_reason TEXT,
  bypassed_at TIMESTAMPTZ,
  bypassed_by TEXT,
  
  -- Management synthesis
  commander_summary TEXT,
  eggburt_final_verdict TEXT,
  improvement_priorities JSONB DEFAULT '[]',
  
  -- Metadata
  initiated_by TEXT,
  started_at TIMESTAMPTZ,
  completed_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ DEFAULT now(),
  updated_at TIMESTAMPTZ DEFAULT now()
);

-- Individual Agent Reviews
CREATE TABLE IF NOT EXISTS public.review_board_agent_reports (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  session_id UUID REFERENCES review_board_sessions(id) ON DELETE CASCADE,
  agent_id TEXT NOT NULL,
  agent_name TEXT NOT NULL,
  
  -- Scores
  score NUMERIC(5,2),
  grade TEXT,
  weight NUMERIC(3,2) DEFAULT 1.0,
  weighted_score NUMERIC(5,2),
  confidence_score NUMERIC(3,2) DEFAULT 1.0,
  
  -- Findings
  status TEXT DEFAULT 'pending' CHECK (status IN ('pending', 'reviewing', 'completed', 'skipped', 'error')),
  passed BOOLEAN,
  blocking_issues JSONB DEFAULT '[]',
  warnings JSONB DEFAULT '[]',
  suggestions JSONB DEFAULT '[]',
  quick_wins JSONB DEFAULT '[]',
  
  -- Agent commentary
  agent_commentary TEXT,
  review_duration_ms INTEGER,
  error_message TEXT,
  
  created_at TIMESTAMPTZ DEFAULT now(),
  completed_at TIMESTAMPTZ
);

-- Actionable improvement items
CREATE TABLE IF NOT EXISTS public.review_improvement_items (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  session_id UUID REFERENCES review_board_sessions(id) ON DELETE CASCADE,
  report_id UUID REFERENCES review_board_agent_reports(id) ON DELETE CASCADE,
  agent_id TEXT NOT NULL,
  
  severity TEXT CHECK (severity IN ('critical', 'high', 'medium', 'low', 'info')),
  category TEXT,
  title TEXT NOT NULL,
  description TEXT,
  suggested_fix TEXT,
  code_snippet TEXT,
  file_path TEXT,
  line_number INTEGER,
  
  auto_fixable BOOLEAN DEFAULT false,
  auto_fix_action JSONB,
  
  status TEXT DEFAULT 'pending' CHECK (status IN ('pending', 'in_progress', 'fixed', 'wont_fix', 'deferred')),
  fixed_by TEXT,
  fixed_at TIMESTAMPTZ,
  
  created_at TIMESTAMPTZ DEFAULT now()
);

-- Indexes for performance
CREATE INDEX IF NOT EXISTS idx_review_sessions_project ON review_board_sessions(project_id);
CREATE INDEX IF NOT EXISTS idx_review_sessions_status ON review_board_sessions(status);
CREATE INDEX IF NOT EXISTS idx_review_sessions_trigger ON review_board_sessions(trigger_type, status);
CREATE INDEX IF NOT EXISTS idx_review_reports_session ON review_board_agent_reports(session_id);
CREATE INDEX IF NOT EXISTS idx_review_reports_agent ON review_board_agent_reports(agent_id);
CREATE INDEX IF NOT EXISTS idx_review_items_session ON review_improvement_items(session_id);
CREATE INDEX IF NOT EXISTS idx_review_items_severity ON review_improvement_items(severity, status);

-- Enable RLS
ALTER TABLE public.review_board_sessions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.review_board_agent_reports ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.review_improvement_items ENABLE ROW LEVEL SECURITY;

-- RLS Policies for review_board_sessions
CREATE POLICY "Users can view their own review sessions"
  ON public.review_board_sessions FOR SELECT
  USING (initiated_by = auth.uid()::text OR initiated_by = 'system');

CREATE POLICY "Users can create review sessions"
  ON public.review_board_sessions FOR INSERT
  WITH CHECK (true);

CREATE POLICY "Users can update their own review sessions"
  ON public.review_board_sessions FOR UPDATE
  USING (initiated_by = auth.uid()::text OR initiated_by = 'system');

-- RLS Policies for review_board_agent_reports
CREATE POLICY "Users can view agent reports for their sessions"
  ON public.review_board_agent_reports FOR SELECT
  USING (EXISTS (
    SELECT 1 FROM review_board_sessions s 
    WHERE s.id = session_id 
    AND (s.initiated_by = auth.uid()::text OR s.initiated_by = 'system')
  ));

CREATE POLICY "System can insert agent reports"
  ON public.review_board_agent_reports FOR INSERT
  WITH CHECK (true);

CREATE POLICY "System can update agent reports"
  ON public.review_board_agent_reports FOR UPDATE
  USING (true);

-- RLS Policies for review_improvement_items
CREATE POLICY "Users can view improvement items for their sessions"
  ON public.review_improvement_items FOR SELECT
  USING (EXISTS (
    SELECT 1 FROM review_board_sessions s 
    WHERE s.id = session_id 
    AND (s.initiated_by = auth.uid()::text OR s.initiated_by = 'system')
  ));

CREATE POLICY "System can manage improvement items"
  ON public.review_improvement_items FOR ALL
  USING (true);

-- Enable realtime for review progress
ALTER PUBLICATION supabase_realtime ADD TABLE public.review_board_sessions;
ALTER PUBLICATION supabase_realtime ADD TABLE public.review_board_agent_reports;

-- Function to calculate weighted score
CREATE OR REPLACE FUNCTION calculate_review_session_score(p_session_id UUID)
RETURNS JSONB AS $$
DECLARE
  v_total_weighted NUMERIC := 0;
  v_total_weight NUMERIC := 0;
  v_blocking INTEGER := 0;
  v_warnings INTEGER := 0;
  v_score NUMERIC;
  v_grade TEXT;
  v_approved BOOLEAN;
BEGIN
  SELECT 
    COALESCE(SUM(CASE WHEN score IS NOT NULL THEN score * weight ELSE 0 END), 0),
    COALESCE(SUM(CASE WHEN score IS NOT NULL THEN weight ELSE 0 END), 0),
    COALESCE(SUM(jsonb_array_length(blocking_issues)), 0),
    COALESCE(SUM(jsonb_array_length(warnings)), 0)
  INTO v_total_weighted, v_total_weight, v_blocking, v_warnings
  FROM review_board_agent_reports
  WHERE session_id = p_session_id AND status = 'completed';
  
  IF v_total_weight > 0 THEN
    v_score := v_total_weighted / v_total_weight;
  ELSE
    v_score := 0;
  END IF;
  
  v_grade := CASE
    WHEN v_score >= 95 THEN 'A+'
    WHEN v_score >= 90 THEN 'A'
    WHEN v_score >= 85 THEN 'B+'
    WHEN v_score >= 80 THEN 'B'
    WHEN v_score >= 75 THEN 'C+'
    WHEN v_score >= 70 THEN 'C'
    WHEN v_score >= 60 THEN 'D'
    ELSE 'F'
  END;
  
  v_approved := v_score >= 70 AND v_blocking = 0;
  
  -- Update the session
  UPDATE review_board_sessions SET
    overall_score = v_score,
    overall_grade = v_grade,
    publish_approved = v_approved,
    blocking_issues = v_blocking,
    warning_issues = v_warnings,
    updated_at = now()
  WHERE id = p_session_id;
  
  RETURN jsonb_build_object(
    'score', v_score,
    'grade', v_grade,
    'approved', v_approved,
    'blocking_issues', v_blocking,
    'warning_issues', v_warnings
  );
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;