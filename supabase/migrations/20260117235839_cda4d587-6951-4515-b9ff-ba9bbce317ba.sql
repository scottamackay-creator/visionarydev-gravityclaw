-- Eggburt Evolution Tracking
CREATE TABLE public.eggburt_evolution (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  agent_id TEXT NOT NULL DEFAULT 'eggburt_quality_001',
  evolution_stage INTEGER DEFAULT 1,
  stage_name TEXT DEFAULT 'quality_novice',
  reviews_completed INTEGER DEFAULT 0,
  agents_evaluated INTEGER DEFAULT 0,
  standards_set INTEGER DEFAULT 0,
  competitors_analyzed INTEGER DEFAULT 0,
  accuracy_score NUMERIC(5,2) DEFAULT 0,
  mentored_agents INTEGER DEFAULT 0,
  evolution_goals JSONB DEFAULT '{}',
  current_focus TEXT,
  last_evolution_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ DEFAULT now(),
  updated_at TIMESTAMPTZ DEFAULT now()
);

-- Eggburt's Agent Reviews
CREATE TABLE public.eggburt_agent_reviews (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  reviewed_agent_id TEXT NOT NULL,
  reviewed_agent_name TEXT,
  review_type TEXT DEFAULT 'performance',
  overall_score NUMERIC(5,2),
  accuracy_score NUMERIC(5,2),
  efficiency_score NUMERIC(5,2),
  learning_score NUMERIC(5,2),
  collaboration_score NUMERIC(5,2),
  coverage_score NUMERIC(5,2),
  bug_discovery_score NUMERIC(5,2),
  strengths JSONB DEFAULT '[]',
  improvements JSONB DEFAULT '[]',
  recommendations TEXT,
  eggburt_commentary TEXT,
  cohort_rank INTEGER,
  review_period_start TIMESTAMPTZ,
  review_period_end TIMESTAMPTZ,
  created_at TIMESTAMPTZ DEFAULT now()
);

-- Competitive Benchmarks
CREATE TABLE public.eggburt_competitive_benchmarks (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  competitor_url TEXT NOT NULL,
  competitor_name TEXT NOT NULL,
  industry TEXT,
  excellence_patterns JSONB DEFAULT '[]',
  strengths JSONB DEFAULT '[]',
  weaknesses JSONB DEFAULT '[]',
  visual_score NUMERIC(5,2),
  performance_score NUMERIC(5,2),
  ux_score NUMERIC(5,2),
  feature_score NUMERIC(5,2),
  overall_benchmark_score NUMERIC(5,2),
  our_comparison JSONB,
  key_takeaways TEXT,
  last_analyzed_at TIMESTAMPTZ DEFAULT now(),
  analysis_count INTEGER DEFAULT 1,
  is_active BOOLEAN DEFAULT true,
  created_at TIMESTAMPTZ DEFAULT now(),
  updated_at TIMESTAMPTZ DEFAULT now()
);

-- Quality Standards (evolving)
CREATE TABLE public.eggburt_quality_standards (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  standard_category TEXT NOT NULL,
  standard_name TEXT NOT NULL,
  description TEXT,
  minimum_score NUMERIC(5,2) DEFAULT 60,
  target_score NUMERIC(5,2) DEFAULT 80,
  elite_score NUMERIC(5,2) DEFAULT 95,
  based_on_competitors JSONB DEFAULT '[]',
  evaluation_criteria JSONB DEFAULT '[]',
  is_active BOOLEAN DEFAULT true,
  priority INTEGER DEFAULT 5,
  last_updated TIMESTAMPTZ DEFAULT now(),
  created_at TIMESTAMPTZ DEFAULT now()
);

-- Combined Quality Reviews (Jade + Eggburt)
CREATE TABLE public.combined_quality_reviews (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  project_id TEXT,
  project_url TEXT,
  project_name TEXT,
  jade_evaluation_id UUID,
  eggburt_review_id UUID,
  jade_score NUMERIC(5,2),
  jade_grade TEXT,
  eggburt_function_score NUMERIC(5,2),
  eggburt_performance_score NUMERIC(5,2),
  eggburt_competitive_score NUMERIC(5,2),
  combined_score NUMERIC(5,2),
  final_grade TEXT,
  competitive_rank TEXT,
  market_position TEXT,
  jade_recommendations JSONB DEFAULT '[]',
  eggburt_recommendations JSONB DEFAULT '[]',
  combined_recommendations JSONB DEFAULT '[]',
  approval_status TEXT DEFAULT 'pending',
  launch_ready BOOLEAN DEFAULT false,
  reviewed_by_jade_at TIMESTAMPTZ,
  reviewed_by_eggburt_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ DEFAULT now(),
  updated_at TIMESTAMPTZ DEFAULT now()
);

-- Enable RLS
ALTER TABLE public.eggburt_evolution ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.eggburt_agent_reviews ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.eggburt_competitive_benchmarks ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.eggburt_quality_standards ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.combined_quality_reviews ENABLE ROW LEVEL SECURITY;

-- RLS Policies (admin access)
CREATE POLICY "Admins can manage eggburt_evolution" ON public.eggburt_evolution FOR ALL USING (true);
CREATE POLICY "Admins can manage eggburt_agent_reviews" ON public.eggburt_agent_reviews FOR ALL USING (true);
CREATE POLICY "Admins can manage eggburt_competitive_benchmarks" ON public.eggburt_competitive_benchmarks FOR ALL USING (true);
CREATE POLICY "Admins can manage eggburt_quality_standards" ON public.eggburt_quality_standards FOR ALL USING (true);
CREATE POLICY "Admins can manage combined_quality_reviews" ON public.combined_quality_reviews FOR ALL USING (true);