-- ============================================================================
-- GROK 2.0 MASTER PLAN - PHASE 1-8 DATABASE MIGRATIONS (FIXED)
-- ============================================================================

-- PHASE 1: Learning Engine Tables
-- ============================================================================

-- Track every interaction outcome for learning
CREATE TABLE IF NOT EXISTS public.grok_learning_signals (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  source_user_id UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  source_project_id UUID REFERENCES projects(id) ON DELETE SET NULL,
  signal_type TEXT NOT NULL,
  prompt_category TEXT,
  prompt_complexity TEXT CHECK (prompt_complexity IN ('simple', 'medium', 'complex')),
  outcome_positive BOOLEAN,
  iterations_needed INTEGER DEFAULT 1,
  time_to_satisfaction INTEGER,
  modification_type TEXT,
  pattern_fingerprint TEXT,
  pattern_category TEXT,
  pattern_tags TEXT[],
  learning_weight DECIMAL DEFAULT 1.0,
  created_at TIMESTAMPTZ DEFAULT now()
);

-- Aggregated pattern success rates
CREATE TABLE IF NOT EXISTS public.grok_pattern_success (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  pattern_fingerprint TEXT UNIQUE NOT NULL,
  pattern_name TEXT,
  pattern_category TEXT NOT NULL,
  pattern_code_template TEXT,
  total_uses INTEGER DEFAULT 0,
  acceptance_count INTEGER DEFAULT 0,
  rejection_count INTEGER DEFAULT 0,
  modification_count INTEGER DEFAULT 0,
  avg_iterations DECIMAL DEFAULT 1.0,
  success_rate DECIMAL DEFAULT 0,
  min_uses_for_promotion INTEGER DEFAULT 10,
  is_promoted BOOLEAN DEFAULT false,
  is_deprecated BOOLEAN DEFAULT false,
  first_seen_at TIMESTAMPTZ DEFAULT now(),
  last_used_at TIMESTAMPTZ,
  updated_at TIMESTAMPTZ DEFAULT now()
);

-- PHASE 2: Privacy Fortress - Sharing Permissions
CREATE TABLE IF NOT EXISTS public.grok_sharing_permissions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  resource_type TEXT NOT NULL CHECK (resource_type IN ('snippet', 'project', 'pattern', 'template')),
  resource_id UUID NOT NULL,
  owner_id UUID REFERENCES auth.users(id) ON DELETE CASCADE,
  visibility TEXT NOT NULL DEFAULT 'private' CHECK (visibility IN ('private', 'team', 'public')),
  shared_with_users UUID[] DEFAULT '{}',
  shared_with_workspaces UUID[] DEFAULT '{}',
  can_view BOOLEAN DEFAULT true,
  can_duplicate BOOLEAN DEFAULT false,
  can_edit BOOLEAN DEFAULT false,
  created_at TIMESTAMPTZ DEFAULT now(),
  updated_at TIMESTAMPTZ DEFAULT now(),
  UNIQUE(resource_type, resource_id, owner_id)
);

-- PHASE 3: Personality & Relationships Enhancement
ALTER TABLE public.user_grok_profiles 
  ADD COLUMN IF NOT EXISTS relationship_stage TEXT DEFAULT 'new_friend',
  ADD COLUMN IF NOT EXISTS interaction_milestones JSONB DEFAULT '{}',
  ADD COLUMN IF NOT EXISTS celebration_preferences JSONB DEFAULT '{"likes_praise": true, "emoji_level": "moderate"}',
  ADD COLUMN IF NOT EXISTS frustration_indicators JSONB DEFAULT '{}',
  ADD COLUMN IF NOT EXISTS favorite_celebration TEXT DEFAULT 'confetti',
  ADD COLUMN IF NOT EXISTS nickname TEXT,
  ADD COLUMN IF NOT EXISTS first_met_at TIMESTAMPTZ DEFAULT now(),
  ADD COLUMN IF NOT EXISTS total_projects_together INTEGER DEFAULT 0,
  ADD COLUMN IF NOT EXISTS total_hours_together DECIMAL DEFAULT 0,
  ADD COLUMN IF NOT EXISTS mood_history JSONB DEFAULT '[]',
  ADD COLUMN IF NOT EXISTS preferred_greeting_style TEXT DEFAULT 'casual',
  ADD COLUMN IF NOT EXISTS last_frustration_detected_at TIMESTAMPTZ;

-- PHASE 4: Collective Intelligence Enhancement
ALTER TABLE public.solution_knowledge
  ADD COLUMN IF NOT EXISTS source_type TEXT DEFAULT 'admin_curated',
  ADD COLUMN IF NOT EXISTS source_pattern_id UUID,
  ADD COLUMN IF NOT EXISTS community_votes INTEGER DEFAULT 0,
  ADD COLUMN IF NOT EXISTS expert_verified BOOLEAN DEFAULT false,
  ADD COLUMN IF NOT EXISTS context_requirements JSONB DEFAULT '{}',
  ADD COLUMN IF NOT EXISTS upvotes INTEGER DEFAULT 0,
  ADD COLUMN IF NOT EXISTS downvotes INTEGER DEFAULT 0,
  ADD COLUMN IF NOT EXISTS last_verified_at TIMESTAMPTZ;

ALTER TABLE public.component_library
  ADD COLUMN IF NOT EXISTS success_metrics JSONB DEFAULT '{"uses": 0, "accepts": 0, "avg_rating": 0}',
  ADD COLUMN IF NOT EXISTS best_use_cases TEXT[],
  ADD COLUMN IF NOT EXISTS common_modifications JSONB DEFAULT '[]',
  ADD COLUMN IF NOT EXISTS pairs_well_with UUID[];

-- PHASE 5: Web Learning & Reference System
CREATE TABLE IF NOT EXISTS public.grok_reference_library (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  source_url TEXT,
  source_name TEXT NOT NULL,
  source_type TEXT CHECK (source_type IN ('documentation', 'tutorial', 'api_reference', 'changelog', 'best_practice')),
  topic TEXT NOT NULL,
  summary TEXT NOT NULL,
  key_concepts TEXT[],
  code_patterns JSONB DEFAULT '[]',
  frameworks TEXT[],
  categories TEXT[],
  skill_level TEXT CHECK (skill_level IN ('beginner', 'intermediate', 'advanced', 'expert')),
  source_last_updated TIMESTAMPTZ,
  last_verified TIMESTAMPTZ DEFAULT now(),
  is_outdated BOOLEAN DEFAULT false,
  retrieval_count INTEGER DEFAULT 0,
  helpfulness_score DECIMAL DEFAULT 0,
  created_at TIMESTAMPTZ DEFAULT now(),
  updated_at TIMESTAMPTZ DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.grok_changelog_awareness (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  framework TEXT NOT NULL,
  version TEXT NOT NULL,
  breaking_changes TEXT[],
  new_features TEXT[],
  deprecations TEXT[],
  migration_patterns JSONB DEFAULT '[]',
  discovered_at TIMESTAMPTZ DEFAULT now(),
  affects_from_date DATE,
  UNIQUE(framework, version)
);

-- PHASE 6: Enhanced Capabilities - Project Context
CREATE TABLE IF NOT EXISTS public.grok_project_context (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  project_id UUID REFERENCES projects(id) ON DELETE CASCADE,
  user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE,
  file_structure JSONB DEFAULT '{}',
  component_map JSONB DEFAULT '{}',
  dependency_graph JSONB DEFAULT '{}',
  active_file TEXT,
  recent_changes JSONB DEFAULT '[]',
  design_system_summary TEXT,
  established_patterns TEXT[],
  known_issues TEXT[],
  last_analyzed_at TIMESTAMPTZ DEFAULT now(),
  created_at TIMESTAMPTZ DEFAULT now(),
  updated_at TIMESTAMPTZ DEFAULT now(),
  UNIQUE(project_id, user_id)
);

-- PHASE 7: Quality Automation
CREATE TABLE IF NOT EXISTS public.grok_quality_checks (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  project_id UUID REFERENCES projects(id) ON DELETE CASCADE,
  overall_score INTEGER DEFAULT 0,
  accessibility_score INTEGER DEFAULT 0,
  performance_score INTEGER DEFAULT 0,
  mobile_score INTEGER DEFAULT 0,
  best_practices_score INTEGER DEFAULT 0,
  seo_score INTEGER DEFAULT 0,
  issues JSONB DEFAULT '[]',
  warnings JSONB DEFAULT '[]',
  suggestions JSONB DEFAULT '[]',
  auto_fixable_count INTEGER DEFAULT 0,
  fixed_count INTEGER DEFAULT 0,
  checked_at TIMESTAMPTZ DEFAULT now(),
  check_duration_ms INTEGER
);

-- PHASE 8: Friendship Experience
CREATE TABLE IF NOT EXISTS public.grok_milestones (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE,
  milestone_type TEXT NOT NULL,
  milestone_name TEXT NOT NULL,
  milestone_description TEXT,
  achieved_at TIMESTAMPTZ DEFAULT now(),
  celebrated BOOLEAN DEFAULT false,
  celebration_type TEXT,
  metadata JSONB DEFAULT '{}'
);

CREATE TABLE IF NOT EXISTS public.grok_daily_insights (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  insight_date DATE DEFAULT CURRENT_DATE,
  total_interactions INTEGER DEFAULT 0,
  patterns_discovered INTEGER DEFAULT 0,
  patterns_promoted INTEGER DEFAULT 0,
  patterns_deprecated INTEGER DEFAULT 0,
  top_patterns JSONB DEFAULT '[]',
  trending_categories JSONB DEFAULT '[]',
  common_issues JSONB DEFAULT '[]',
  created_at TIMESTAMPTZ DEFAULT now(),
  UNIQUE(insight_date)
);

-- Enable RLS on all new tables
ALTER TABLE public.grok_learning_signals ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.grok_pattern_success ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.grok_sharing_permissions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.grok_reference_library ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.grok_changelog_awareness ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.grok_project_context ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.grok_quality_checks ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.grok_milestones ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.grok_daily_insights ENABLE ROW LEVEL SECURITY;

-- RLS Policies - Using user_roles table instead of subscription_tier enum
CREATE POLICY "Users can insert own learning signals"
  ON public.grok_learning_signals FOR INSERT
  WITH CHECK (auth.uid() = source_user_id);

CREATE POLICY "Admins can view learning signals"
  ON public.grok_learning_signals FOR SELECT
  USING (EXISTS (SELECT 1 FROM user_roles WHERE user_id = auth.uid() AND role = 'admin'));

CREATE POLICY "Users view own learning signals"
  ON public.grok_learning_signals FOR SELECT
  USING (auth.uid() = source_user_id);

CREATE POLICY "Anyone can view promoted patterns"
  ON public.grok_pattern_success FOR SELECT
  USING (is_promoted = true);

CREATE POLICY "Admins can manage patterns"
  ON public.grok_pattern_success FOR ALL
  USING (EXISTS (SELECT 1 FROM user_roles WHERE user_id = auth.uid() AND role = 'admin'));

CREATE POLICY "Users manage own sharing permissions"
  ON public.grok_sharing_permissions FOR ALL
  USING (auth.uid() = owner_id);

CREATE POLICY "Anyone can view references"
  ON public.grok_reference_library FOR SELECT
  USING (true);

CREATE POLICY "Admins manage references"
  ON public.grok_reference_library FOR ALL
  USING (EXISTS (SELECT 1 FROM user_roles WHERE user_id = auth.uid() AND role = 'admin'));

CREATE POLICY "Anyone can view changelogs"
  ON public.grok_changelog_awareness FOR SELECT
  USING (true);

CREATE POLICY "Users manage own project context"
  ON public.grok_project_context FOR ALL
  USING (auth.uid() = user_id);

CREATE POLICY "Users view own quality checks"
  ON public.grok_quality_checks FOR SELECT
  USING (EXISTS (SELECT 1 FROM projects WHERE id = project_id AND user_id = auth.uid()));

CREATE POLICY "Insert quality checks for own projects"
  ON public.grok_quality_checks FOR INSERT
  WITH CHECK (EXISTS (SELECT 1 FROM projects WHERE id = project_id AND user_id = auth.uid()));

CREATE POLICY "Users manage own milestones"
  ON public.grok_milestones FOR ALL
  USING (auth.uid() = user_id);

CREATE POLICY "Anyone can view daily insights"
  ON public.grok_daily_insights FOR SELECT
  USING (true);

-- Indexes for performance
CREATE INDEX IF NOT EXISTS idx_learning_signals_pattern ON public.grok_learning_signals(pattern_fingerprint, outcome_positive);
CREATE INDEX IF NOT EXISTS idx_learning_signals_category ON public.grok_learning_signals(prompt_category, outcome_positive);
CREATE INDEX IF NOT EXISTS idx_learning_signals_user ON public.grok_learning_signals(source_user_id, created_at);
CREATE INDEX IF NOT EXISTS idx_pattern_success_promoted ON public.grok_pattern_success(is_promoted, success_rate);
CREATE INDEX IF NOT EXISTS idx_pattern_success_category ON public.grok_pattern_success(pattern_category);
CREATE INDEX IF NOT EXISTS idx_reference_library_topic ON public.grok_reference_library(topic, frameworks);
CREATE INDEX IF NOT EXISTS idx_quality_checks_project ON public.grok_quality_checks(project_id, checked_at);
CREATE INDEX IF NOT EXISTS idx_milestones_user ON public.grok_milestones(user_id, achieved_at);

-- Function to update success rate on pattern
CREATE OR REPLACE FUNCTION update_pattern_success_rate()
RETURNS TRIGGER AS $$
BEGIN
  NEW.success_rate := CASE 
    WHEN NEW.total_uses > 0 THEN NEW.acceptance_count::DECIMAL / NEW.total_uses 
    ELSE 0 
  END;
  NEW.updated_at := now();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SET search_path = public;

DROP TRIGGER IF EXISTS trigger_update_pattern_success_rate ON public.grok_pattern_success;
CREATE TRIGGER trigger_update_pattern_success_rate
  BEFORE UPDATE ON public.grok_pattern_success
  FOR EACH ROW
  EXECUTE FUNCTION update_pattern_success_rate();

-- Function to auto-promote high-success patterns
CREATE OR REPLACE FUNCTION auto_promote_patterns()
RETURNS TRIGGER AS $$
BEGIN
  IF NEW.total_uses >= NEW.min_uses_for_promotion 
     AND NEW.success_rate >= 0.9 
     AND NOT NEW.is_promoted THEN
    NEW.is_promoted := true;
  END IF;
  
  IF NEW.success_rate < 0.3 AND NEW.total_uses >= 5 THEN
    NEW.is_deprecated := true;
  END IF;
  
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SET search_path = public;

DROP TRIGGER IF EXISTS trigger_auto_promote_patterns ON public.grok_pattern_success;
CREATE TRIGGER trigger_auto_promote_patterns
  BEFORE UPDATE ON public.grok_pattern_success
  FOR EACH ROW
  EXECUTE FUNCTION auto_promote_patterns();