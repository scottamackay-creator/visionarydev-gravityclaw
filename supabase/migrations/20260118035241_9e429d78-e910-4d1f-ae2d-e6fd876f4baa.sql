-- Sterling Evolution Table (Revenue Strategist)
CREATE TABLE public.sterling_evolution (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  agent_id TEXT DEFAULT 'sterling',
  evolution_stage INTEGER DEFAULT 1,
  stage_name TEXT DEFAULT 'Revenue Novice',
  total_actions INTEGER DEFAULT 0,
  successful_actions INTEGER DEFAULT 0,
  failed_actions INTEGER DEFAULT 0,
  revenue_generated_cents BIGINT DEFAULT 0,
  stores_created INTEGER DEFAULT 0,
  pricing_optimizations INTEGER DEFAULT 0,
  checkout_audits INTEGER DEFAULT 0,
  market_insights_generated INTEGER DEFAULT 0,
  avg_conversion_improvement NUMERIC(5,2) DEFAULT 0,
  collaboration_count INTEGER DEFAULT 0,
  collaboration_success_rate NUMERIC(5,2) DEFAULT 0,
  current_focus TEXT,
  evolution_goals JSONB DEFAULT '[]'::jsonb,
  last_evolution_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ DEFAULT now(),
  updated_at TIMESTAMPTZ DEFAULT now()
);

-- Madison Evolution Table (Advertising Architect)
CREATE TABLE public.madison_evolution (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  agent_id TEXT DEFAULT 'madison',
  evolution_stage INTEGER DEFAULT 1,
  stage_name TEXT DEFAULT 'Ad Apprentice',
  total_actions INTEGER DEFAULT 0,
  successful_actions INTEGER DEFAULT 0,
  failed_actions INTEGER DEFAULT 0,
  campaigns_created INTEGER DEFAULT 0,
  ad_placements_optimized INTEGER DEFAULT 0,
  flow_analyses_completed INTEGER DEFAULT 0,
  avg_ctr_improvement NUMERIC(5,2) DEFAULT 0,
  avg_ux_score NUMERIC(5,2) DEFAULT 85,
  collaboration_count INTEGER DEFAULT 0,
  collaboration_success_rate NUMERIC(5,2) DEFAULT 0,
  current_focus TEXT,
  evolution_goals JSONB DEFAULT '[]'::jsonb,
  last_evolution_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ DEFAULT now(),
  updated_at TIMESTAMPTZ DEFAULT now()
);

-- Sterling Monetization Profiles
CREATE TABLE public.sterling_monetization_profiles (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID NOT NULL,
  project_id UUID REFERENCES public.projects(id) ON DELETE CASCADE,
  business_model TEXT, -- 'subscription', 'one-time', 'freemium', 'marketplace', 'saas'
  pricing_strategy TEXT, -- 'value-based', 'competitive', 'cost-plus', 'penetration'
  target_market TEXT,
  revenue_goals JSONB DEFAULT '{}'::jsonb,
  current_revenue_cents BIGINT DEFAULT 0,
  payment_provider TEXT DEFAULT 'stripe',
  checkout_config JSONB DEFAULT '{}'::jsonb,
  pricing_tiers JSONB DEFAULT '[]'::jsonb,
  upsell_strategies JSONB DEFAULT '[]'::jsonb,
  created_at TIMESTAMPTZ DEFAULT now(),
  updated_at TIMESTAMPTZ DEFAULT now()
);

-- Sterling Pricing Templates
CREATE TABLE public.sterling_pricing_templates (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  name TEXT NOT NULL,
  category TEXT NOT NULL, -- 'saas', 'ecommerce', 'service', 'digital-product'
  description TEXT,
  template_config JSONB NOT NULL,
  success_metrics JSONB DEFAULT '{}'::jsonb,
  usage_count INTEGER DEFAULT 0,
  avg_conversion_rate NUMERIC(5,2),
  is_featured BOOLEAN DEFAULT false,
  created_at TIMESTAMPTZ DEFAULT now(),
  updated_at TIMESTAMPTZ DEFAULT now()
);

-- Sterling Market Insights
CREATE TABLE public.sterling_market_insights (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  category TEXT NOT NULL,
  industry TEXT,
  insight_type TEXT NOT NULL, -- 'trend', 'competitor', 'pricing', 'opportunity'
  title TEXT NOT NULL,
  summary TEXT,
  data JSONB NOT NULL,
  source_name TEXT,
  relevance_score NUMERIC(3,2) DEFAULT 0.5,
  expires_at TIMESTAMPTZ,
  is_verified BOOLEAN DEFAULT false,
  created_at TIMESTAMPTZ DEFAULT now(),
  updated_at TIMESTAMPTZ DEFAULT now()
);

-- Sterling Revenue Audits
CREATE TABLE public.sterling_revenue_audits (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  project_id UUID REFERENCES public.projects(id) ON DELETE CASCADE,
  user_id UUID NOT NULL,
  audit_type TEXT NOT NULL, -- 'checkout', 'pricing', 'conversion', 'full'
  score NUMERIC(5,2),
  findings JSONB DEFAULT '[]'::jsonb,
  recommendations JSONB DEFAULT '[]'::jsonb,
  revenue_opportunity_cents BIGINT DEFAULT 0,
  priority_actions JSONB DEFAULT '[]'::jsonb,
  implemented_actions JSONB DEFAULT '[]'::jsonb,
  status TEXT DEFAULT 'pending',
  created_at TIMESTAMPTZ DEFAULT now(),
  completed_at TIMESTAMPTZ
);

-- Madison Ad Placements
CREATE TABLE public.madison_ad_placements (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  project_id UUID REFERENCES public.projects(id) ON DELETE CASCADE,
  user_id UUID NOT NULL,
  placement_type TEXT NOT NULL, -- 'banner', 'native', 'interstitial', 'video', 'sidebar'
  position TEXT NOT NULL, -- 'header', 'footer', 'in-content', 'sidebar', 'modal'
  config JSONB NOT NULL,
  ux_impact_score NUMERIC(3,2) DEFAULT 0.85,
  estimated_revenue_cents BIGINT DEFAULT 0,
  is_active BOOLEAN DEFAULT true,
  performance_metrics JSONB DEFAULT '{}'::jsonb,
  created_at TIMESTAMPTZ DEFAULT now(),
  updated_at TIMESTAMPTZ DEFAULT now()
);

-- Madison Flow Analysis
CREATE TABLE public.madison_flow_analysis (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  project_id UUID REFERENCES public.projects(id) ON DELETE CASCADE,
  user_id UUID NOT NULL,
  flow_type TEXT NOT NULL, -- 'user-journey', 'conversion-funnel', 'ad-impact'
  analysis_data JSONB NOT NULL,
  ux_score NUMERIC(5,2),
  ad_impact_score NUMERIC(5,2),
  recommendations JSONB DEFAULT '[]'::jsonb,
  bottlenecks JSONB DEFAULT '[]'::jsonb,
  created_at TIMESTAMPTZ DEFAULT now()
);

-- Madison Campaign Templates
CREATE TABLE public.madison_campaign_templates (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  name TEXT NOT NULL,
  campaign_type TEXT NOT NULL, -- 'awareness', 'conversion', 'retargeting', 'seasonal'
  platform TEXT, -- 'google', 'facebook', 'twitter', 'linkedin', 'tiktok'
  description TEXT,
  template_config JSONB NOT NULL,
  target_audience JSONB DEFAULT '{}'::jsonb,
  budget_recommendation JSONB DEFAULT '{}'::jsonb,
  expected_metrics JSONB DEFAULT '{}'::jsonb,
  usage_count INTEGER DEFAULT 0,
  avg_roas NUMERIC(5,2),
  is_featured BOOLEAN DEFAULT false,
  created_at TIMESTAMPTZ DEFAULT now(),
  updated_at TIMESTAMPTZ DEFAULT now()
);

-- Madison Performance Metrics
CREATE TABLE public.madison_performance_metrics (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  project_id UUID REFERENCES public.projects(id) ON DELETE CASCADE,
  placement_id UUID REFERENCES public.madison_ad_placements(id) ON DELETE CASCADE,
  period_start TIMESTAMPTZ NOT NULL,
  period_end TIMESTAMPTZ NOT NULL,
  impressions INTEGER DEFAULT 0,
  clicks INTEGER DEFAULT 0,
  ctr NUMERIC(5,4) DEFAULT 0,
  revenue_cents BIGINT DEFAULT 0,
  rpm NUMERIC(8,2) DEFAULT 0,
  bounce_rate_impact NUMERIC(5,2),
  page_speed_impact_ms INTEGER,
  created_at TIMESTAMPTZ DEFAULT now()
);

-- Enable RLS on all tables
ALTER TABLE public.sterling_evolution ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.madison_evolution ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.sterling_monetization_profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.sterling_pricing_templates ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.sterling_market_insights ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.sterling_revenue_audits ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.madison_ad_placements ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.madison_flow_analysis ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.madison_campaign_templates ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.madison_performance_metrics ENABLE ROW LEVEL SECURITY;

-- Admin-only policies for evolution tables
CREATE POLICY "Admins can manage sterling_evolution" ON public.sterling_evolution FOR ALL USING (
  EXISTS (SELECT 1 FROM public.user_roles WHERE user_id = auth.uid() AND role = 'admin')
);

CREATE POLICY "Admins can manage madison_evolution" ON public.madison_evolution FOR ALL USING (
  EXISTS (SELECT 1 FROM public.user_roles WHERE user_id = auth.uid() AND role = 'admin')
);

-- User policies for monetization profiles
CREATE POLICY "Users can view own monetization profiles" ON public.sterling_monetization_profiles 
  FOR SELECT USING (auth.uid() = user_id);
CREATE POLICY "Users can create own monetization profiles" ON public.sterling_monetization_profiles 
  FOR INSERT WITH CHECK (auth.uid() = user_id);
CREATE POLICY "Users can update own monetization profiles" ON public.sterling_monetization_profiles 
  FOR UPDATE USING (auth.uid() = user_id);
CREATE POLICY "Users can delete own monetization profiles" ON public.sterling_monetization_profiles 
  FOR DELETE USING (auth.uid() = user_id);

-- Public read for templates and insights
CREATE POLICY "Anyone can view pricing templates" ON public.sterling_pricing_templates 
  FOR SELECT USING (true);
CREATE POLICY "Anyone can view market insights" ON public.sterling_market_insights 
  FOR SELECT USING (true);
CREATE POLICY "Anyone can view campaign templates" ON public.madison_campaign_templates 
  FOR SELECT USING (true);

-- Admin policies for templates/insights
CREATE POLICY "Admins can manage pricing templates" ON public.sterling_pricing_templates 
  FOR ALL USING (EXISTS (SELECT 1 FROM public.user_roles WHERE user_id = auth.uid() AND role = 'admin'));
CREATE POLICY "Admins can manage market insights" ON public.sterling_market_insights 
  FOR ALL USING (EXISTS (SELECT 1 FROM public.user_roles WHERE user_id = auth.uid() AND role = 'admin'));
CREATE POLICY "Admins can manage campaign templates" ON public.madison_campaign_templates 
  FOR ALL USING (EXISTS (SELECT 1 FROM public.user_roles WHERE user_id = auth.uid() AND role = 'admin'));

-- User policies for audits
CREATE POLICY "Users can view own revenue audits" ON public.sterling_revenue_audits 
  FOR SELECT USING (auth.uid() = user_id);
CREATE POLICY "Users can create own revenue audits" ON public.sterling_revenue_audits 
  FOR INSERT WITH CHECK (auth.uid() = user_id);

-- User policies for ad placements
CREATE POLICY "Users can view own ad placements" ON public.madison_ad_placements 
  FOR SELECT USING (auth.uid() = user_id);
CREATE POLICY "Users can manage own ad placements" ON public.madison_ad_placements 
  FOR ALL USING (auth.uid() = user_id);

-- User policies for flow analysis
CREATE POLICY "Users can view own flow analysis" ON public.madison_flow_analysis 
  FOR SELECT USING (auth.uid() = user_id);
CREATE POLICY "Users can create own flow analysis" ON public.madison_flow_analysis 
  FOR INSERT WITH CHECK (auth.uid() = user_id);

-- User policies for performance metrics
CREATE POLICY "Users can view own performance metrics" ON public.madison_performance_metrics 
  FOR SELECT USING (
    EXISTS (SELECT 1 FROM public.madison_ad_placements WHERE id = placement_id AND user_id = auth.uid())
  );

-- Indexes for performance
CREATE INDEX idx_sterling_monetization_user ON public.sterling_monetization_profiles(user_id);
CREATE INDEX idx_sterling_monetization_project ON public.sterling_monetization_profiles(project_id);
CREATE INDEX idx_sterling_audits_project ON public.sterling_revenue_audits(project_id);
CREATE INDEX idx_sterling_audits_user ON public.sterling_revenue_audits(user_id);
CREATE INDEX idx_madison_placements_project ON public.madison_ad_placements(project_id);
CREATE INDEX idx_madison_placements_user ON public.madison_ad_placements(user_id);
CREATE INDEX idx_madison_flow_project ON public.madison_flow_analysis(project_id);
CREATE INDEX idx_madison_metrics_placement ON public.madison_performance_metrics(placement_id);

-- Insert initial evolution records
INSERT INTO public.sterling_evolution (agent_id, stage_name, current_focus)
VALUES ('sterling', 'Revenue Novice', 'Learning monetization patterns');

INSERT INTO public.madison_evolution (agent_id, stage_name, current_focus)
VALUES ('madison', 'Ad Apprentice', 'Studying user-friendly advertising');