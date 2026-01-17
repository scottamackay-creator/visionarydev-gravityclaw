-- =====================================================
-- JADE: Visual Quality Evaluator Agent
-- =====================================================

-- Table: visual_quality_evaluations
-- Stores detailed visual quality assessments of projects
CREATE TABLE public.visual_quality_evaluations (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  project_id TEXT,
  project_url TEXT NOT NULL,
  evaluator_agent_id TEXT NOT NULL,
  screenshot_urls TEXT[] DEFAULT '{}',
  overall_score INTEGER CHECK (overall_score >= 0 AND overall_score <= 100),
  grade TEXT CHECK (grade IN ('A+', 'A', 'B+', 'B', 'C', 'D', 'F')),
  layout_score JSONB DEFAULT '{}',
  color_score JSONB DEFAULT '{}',
  typography_score JSONB DEFAULT '{}',
  polish_score JSONB DEFAULT '{}',
  media_score JSONB DEFAULT '{}',
  ux_score JSONB DEFAULT '{}',
  strengths TEXT[] DEFAULT '{}',
  improvements TEXT[] DEFAULT '{}',
  quick_wins TEXT[] DEFAULT '{}',
  comparison_sites TEXT[] DEFAULT '{}',
  trend_alignment FLOAT DEFAULT 0 CHECK (trend_alignment >= 0 AND trend_alignment <= 1),
  awwwards_ready BOOLEAN DEFAULT FALSE,
  user_feedback JSONB DEFAULT NULL,
  feedback_agreement BOOLEAN DEFAULT NULL,
  viewport_tested TEXT DEFAULT 'desktop',
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- Table: design_trend_library
-- Tracks current design trends discovered from top design sites
CREATE TABLE public.design_trend_library (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  source_url TEXT,
  source_name TEXT NOT NULL,
  trend_category TEXT NOT NULL,
  trend_name TEXT NOT NULL,
  trend_description TEXT,
  example_screenshot TEXT,
  extracted_patterns JSONB DEFAULT '{}',
  css_patterns JSONB DEFAULT '{}',
  popularity_score FLOAT DEFAULT 0.5 CHECK (popularity_score >= 0 AND popularity_score <= 1),
  discovered_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  last_verified_at TIMESTAMPTZ,
  is_active BOOLEAN DEFAULT TRUE,
  discovery_count INTEGER DEFAULT 1,
  adoption_rate FLOAT DEFAULT 0,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- Table: jade_design_patterns
-- Good and bad design patterns learned by Jade
CREATE TABLE public.jade_design_patterns (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  pattern_type TEXT NOT NULL CHECK (pattern_type IN ('good_design', 'bad_design', 'neutral')),
  pattern_category TEXT NOT NULL,
  pattern_name TEXT NOT NULL,
  pattern_description TEXT,
  pattern_indicators JSONB DEFAULT '{}',
  visual_examples TEXT[] DEFAULT '{}',
  confidence FLOAT DEFAULT 0.5 CHECK (confidence >= 0 AND confidence <= 1),
  examples_seen INTEGER DEFAULT 1,
  success_rate FLOAT DEFAULT 0.5,
  last_seen_at TIMESTAMPTZ DEFAULT now(),
  is_promoted BOOLEAN DEFAULT FALSE,
  is_deprecated BOOLEAN DEFAULT FALSE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- Table: jade_evolution
-- Jade's evolution tracking (separate from synthetic agents)
CREATE TABLE public.jade_evolution (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  agent_id TEXT NOT NULL DEFAULT 'jade_critic_001',
  evolution_stage TEXT DEFAULT 'critic_novice' CHECK (evolution_stage IN ('critic_novice', 'critic_advanced', 'critic_expert', 'design_director')),
  generation INTEGER DEFAULT 1,
  evaluations_completed INTEGER DEFAULT 0,
  trends_discovered INTEGER DEFAULT 0,
  patterns_learned INTEGER DEFAULT 0,
  user_agreement_rate FLOAT DEFAULT 0.5,
  accuracy_score FLOAT DEFAULT 0.5,
  specializations TEXT[] DEFAULT '{}',
  evolution_goals JSONB DEFAULT '{}',
  knowledge_score FLOAT DEFAULT 0,
  last_evaluation_at TIMESTAMPTZ,
  last_trend_research_at TIMESTAMPTZ,
  evolved_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE(agent_id)
);

-- Table: jade_learning_signals
-- Learning signals for Jade's evolution
CREATE TABLE public.jade_learning_signals (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  signal_type TEXT NOT NULL,
  evaluation_id UUID REFERENCES public.visual_quality_evaluations(id),
  pattern_id UUID REFERENCES public.jade_design_patterns(id),
  outcome_positive BOOLEAN,
  confidence_delta FLOAT DEFAULT 0,
  context JSONB DEFAULT '{}',
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- Enable RLS on all tables
ALTER TABLE public.visual_quality_evaluations ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.design_trend_library ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.jade_design_patterns ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.jade_evolution ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.jade_learning_signals ENABLE ROW LEVEL SECURITY;

-- RLS Policies - Allow authenticated users to read, service role for write
CREATE POLICY "Authenticated users can view evaluations"
  ON public.visual_quality_evaluations FOR SELECT
  USING (auth.role() = 'authenticated');

CREATE POLICY "Service role can manage evaluations"
  ON public.visual_quality_evaluations FOR ALL
  USING (auth.role() = 'service_role');

CREATE POLICY "Everyone can view trends"
  ON public.design_trend_library FOR SELECT
  USING (true);

CREATE POLICY "Service role can manage trends"
  ON public.design_trend_library FOR ALL
  USING (auth.role() = 'service_role');

CREATE POLICY "Authenticated users can view patterns"
  ON public.jade_design_patterns FOR SELECT
  USING (auth.role() = 'authenticated');

CREATE POLICY "Service role can manage patterns"
  ON public.jade_design_patterns FOR ALL
  USING (auth.role() = 'service_role');

CREATE POLICY "Authenticated users can view jade evolution"
  ON public.jade_evolution FOR SELECT
  USING (auth.role() = 'authenticated');

CREATE POLICY "Service role can manage jade evolution"
  ON public.jade_evolution FOR ALL
  USING (auth.role() = 'service_role');

CREATE POLICY "Service role can manage learning signals"
  ON public.jade_learning_signals FOR ALL
  USING (auth.role() = 'service_role');

-- Initialize Jade agent
INSERT INTO public.jade_evolution (
  agent_id,
  evolution_stage,
  generation,
  evolution_goals
) VALUES (
  'jade_critic_001',
  'critic_novice',
  1,
  '{
    "evaluations_target": 50,
    "accuracy_target": 0.70,
    "trends_target": 10,
    "patterns_target": 20,
    "goals": ["complete_50_evaluations", "discover_10_trends", "achieve_70_agreement"]
  }'::jsonb
);

-- Indexes for performance
CREATE INDEX idx_evaluations_project ON public.visual_quality_evaluations(project_id);
CREATE INDEX idx_evaluations_agent ON public.visual_quality_evaluations(evaluator_agent_id);
CREATE INDEX idx_evaluations_grade ON public.visual_quality_evaluations(grade);
CREATE INDEX idx_evaluations_created ON public.visual_quality_evaluations(created_at DESC);
CREATE INDEX idx_trends_category ON public.design_trend_library(trend_category);
CREATE INDEX idx_trends_active ON public.design_trend_library(is_active);
CREATE INDEX idx_patterns_type ON public.jade_design_patterns(pattern_type);
CREATE INDEX idx_patterns_category ON public.jade_design_patterns(pattern_category);
CREATE INDEX idx_patterns_promoted ON public.jade_design_patterns(is_promoted);

-- Triggers for updated_at
CREATE TRIGGER update_visual_quality_evaluations_updated_at
  BEFORE UPDATE ON public.visual_quality_evaluations
  FOR EACH ROW
  EXECUTE FUNCTION public.update_updated_at_column();

CREATE TRIGGER update_design_trend_library_updated_at
  BEFORE UPDATE ON public.design_trend_library
  FOR EACH ROW
  EXECUTE FUNCTION public.update_updated_at_column();

CREATE TRIGGER update_jade_design_patterns_updated_at
  BEFORE UPDATE ON public.jade_design_patterns
  FOR EACH ROW
  EXECUTE FUNCTION public.update_updated_at_column();

CREATE TRIGGER update_jade_evolution_updated_at
  BEFORE UPDATE ON public.jade_evolution
  FOR EACH ROW
  EXECUTE FUNCTION public.update_updated_at_column();

-- Function to check if Jade should evolve
CREATE OR REPLACE FUNCTION public.check_jade_evolution()
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  jade_record RECORD;
  should_evolve BOOLEAN := FALSE;
  next_stage TEXT;
  result JSONB;
BEGIN
  SELECT * INTO jade_record FROM jade_evolution WHERE agent_id = 'jade_critic_001';
  
  IF jade_record IS NULL THEN
    RETURN jsonb_build_object('error', 'Jade not found');
  END IF;
  
  -- Check evolution criteria based on current stage
  CASE jade_record.evolution_stage
    WHEN 'critic_novice' THEN
      IF jade_record.evaluations_completed >= 50 AND jade_record.user_agreement_rate >= 0.70 THEN
        should_evolve := TRUE;
        next_stage := 'critic_advanced';
      END IF;
    WHEN 'critic_advanced' THEN
      IF jade_record.evaluations_completed >= 150 AND jade_record.user_agreement_rate >= 0.80 AND jade_record.trends_discovered >= 15 THEN
        should_evolve := TRUE;
        next_stage := 'critic_expert';
      END IF;
    WHEN 'critic_expert' THEN
      IF jade_record.evaluations_completed >= 300 AND jade_record.user_agreement_rate >= 0.90 AND jade_record.patterns_learned >= 50 THEN
        should_evolve := TRUE;
        next_stage := 'design_director';
      END IF;
    ELSE
      should_evolve := FALSE;
  END CASE;
  
  result := jsonb_build_object(
    'current_stage', jade_record.evolution_stage,
    'should_evolve', should_evolve,
    'next_stage', next_stage,
    'evaluations', jade_record.evaluations_completed,
    'agreement_rate', jade_record.user_agreement_rate,
    'trends', jade_record.trends_discovered,
    'patterns', jade_record.patterns_learned
  );
  
  -- If should evolve, do it
  IF should_evolve THEN
    UPDATE jade_evolution 
    SET 
      evolution_stage = next_stage,
      evolved_at = now(),
      generation = generation + 1,
      evolution_goals = CASE next_stage
        WHEN 'critic_advanced' THEN '{"evaluations_target": 150, "accuracy_target": 0.80, "trends_target": 15, "patterns_target": 30}'::jsonb
        WHEN 'critic_expert' THEN '{"evaluations_target": 300, "accuracy_target": 0.90, "trends_target": 30, "patterns_target": 50}'::jsonb
        WHEN 'design_director' THEN '{"maintain_excellence": true, "mentor_mode": true}'::jsonb
        ELSE evolution_goals
      END
    WHERE agent_id = 'jade_critic_001';
    
    result := result || jsonb_build_object('evolved', true, 'new_stage', next_stage);
  END IF;
  
  RETURN result;
END;
$$;