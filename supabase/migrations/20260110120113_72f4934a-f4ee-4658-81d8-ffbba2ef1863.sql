-- Create project_versions table for named snapshots
CREATE TABLE public.project_versions (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  project_id UUID NOT NULL REFERENCES public.projects(id) ON DELETE CASCADE,
  version_number INTEGER NOT NULL DEFAULT 1,
  version_name TEXT NOT NULL,
  description TEXT,
  html_content TEXT,
  css_content TEXT,
  js_content TEXT,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  created_by UUID REFERENCES auth.users(id),
  is_auto_save BOOLEAN DEFAULT false,
  trigger_action TEXT
);

-- Create project_health_status table for tracking health over time
CREATE TABLE public.project_health_status (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  project_id UUID NOT NULL REFERENCES public.projects(id) ON DELETE CASCADE,
  status TEXT NOT NULL DEFAULT 'healthy' CHECK (status IN ('healthy', 'warning', 'critical', 'scanning')),
  performance_score INTEGER CHECK (performance_score >= 0 AND performance_score <= 100),
  security_score INTEGER CHECK (security_score >= 0 AND security_score <= 100),
  accessibility_score INTEGER CHECK (accessibility_score >= 0 AND accessibility_score <= 100),
  seo_score INTEGER CHECK (seo_score >= 0 AND seo_score <= 100),
  last_scan_at TIMESTAMP WITH TIME ZONE,
  issues JSONB DEFAULT '[]'::jsonb,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  UNIQUE(project_id)
);

-- Create project_analytics table for progressive metrics
CREATE TABLE public.project_analytics (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  project_id UUID NOT NULL REFERENCES public.projects(id) ON DELETE CASCADE,
  date DATE NOT NULL DEFAULT CURRENT_DATE,
  views INTEGER DEFAULT 0,
  unique_visitors INTEGER DEFAULT 0,
  avg_time_on_page INTEGER DEFAULT 0,
  bounce_rate DECIMAL(5,2),
  page_load_time INTEGER,
  asset_size_bytes BIGINT,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  UNIQUE(project_id, date)
);

-- Enable RLS
ALTER TABLE public.project_versions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.project_health_status ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.project_analytics ENABLE ROW LEVEL SECURITY;

-- RLS Policies for project_versions
CREATE POLICY "Users can view their own project versions"
  ON public.project_versions FOR SELECT
  USING (EXISTS (
    SELECT 1 FROM public.projects p 
    WHERE p.id = project_versions.project_id 
    AND p.user_id = auth.uid()
  ));

CREATE POLICY "Users can create versions for their own projects"
  ON public.project_versions FOR INSERT
  WITH CHECK (EXISTS (
    SELECT 1 FROM public.projects p 
    WHERE p.id = project_versions.project_id 
    AND p.user_id = auth.uid()
  ));

CREATE POLICY "Users can delete their own project versions"
  ON public.project_versions FOR DELETE
  USING (EXISTS (
    SELECT 1 FROM public.projects p 
    WHERE p.id = project_versions.project_id 
    AND p.user_id = auth.uid()
  ));

-- RLS Policies for project_health_status
CREATE POLICY "Users can view their own project health"
  ON public.project_health_status FOR SELECT
  USING (EXISTS (
    SELECT 1 FROM public.projects p 
    WHERE p.id = project_health_status.project_id 
    AND p.user_id = auth.uid()
  ));

CREATE POLICY "Users can manage their own project health"
  ON public.project_health_status FOR ALL
  USING (EXISTS (
    SELECT 1 FROM public.projects p 
    WHERE p.id = project_health_status.project_id 
    AND p.user_id = auth.uid()
  ));

-- RLS Policies for project_analytics
CREATE POLICY "Users can view their own project analytics"
  ON public.project_analytics FOR SELECT
  USING (EXISTS (
    SELECT 1 FROM public.projects p 
    WHERE p.id = project_analytics.project_id 
    AND p.user_id = auth.uid()
  ));

CREATE POLICY "Users can manage their own project analytics"
  ON public.project_analytics FOR ALL
  USING (EXISTS (
    SELECT 1 FROM public.projects p 
    WHERE p.id = project_analytics.project_id 
    AND p.user_id = auth.uid()
  ));

-- Indexes for performance
CREATE INDEX idx_project_versions_project_id ON public.project_versions(project_id);
CREATE INDEX idx_project_versions_created_at ON public.project_versions(created_at DESC);
CREATE INDEX idx_project_health_project_id ON public.project_health_status(project_id);
CREATE INDEX idx_project_analytics_project_date ON public.project_analytics(project_id, date DESC);

-- Trigger to update timestamps
CREATE TRIGGER update_project_health_updated_at
  BEFORE UPDATE ON public.project_health_status
  FOR EACH ROW
  EXECUTE FUNCTION public.update_updated_at_column();