-- Create evolution stage enum
CREATE TYPE public.evolution_stage AS ENUM (
  'tester_novice',
  'tester_advanced', 
  'tester_expert',
  'moderator_candidate',
  'moderator_active',
  'moderator_senior',
  'guardian_elite'
);

-- Create knowledge type enum
CREATE TYPE public.knowledge_type AS ENUM (
  'pattern',
  'edge_case',
  'false_positive',
  'technique',
  'specialization',
  'bug_signature'
);

-- Create synthetic_agent_evolution table
CREATE TABLE public.synthetic_agent_evolution (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  agent_id TEXT NOT NULL,
  parent_agent_id TEXT,
  lineage_id TEXT NOT NULL,
  generation INTEGER NOT NULL DEFAULT 1,
  evolution_stage public.evolution_stage NOT NULL DEFAULT 'tester_novice',
  knowledge_snapshot JSONB DEFAULT '{}',
  evolution_goals JSONB DEFAULT '{}',
  tests_completed INTEGER NOT NULL DEFAULT 0,
  bugs_confirmed INTEGER NOT NULL DEFAULT 0,
  false_positive_count INTEGER NOT NULL DEFAULT 0,
  false_positive_rate FLOAT DEFAULT 0,
  accuracy_score FLOAT DEFAULT 0.5,
  knowledge_score FLOAT DEFAULT 0,
  specializations TEXT[] DEFAULT '{}',
  mentor_agent_id TEXT,
  evolved_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  moderator_graduation_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- Create agent_knowledge_base table
CREATE TABLE public.agent_knowledge_base (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  agent_lineage TEXT NOT NULL,
  knowledge_type public.knowledge_type NOT NULL,
  knowledge_key TEXT NOT NULL,
  knowledge_value JSONB NOT NULL,
  confidence FLOAT NOT NULL DEFAULT 0.5,
  discovered_by TEXT NOT NULL,
  generation_discovered INTEGER NOT NULL DEFAULT 1,
  usage_count INTEGER NOT NULL DEFAULT 0,
  success_rate FLOAT DEFAULT 0,
  is_promoted BOOLEAN DEFAULT false,
  is_deprecated BOOLEAN DEFAULT false,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE(agent_lineage, knowledge_key)
);

-- Create agent_graduation_log table
CREATE TABLE public.agent_graduation_log (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  agent_id TEXT NOT NULL,
  from_stage public.evolution_stage NOT NULL,
  to_stage public.evolution_stage NOT NULL,
  knowledge_transferred JSONB DEFAULT '{}',
  successor_agent_id TEXT,
  graduation_metrics JSONB DEFAULT '{}',
  ceremony_details JSONB DEFAULT '{}',
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- Create agent_learning_signals table for real-time learning
CREATE TABLE public.agent_learning_signals (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  agent_id TEXT NOT NULL,
  signal_type TEXT NOT NULL,
  pattern_category TEXT,
  pattern_fingerprint TEXT,
  outcome_positive BOOLEAN,
  confidence_delta FLOAT DEFAULT 0,
  context JSONB DEFAULT '{}',
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- Add evolution columns to synthetic_agents if they exist
DO $$ 
BEGIN
  IF EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name = 'synthetic_agents') THEN
    ALTER TABLE public.synthetic_agents 
    ADD COLUMN IF NOT EXISTS lineage_id TEXT,
    ADD COLUMN IF NOT EXISTS generation INTEGER DEFAULT 1,
    ADD COLUMN IF NOT EXISTS evolution_stage TEXT DEFAULT 'tester_novice',
    ADD COLUMN IF NOT EXISTS knowledge_inheritance JSONB DEFAULT '{}',
    ADD COLUMN IF NOT EXISTS evolution_goals JSONB DEFAULT '{}',
    ADD COLUMN IF NOT EXISTS mentor_agent_id TEXT,
    ADD COLUMN IF NOT EXISTS knowledge_score FLOAT DEFAULT 0,
    ADD COLUMN IF NOT EXISTS tests_completed INTEGER DEFAULT 0,
    ADD COLUMN IF NOT EXISTS bugs_confirmed INTEGER DEFAULT 0,
    ADD COLUMN IF NOT EXISTS accuracy_score FLOAT DEFAULT 0.5;
  END IF;
END $$;

-- Create indexes for performance
CREATE INDEX idx_agent_evolution_agent_id ON public.synthetic_agent_evolution(agent_id);
CREATE INDEX idx_agent_evolution_lineage ON public.synthetic_agent_evolution(lineage_id);
CREATE INDEX idx_agent_evolution_stage ON public.synthetic_agent_evolution(evolution_stage);
CREATE INDEX idx_agent_knowledge_lineage ON public.agent_knowledge_base(agent_lineage);
CREATE INDEX idx_agent_knowledge_type ON public.agent_knowledge_base(knowledge_type);
CREATE INDEX idx_agent_knowledge_promoted ON public.agent_knowledge_base(is_promoted) WHERE is_promoted = true;
CREATE INDEX idx_graduation_log_agent ON public.agent_graduation_log(agent_id);
CREATE INDEX idx_learning_signals_agent ON public.agent_learning_signals(agent_id);

-- Enable RLS
ALTER TABLE public.synthetic_agent_evolution ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.agent_knowledge_base ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.agent_graduation_log ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.agent_learning_signals ENABLE ROW LEVEL SECURITY;

-- RLS policies for admin access
CREATE POLICY "Admins can manage agent evolution" ON public.synthetic_agent_evolution
  FOR ALL USING (
    EXISTS (SELECT 1 FROM public.user_roles WHERE user_id = auth.uid() AND role = 'admin')
  );

CREATE POLICY "Admins can manage knowledge base" ON public.agent_knowledge_base
  FOR ALL USING (
    EXISTS (SELECT 1 FROM public.user_roles WHERE user_id = auth.uid() AND role = 'admin')
  );

CREATE POLICY "Admins can view graduation log" ON public.agent_graduation_log
  FOR ALL USING (
    EXISTS (SELECT 1 FROM public.user_roles WHERE user_id = auth.uid() AND role = 'admin')
  );

CREATE POLICY "Admins can manage learning signals" ON public.agent_learning_signals
  FOR ALL USING (
    EXISTS (SELECT 1 FROM public.user_roles WHERE user_id = auth.uid() AND role = 'admin')
  );

-- Create function to calculate evolution readiness
CREATE OR REPLACE FUNCTION public.calculate_evolution_readiness(
  _agent_id TEXT
)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  agent_data RECORD;
  readiness_score FLOAT;
  next_stage TEXT;
  criteria JSONB;
BEGIN
  SELECT * INTO agent_data FROM synthetic_agent_evolution WHERE agent_id = _agent_id ORDER BY created_at DESC LIMIT 1;
  
  IF NOT FOUND THEN
    RETURN jsonb_build_object('ready', false, 'error', 'Agent not found');
  END IF;
  
  -- Calculate readiness based on current stage
  CASE agent_data.evolution_stage
    WHEN 'tester_novice' THEN
      criteria := jsonb_build_object('min_tests', 50, 'max_fp_rate', 0.30, 'min_accuracy', 0.75);
      next_stage := 'tester_advanced';
    WHEN 'tester_advanced' THEN
      criteria := jsonb_build_object('min_tests', 200, 'max_fp_rate', 0.15, 'min_accuracy', 0.85, 'min_specializations', 2);
      next_stage := 'tester_expert';
    WHEN 'tester_expert' THEN
      criteria := jsonb_build_object('min_tests', 500, 'max_fp_rate', 0.08, 'min_accuracy', 0.92, 'min_specializations', 3);
      next_stage := 'moderator_candidate';
    WHEN 'moderator_candidate' THEN
      criteria := jsonb_build_object('min_tests', 750, 'max_fp_rate', 0.05, 'min_accuracy', 0.95);
      next_stage := 'moderator_active';
    ELSE
      RETURN jsonb_build_object('ready', false, 'at_max_stage', true);
  END CASE;
  
  -- Calculate readiness score
  readiness_score := (
    (LEAST(agent_data.tests_completed::float / (criteria->>'min_tests')::float, 1.0) * 0.25) +
    (agent_data.accuracy_score * 0.35) +
    (LEAST(COALESCE(array_length(agent_data.specializations, 1), 0)::float / COALESCE((criteria->>'min_specializations')::float, 1.0), 1.0) * 0.20) +
    (agent_data.knowledge_score * 0.20)
  );
  
  RETURN jsonb_build_object(
    'ready', readiness_score >= 0.90,
    'readiness_score', readiness_score,
    'next_stage', next_stage,
    'criteria', criteria,
    'current_metrics', jsonb_build_object(
      'tests_completed', agent_data.tests_completed,
      'accuracy_score', agent_data.accuracy_score,
      'false_positive_rate', agent_data.false_positive_rate,
      'specializations', agent_data.specializations,
      'knowledge_score', agent_data.knowledge_score
    )
  );
END;
$$;

-- Create function to trigger evolution
CREATE OR REPLACE FUNCTION public.evolve_agent(
  _agent_id TEXT,
  _force BOOLEAN DEFAULT false
)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  readiness JSONB;
  agent_data RECORD;
  new_stage public.evolution_stage;
BEGIN
  -- Check readiness
  readiness := calculate_evolution_readiness(_agent_id);
  
  IF NOT (readiness->>'ready')::boolean AND NOT _force THEN
    RETURN jsonb_build_object('success', false, 'reason', 'Not ready for evolution', 'readiness', readiness);
  END IF;
  
  SELECT * INTO agent_data FROM synthetic_agent_evolution WHERE agent_id = _agent_id ORDER BY created_at DESC LIMIT 1;
  new_stage := (readiness->>'next_stage')::public.evolution_stage;
  
  -- Log graduation
  INSERT INTO agent_graduation_log (agent_id, from_stage, to_stage, graduation_metrics)
  VALUES (_agent_id, agent_data.evolution_stage, new_stage, readiness);
  
  -- Update evolution record
  UPDATE synthetic_agent_evolution 
  SET evolution_stage = new_stage, 
      evolved_at = now(),
      updated_at = now()
  WHERE agent_id = _agent_id;
  
  -- Update synthetic_agents table if exists
  UPDATE synthetic_agents SET evolution_stage = new_stage::text WHERE id = _agent_id;
  
  RETURN jsonb_build_object('success', true, 'new_stage', new_stage, 'metrics', readiness);
END;
$$;

-- Seed initial evolution data for existing agents
INSERT INTO synthetic_agent_evolution (agent_id, lineage_id, generation, evolution_stage, evolution_goals)
SELECT 
  id,
  id || '-lineage',
  1,
  'tester_novice'::public.evolution_stage,
  CASE id
    WHEN 'visitor_bot' THEN '{"target_tests": 50, "focus": "first_impressions", "goals": ["complete_50_tests", "achieve_75_accuracy"]}'::jsonb
    WHEN 'mike_newbie' THEN '{"target_tests": 50, "focus": "beginner_ux", "goals": ["complete_50_tests", "discover_5_patterns"]}'::jsonb
    WHEN 'alex_pro' THEN '{"target_tests": 75, "focus": "power_features", "goals": ["complete_75_tests", "specialize_2_areas"]}'::jsonb
    WHEN 'sam_mobile' THEN '{"target_tests": 50, "focus": "mobile_responsive", "goals": ["complete_50_tests", "mobile_specialization"]}'::jsonb
    WHEN 'chaos_gremlin' THEN '{"target_tests": 100, "focus": "edge_cases", "goals": ["complete_100_tests", "discover_20_edge_cases"]}'::jsonb
    WHEN 'aura' THEN '{"target_tests": 50, "focus": "creative_suite", "goals": ["complete_50_tests", "creative_specialization"]}'::jsonb
    WHEN 'dana_admin' THEN '{"target_tests": 50, "focus": "admin_features", "goals": ["complete_50_tests", "admin_specialization"]}'::jsonb
    ELSE '{"target_tests": 50, "goals": ["complete_50_tests"]}'::jsonb
  END
FROM synthetic_agents
WHERE is_active = true
ON CONFLICT DO NOTHING;

-- Enable realtime for evolution tracking
ALTER PUBLICATION supabase_realtime ADD TABLE public.synthetic_agent_evolution;
ALTER PUBLICATION supabase_realtime ADD TABLE public.agent_graduation_log;