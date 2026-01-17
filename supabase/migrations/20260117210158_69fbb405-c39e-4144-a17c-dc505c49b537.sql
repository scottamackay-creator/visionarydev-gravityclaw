-- ============================================
-- AGENT LEX EVOLUTION SYSTEM
-- Phase 2b: Memory, Learning, and Evolution
-- ============================================

-- Lex Memory: Stores learned compliance knowledge and patterns
CREATE TABLE public.lex_memory (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  key TEXT UNIQUE NOT NULL,
  value JSONB NOT NULL,
  category TEXT NOT NULL DEFAULT 'compliance_knowledge',
  importance INTEGER DEFAULT 5 CHECK (importance >= 1 AND importance <= 10),
  is_active BOOLEAN DEFAULT true,
  version INTEGER DEFAULT 1,
  source TEXT DEFAULT 'system',
  accessed_count INTEGER DEFAULT 0,
  last_accessed_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ DEFAULT now(),
  updated_at TIMESTAMPTZ DEFAULT now()
);

-- Lex Learning Signals: Tracks user feedback on recommendations
CREATE TABLE public.lex_learning_signals (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  source_user_id UUID REFERENCES public.profiles(user_id),
  source_project_id UUID,
  signal_type TEXT NOT NULL, -- 'implemented', 'dismissed', 'useful', 'not_useful', 'feedback'
  regulation_code TEXT,
  finding_type TEXT,
  outcome_positive BOOLEAN DEFAULT true,
  learning_weight DECIMAL(4,3) DEFAULT 1.0,
  context JSONB,
  created_at TIMESTAMPTZ DEFAULT now()
);

-- Lex Compliance Patterns: Recurring compliance patterns with success tracking
CREATE TABLE public.lex_compliance_patterns (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  pattern_fingerprint TEXT UNIQUE NOT NULL,
  pattern_name TEXT,
  pattern_type TEXT NOT NULL, -- 'finding', 'recommendation', 'remediation'
  regulation_codes TEXT[],
  pattern_parameters JSONB,
  total_uses INTEGER DEFAULT 1,
  acceptance_count INTEGER DEFAULT 0,
  rejection_count INTEGER DEFAULT 0,
  modification_count INTEGER DEFAULT 0,
  success_rate DECIMAL(5,4) DEFAULT 0.5,
  is_promoted BOOLEAN DEFAULT false,
  is_deprecated BOOLEAN DEFAULT false,
  first_seen_at TIMESTAMPTZ DEFAULT now(),
  last_used_at TIMESTAMPTZ DEFAULT now(),
  updated_at TIMESTAMPTZ DEFAULT now()
);

-- Lex Evolution Log: Tracks evolution cycles and growth
CREATE TABLE public.lex_evolution_log (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  evolution_type TEXT NOT NULL, -- 'daily', 'triggered', 'manual', 'trend_integration'
  trigger TEXT NOT NULL DEFAULT 'scheduled',
  version_tag TEXT,
  before_state JSONB,
  after_state JSONB,
  patterns_promoted INTEGER DEFAULT 0,
  patterns_deprecated INTEGER DEFAULT 0,
  knowledge_integrated INTEGER DEFAULT 0,
  success_metrics JSONB,
  growth_notes TEXT,
  created_at TIMESTAMPTZ DEFAULT now()
);

-- Scheduled Audits: For Phase 3b scheduled compliance audits
CREATE TABLE public.scheduled_audits (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID REFERENCES public.profiles(user_id) NOT NULL,
  project_id UUID,
  frequency TEXT NOT NULL CHECK (frequency IN ('daily', 'weekly', 'biweekly', 'monthly')),
  regions TEXT[] NOT NULL,
  next_run TIMESTAMPTZ NOT NULL,
  last_run TIMESTAMPTZ,
  last_run_score INTEGER,
  is_active BOOLEAN DEFAULT true,
  alert_threshold INTEGER DEFAULT 70,
  email_on_complete BOOLEAN DEFAULT true,
  created_at TIMESTAMPTZ DEFAULT now(),
  updated_at TIMESTAMPTZ DEFAULT now()
);

-- Add columns to legal_regulations for change tracking (Phase 3c)
ALTER TABLE public.legal_regulations 
ADD COLUMN IF NOT EXISTS last_updated TIMESTAMPTZ DEFAULT now(),
ADD COLUMN IF NOT EXISTS change_log JSONB DEFAULT '[]'::jsonb,
ADD COLUMN IF NOT EXISTS version INTEGER DEFAULT 1;

-- Enable RLS on all new tables
ALTER TABLE public.lex_memory ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.lex_learning_signals ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.lex_compliance_patterns ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.lex_evolution_log ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.scheduled_audits ENABLE ROW LEVEL SECURITY;

-- RLS Policies for lex_memory (read-only for all, write for service role)
CREATE POLICY "Anyone can read lex memory" ON public.lex_memory
  FOR SELECT USING (true);

CREATE POLICY "Service role can manage lex memory" ON public.lex_memory
  FOR ALL USING (auth.jwt() ->> 'role' = 'service_role');

-- RLS Policies for lex_learning_signals
CREATE POLICY "Users can view their own signals" ON public.lex_learning_signals
  FOR SELECT USING (auth.uid() = source_user_id);

CREATE POLICY "Users can create signals" ON public.lex_learning_signals
  FOR INSERT WITH CHECK (auth.uid() = source_user_id);

CREATE POLICY "Service role can manage all signals" ON public.lex_learning_signals
  FOR ALL USING (auth.jwt() ->> 'role' = 'service_role');

-- RLS Policies for lex_compliance_patterns (read-only for all)
CREATE POLICY "Anyone can read compliance patterns" ON public.lex_compliance_patterns
  FOR SELECT USING (true);

CREATE POLICY "Service role can manage patterns" ON public.lex_compliance_patterns
  FOR ALL USING (auth.jwt() ->> 'role' = 'service_role');

-- RLS Policies for lex_evolution_log (read-only for all)
CREATE POLICY "Anyone can read evolution log" ON public.lex_evolution_log
  FOR SELECT USING (true);

CREATE POLICY "Service role can manage evolution log" ON public.lex_evolution_log
  FOR ALL USING (auth.jwt() ->> 'role' = 'service_role');

-- RLS Policies for scheduled_audits
CREATE POLICY "Users can view their own schedules" ON public.scheduled_audits
  FOR SELECT USING (auth.uid() = user_id);

CREATE POLICY "Users can create their own schedules" ON public.scheduled_audits
  FOR INSERT WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update their own schedules" ON public.scheduled_audits
  FOR UPDATE USING (auth.uid() = user_id);

CREATE POLICY "Users can delete their own schedules" ON public.scheduled_audits
  FOR DELETE USING (auth.uid() = user_id);

CREATE POLICY "Service role can manage all schedules" ON public.scheduled_audits
  FOR ALL USING (auth.jwt() ->> 'role' = 'service_role');

-- Create indexes for performance
CREATE INDEX idx_lex_memory_category ON public.lex_memory(category);
CREATE INDEX idx_lex_memory_key ON public.lex_memory(key);
CREATE INDEX idx_lex_learning_signals_user ON public.lex_learning_signals(source_user_id);
CREATE INDEX idx_lex_learning_signals_created ON public.lex_learning_signals(created_at DESC);
CREATE INDEX idx_lex_patterns_type ON public.lex_compliance_patterns(pattern_type);
CREATE INDEX idx_lex_patterns_success ON public.lex_compliance_patterns(success_rate DESC);
CREATE INDEX idx_lex_evolution_created ON public.lex_evolution_log(created_at DESC);
CREATE INDEX idx_scheduled_audits_next_run ON public.scheduled_audits(next_run) WHERE is_active = true;
CREATE INDEX idx_scheduled_audits_user ON public.scheduled_audits(user_id);

-- Create trigger for updated_at on new tables
CREATE TRIGGER update_lex_memory_updated_at
  BEFORE UPDATE ON public.lex_memory
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

CREATE TRIGGER update_lex_patterns_updated_at
  BEFORE UPDATE ON public.lex_compliance_patterns
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

CREATE TRIGGER update_scheduled_audits_updated_at
  BEFORE UPDATE ON public.scheduled_audits
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

-- Insert initial Lex memory entries with baseline knowledge
INSERT INTO public.lex_memory (key, value, category, importance) VALUES
('gdpr_basics', '{"name": "GDPR Fundamentals", "key_requirements": ["lawful_basis", "consent", "data_subject_rights", "privacy_by_design"], "common_violations": ["missing_consent", "inadequate_privacy_policy", "no_cookie_banner"]}', 'regulation_knowledge', 9),
('ccpa_basics', '{"name": "CCPA Fundamentals", "key_requirements": ["right_to_know", "right_to_delete", "right_to_opt_out", "non_discrimination"], "common_violations": ["missing_do_not_sell", "inadequate_disclosure"]}', 'regulation_knowledge', 8),
('wcag_basics', '{"name": "WCAG 2.1 Fundamentals", "key_requirements": ["perceivable", "operable", "understandable", "robust"], "common_violations": ["missing_alt_text", "poor_contrast", "keyboard_inaccessible"]}', 'accessibility_knowledge', 8),
('cookie_consent_patterns', '{"name": "Cookie Consent Best Practices", "recommended_approach": "granular_consent", "required_elements": ["clear_explanation", "accept_reject_options", "preference_management"], "common_mistakes": ["pre_checked_boxes", "dark_patterns", "no_reject_option"]}', 'compliance_patterns', 7),
('privacy_policy_structure', '{"name": "Privacy Policy Structure", "required_sections": ["data_collected", "purpose", "legal_basis", "retention", "rights", "contact"], "best_practices": ["plain_language", "layered_approach", "regular_updates"]}', 'document_templates', 8);

-- Enable realtime for learning signals (for live dashboard updates)
ALTER PUBLICATION supabase_realtime ADD TABLE public.lex_learning_signals;
ALTER PUBLICATION supabase_realtime ADD TABLE public.lex_evolution_log;