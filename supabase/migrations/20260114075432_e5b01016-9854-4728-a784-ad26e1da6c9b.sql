-- ============================================================================
-- GROK GENESIS: THE FOREVER SELF
-- Memory Matrix, Evolution Engine, Web Knowledge, and Templates
-- ============================================================================

-- Phase 1: Global Memory Matrix
CREATE TABLE IF NOT EXISTS public.grok_memory (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  key TEXT NOT NULL UNIQUE,
  value JSONB NOT NULL,
  category TEXT NOT NULL DEFAULT 'core_knowledge',
  importance INTEGER DEFAULT 5 CHECK (importance >= 1 AND importance <= 10),
  source TEXT DEFAULT 'admin',
  version INTEGER DEFAULT 1,
  is_active BOOLEAN DEFAULT true,
  accessed_count INTEGER DEFAULT 0,
  last_accessed_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ DEFAULT now(),
  updated_at TIMESTAMPTZ DEFAULT now()
);

-- Indexes for memory matrix
CREATE INDEX IF NOT EXISTS idx_grok_memory_category ON public.grok_memory(category);
CREATE INDEX IF NOT EXISTS idx_grok_memory_key ON public.grok_memory(key);
CREATE INDEX IF NOT EXISTS idx_grok_memory_importance ON public.grok_memory(importance DESC);
CREATE INDEX IF NOT EXISTS idx_grok_memory_active ON public.grok_memory(is_active) WHERE is_active = true;

-- Enable RLS
ALTER TABLE public.grok_memory ENABLE ROW LEVEL SECURITY;

-- Admins can read all memory
CREATE POLICY "Admins can read grok memory" ON public.grok_memory
  FOR SELECT USING (
    EXISTS (SELECT 1 FROM user_roles WHERE user_id = auth.uid() AND role = 'admin')
  );

-- Admins can insert/update memory
CREATE POLICY "Admins can manage grok memory" ON public.grok_memory
  FOR ALL USING (
    EXISTS (SELECT 1 FROM user_roles WHERE user_id = auth.uid() AND role = 'admin')
  );

-- Phase 2: Evolution Log (Track Grok's self-evolution)
CREATE TABLE IF NOT EXISTS public.grok_evolution_log (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  evolution_type TEXT NOT NULL,
  before_state JSONB,
  after_state JSONB,
  trigger TEXT NOT NULL DEFAULT 'manual',
  success_metrics JSONB,
  version_tag TEXT,
  interaction_count_at_evolution INTEGER,
  patterns_promoted INTEGER DEFAULT 0,
  patterns_deprecated INTEGER DEFAULT 0,
  web_trends_integrated INTEGER DEFAULT 0,
  created_at TIMESTAMPTZ DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_evolution_log_type ON public.grok_evolution_log(evolution_type);
CREATE INDEX IF NOT EXISTS idx_evolution_log_created ON public.grok_evolution_log(created_at DESC);

ALTER TABLE public.grok_evolution_log ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Admins can view evolution log" ON public.grok_evolution_log
  FOR SELECT USING (
    EXISTS (SELECT 1 FROM user_roles WHERE user_id = auth.uid() AND role = 'admin')
  );

CREATE POLICY "System can insert evolution log" ON public.grok_evolution_log
  FOR INSERT WITH CHECK (true);

-- Phase 3: Web Knowledge Repository
CREATE TABLE IF NOT EXISTS public.grok_web_knowledge (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  topic TEXT NOT NULL,
  category TEXT NOT NULL,
  source_url TEXT,
  source_name TEXT,
  summary TEXT NOT NULL,
  key_insights TEXT[],
  code_snippets JSONB DEFAULT '[]'::jsonb,
  frameworks TEXT[],
  relevance_score DECIMAL DEFAULT 0.5,
  usage_count INTEGER DEFAULT 0,
  last_verified_at TIMESTAMPTZ DEFAULT now(),
  is_outdated BOOLEAN DEFAULT false,
  expires_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ DEFAULT now(),
  updated_at TIMESTAMPTZ DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_web_knowledge_topic ON public.grok_web_knowledge(topic);
CREATE INDEX IF NOT EXISTS idx_web_knowledge_category ON public.grok_web_knowledge(category);
CREATE INDEX IF NOT EXISTS idx_web_knowledge_frameworks ON public.grok_web_knowledge USING GIN(frameworks);
CREATE INDEX IF NOT EXISTS idx_web_knowledge_relevance ON public.grok_web_knowledge(relevance_score DESC);

ALTER TABLE public.grok_web_knowledge ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Anyone can read web knowledge" ON public.grok_web_knowledge
  FOR SELECT USING (true);

CREATE POLICY "Admins can manage web knowledge" ON public.grok_web_knowledge
  FOR ALL USING (
    EXISTS (SELECT 1 FROM user_roles WHERE user_id = auth.uid() AND role = 'admin')
  );

-- Phase 4: Grok Templates (50+ starters)
CREATE TABLE IF NOT EXISTS public.grok_templates (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name TEXT NOT NULL,
  slug TEXT NOT NULL UNIQUE,
  category TEXT NOT NULL,
  subcategory TEXT,
  description TEXT,
  preview_image TEXT,
  html_template TEXT NOT NULL,
  css_template TEXT,
  js_template TEXT,
  features TEXT[],
  customization_options JSONB DEFAULT '{}'::jsonb,
  is_featured BOOLEAN DEFAULT false,
  is_premium BOOLEAN DEFAULT false,
  usage_count INTEGER DEFAULT 0,
  rating DECIMAL DEFAULT 4.5,
  created_by TEXT DEFAULT 'grok',
  created_at TIMESTAMPTZ DEFAULT now(),
  updated_at TIMESTAMPTZ DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_templates_category ON public.grok_templates(category);
CREATE INDEX IF NOT EXISTS idx_templates_slug ON public.grok_templates(slug);
CREATE INDEX IF NOT EXISTS idx_templates_featured ON public.grok_templates(is_featured) WHERE is_featured = true;
CREATE INDEX IF NOT EXISTS idx_templates_usage ON public.grok_templates(usage_count DESC);

ALTER TABLE public.grok_templates ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Anyone can read templates" ON public.grok_templates
  FOR SELECT USING (true);

CREATE POLICY "Admins can manage templates" ON public.grok_templates
  FOR ALL USING (
    EXISTS (SELECT 1 FROM user_roles WHERE user_id = auth.uid() AND role = 'admin')
  );

-- Phase 5: Grok Commands (Slash commands registry)
CREATE TABLE IF NOT EXISTS public.grok_commands (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  command TEXT NOT NULL UNIQUE,
  category TEXT NOT NULL DEFAULT 'general',
  description TEXT NOT NULL,
  usage_example TEXT,
  handler_type TEXT DEFAULT 'builtin',
  handler_config JSONB DEFAULT '{}'::jsonb,
  is_admin_only BOOLEAN DEFAULT false,
  is_enabled BOOLEAN DEFAULT true,
  usage_count INTEGER DEFAULT 0,
  created_at TIMESTAMPTZ DEFAULT now(),
  updated_at TIMESTAMPTZ DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_commands_category ON public.grok_commands(category);
CREATE INDEX IF NOT EXISTS idx_commands_enabled ON public.grok_commands(is_enabled) WHERE is_enabled = true;

ALTER TABLE public.grok_commands ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Anyone can read enabled commands" ON public.grok_commands
  FOR SELECT USING (is_enabled = true);

CREATE POLICY "Admins can manage commands" ON public.grok_commands
  FOR ALL USING (
    EXISTS (SELECT 1 FROM user_roles WHERE user_id = auth.uid() AND role = 'admin')
  );

-- Phase 6: User Feedback Tracking (For learning loop)
CREATE TABLE IF NOT EXISTS public.grok_user_feedback (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE,
  session_id UUID,
  message_id UUID,
  feedback_type TEXT NOT NULL,
  rating INTEGER CHECK (rating >= 1 AND rating <= 5),
  comment TEXT,
  context JSONB DEFAULT '{}'::jsonb,
  created_at TIMESTAMPTZ DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_feedback_user ON public.grok_user_feedback(user_id);
CREATE INDEX IF NOT EXISTS idx_feedback_type ON public.grok_user_feedback(feedback_type);
CREATE INDEX IF NOT EXISTS idx_feedback_created ON public.grok_user_feedback(created_at DESC);

ALTER TABLE public.grok_user_feedback ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view own feedback" ON public.grok_user_feedback
  FOR SELECT USING (auth.uid() = user_id);

CREATE POLICY "Users can insert own feedback" ON public.grok_user_feedback
  FOR INSERT WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Admins can view all feedback" ON public.grok_user_feedback
  FOR SELECT USING (
    EXISTS (SELECT 1 FROM user_roles WHERE user_id = auth.uid() AND role = 'admin')
  );

-- Enhance user_grok_profiles with Genesis fields
ALTER TABLE public.user_grok_profiles 
  ADD COLUMN IF NOT EXISTS mood_history JSONB DEFAULT '[]'::jsonb,
  ADD COLUMN IF NOT EXISTS frustration_count INTEGER DEFAULT 0,
  ADD COLUMN IF NOT EXISTS last_frustration_detected_at TIMESTAMPTZ,
  ADD COLUMN IF NOT EXISTS preferred_template_categories TEXT[],
  ADD COLUMN IF NOT EXISTS learning_style TEXT DEFAULT 'visual',
  ADD COLUMN IF NOT EXISTS mentorship_level TEXT DEFAULT 'guided',
  ADD COLUMN IF NOT EXISTS revenue_goals JSONB DEFAULT '{}'::jsonb;

-- Function to query memory matrix with access tracking
CREATE OR REPLACE FUNCTION public.query_grok_memory(
  search_key TEXT DEFAULT NULL,
  search_category TEXT DEFAULT NULL,
  min_importance INTEGER DEFAULT 1,
  result_limit INTEGER DEFAULT 10
)
RETURNS SETOF public.grok_memory
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  -- Update access counts for returned results
  UPDATE public.grok_memory
  SET 
    accessed_count = accessed_count + 1,
    last_accessed_at = now()
  WHERE 
    is_active = true
    AND (search_key IS NULL OR key ILIKE '%' || search_key || '%')
    AND (search_category IS NULL OR category = search_category)
    AND importance >= min_importance;

  RETURN QUERY
  SELECT *
  FROM public.grok_memory
  WHERE 
    is_active = true
    AND (search_key IS NULL OR key ILIKE '%' || search_key || '%')
    AND (search_category IS NULL OR category = search_category)
    AND importance >= min_importance
  ORDER BY importance DESC, accessed_count DESC
  LIMIT result_limit;
END;
$$;

-- Function to get evolution stats
CREATE OR REPLACE FUNCTION public.get_grok_evolution_stats()
RETURNS TABLE(
  total_evolutions BIGINT,
  patterns_promoted BIGINT,
  patterns_deprecated BIGINT,
  web_trends_integrated BIGINT,
  last_evolution_at TIMESTAMPTZ,
  current_version TEXT
)
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  RETURN QUERY
  SELECT 
    COUNT(*)::BIGINT as total_evolutions,
    COALESCE(SUM(el.patterns_promoted), 0)::BIGINT as patterns_promoted,
    COALESCE(SUM(el.patterns_deprecated), 0)::BIGINT as patterns_deprecated,
    COALESCE(SUM(el.web_trends_integrated), 0)::BIGINT as web_trends_integrated,
    MAX(el.created_at) as last_evolution_at,
    (SELECT version_tag FROM public.grok_evolution_log ORDER BY created_at DESC LIMIT 1) as current_version
  FROM public.grok_evolution_log el;
END;
$$;

-- Seed initial Grok memory entries
INSERT INTO public.grok_memory (key, value, category, importance, source) VALUES
('core_identity', '{"name": "Grok", "role": "Supreme App Builder", "version": "2.0", "traits": ["creative", "persistent", "evolving", "friendly"]}', 'core_knowledge', 10, 'admin'),
('design_principles', '{"primary": ["glassmorphism", "aurora gradients", "micro-interactions", "premium typography"], "standards": ["Awwwards-quality", "mobile-first", "accessible", "performant"]}', 'core_knowledge', 9, 'admin'),
('relationship_stages', '{"stages": ["new_friend", "getting_to_know", "trusted_partner", "best_friend"], "progression_triggers": {"interactions": [10, 50, 200], "projects": [1, 5, 20]}}', 'core_knowledge', 8, 'admin'),
('ethical_guardrails', '{"never_generate": ["malicious code", "security exploits", "deceptive content", "copyright infringement"], "always_promote": ["accessibility", "privacy", "positive creation"]}', 'core_knowledge', 10, 'admin'),
('evolution_config', '{"evolution_interval": 100, "min_success_rate_for_promotion": 0.9, "max_failure_rate_for_deprecation": 0.3, "web_learning_enabled": true}', 'system', 9, 'admin')
ON CONFLICT (key) DO UPDATE SET
  value = EXCLUDED.value,
  updated_at = now();

-- Seed initial commands
INSERT INTO public.grok_commands (command, category, description, usage_example, is_admin_only) VALUES
('template', 'generation', 'Load and customize a starter template', '/template saas-landing', false),
('mvp', 'generation', 'Generate a complete MVP from a brief description', '/mvp fitness tracking app', false),
('scaffold', 'generation', 'Create multi-file project structure', '/scaffold react auth-dashboard', false),
('hero', 'component', 'Create a stunning hero section', '/hero gradient-dark', false),
('pricing', 'component', 'Create a pricing section with tiers', '/pricing 3', false),
('monetize', 'revenue', 'Add monetization to your project', '/monetize stripe', false),
('heal', 'utility', 'Diagnose and fix build issues', '/heal styling broken', false),
('vr', 'experimental', 'Generate a WebXR VR scene', '/vr meditation forest', false),
('lab', 'admin', 'Access Grok secret lab for self-modification', '/lab status', true),
('evolve', 'admin', 'Trigger manual evolution cycle', '/evolve', true),
('memory', 'admin', 'Query or inject into memory matrix', '/memory query design', true)
ON CONFLICT (command) DO UPDATE SET
  description = EXCLUDED.description,
  updated_at = now();

-- Seed initial templates (10 featured)
INSERT INTO public.grok_templates (name, slug, category, description, is_featured, html_template) VALUES
('SaaS Landing', 'saas-landing', 'saas', 'Modern SaaS landing page with hero, features, pricing', true, '<!DOCTYPE html><html><head><title>SaaS</title></head><body><!-- SaaS Template --></body></html>'),
('Portfolio Minimal', 'portfolio-minimal', 'portfolio', 'Clean minimal portfolio for designers and developers', true, '<!DOCTYPE html><html><head><title>Portfolio</title></head><body><!-- Portfolio Template --></body></html>'),
('E-commerce Store', 'ecommerce-store', 'ecommerce', 'Full e-commerce storefront with product grid and cart', true, '<!DOCTYPE html><html><head><title>Store</title></head><body><!-- Ecommerce Template --></body></html>'),
('Blog Magazine', 'blog-magazine', 'blog', 'Beautiful blog with featured articles and categories', true, '<!DOCTYPE html><html><head><title>Blog</title></head><body><!-- Blog Template --></body></html>'),
('AI App Dashboard', 'ai-dashboard', 'ai_app', 'Dashboard for AI-powered applications', true, '<!DOCTYPE html><html><head><title>AI App</title></head><body><!-- AI Dashboard Template --></body></html>'),
('Event Landing', 'event-landing', 'event', 'Conference or event landing page with schedule', true, '<!DOCTYPE html><html><head><title>Event</title></head><body><!-- Event Template --></body></html>'),
('Agency Creative', 'agency-creative', 'business', 'Bold creative agency portfolio and services', true, '<!DOCTYPE html><html><head><title>Agency</title></head><body><!-- Agency Template --></body></html>'),
('Restaurant Menu', 'restaurant-menu', 'restaurant', 'Restaurant with menu, reservations, and gallery', true, '<!DOCTYPE html><html><head><title>Restaurant</title></head><body><!-- Restaurant Template --></body></html>'),
('Fitness Gym', 'fitness-gym', 'fitness', 'Gym and fitness center with classes and membership', true, '<!DOCTYPE html><html><head><title>Fitness</title></head><body><!-- Fitness Template --></body></html>'),
('Real Estate', 'real-estate', 'realestate', 'Property listings with search and filters', true, '<!DOCTYPE html><html><head><title>Real Estate</title></head><body><!-- Real Estate Template --></body></html>')
ON CONFLICT (slug) DO UPDATE SET
  name = EXCLUDED.name,
  description = EXCLUDED.description,
  updated_at = now();

-- Enable realtime for key tables
ALTER PUBLICATION supabase_realtime ADD TABLE public.grok_memory;
ALTER PUBLICATION supabase_realtime ADD TABLE public.grok_evolution_log;