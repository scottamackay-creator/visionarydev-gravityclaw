-- =============================================
-- PHASE 1: Admin Empire Builder Database Schema
-- =============================================

-- Create enum for admin project types
DO $$ BEGIN
  CREATE TYPE public.admin_project_type AS ENUM ('site', 'component', 'experiment', 'template', 'campaign');
EXCEPTION
  WHEN duplicate_object THEN null;
END $$;

-- Create enum for admin project status
DO $$ BEGIN
  CREATE TYPE public.admin_project_status AS ENUM ('draft', 'building', 'review', 'live', 'archived');
EXCEPTION
  WHEN duplicate_object THEN null;
END $$;

-- Create enum for deploy targets
DO $$ BEGIN
  CREATE TYPE public.deploy_target AS ENUM ('r2', 'supabase_storage', 'self_host', 'custom_domain');
EXCEPTION
  WHEN duplicate_object THEN null;
END $$;

-- =============================================
-- Admin Projects Table
-- =============================================
CREATE TABLE IF NOT EXISTS public.admin_projects (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  admin_id UUID NOT NULL,
  title TEXT NOT NULL,
  description TEXT,
  
  -- Content
  html_content TEXT DEFAULT '',
  css_content TEXT DEFAULT '',
  js_content TEXT DEFAULT '',
  
  -- Publishing
  is_published BOOLEAN DEFAULT false,
  published_url TEXT,
  custom_domain TEXT,
  deploy_target public.deploy_target DEFAULT 'r2',
  
  -- Project metadata
  project_type public.admin_project_type DEFAULT 'site',
  status public.admin_project_status DEFAULT 'draft',
  
  -- Chat integration
  chat_session_id UUID,
  
  -- Thumbnail preview
  thumbnail_url TEXT,
  
  -- Health tracking
  health_score INTEGER DEFAULT 100,
  last_health_check TIMESTAMPTZ,
  
  -- Timestamps
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- =============================================
-- Admin Project Files Table (for multi-file projects)
-- =============================================
CREATE TABLE IF NOT EXISTS public.admin_project_files (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  project_id UUID NOT NULL REFERENCES public.admin_projects(id) ON DELETE CASCADE,
  file_path TEXT NOT NULL,
  file_name TEXT NOT NULL,
  file_type TEXT NOT NULL DEFAULT 'text',
  content TEXT DEFAULT '',
  is_entry_point BOOLEAN DEFAULT false,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE(project_id, file_path)
);

-- =============================================
-- Admin Project Versions (for rollback)
-- =============================================
CREATE TABLE IF NOT EXISTS public.admin_project_versions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  project_id UUID NOT NULL REFERENCES public.admin_projects(id) ON DELETE CASCADE,
  version_number INTEGER NOT NULL,
  version_name TEXT,
  html_content TEXT,
  css_content TEXT,
  js_content TEXT,
  description TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- =============================================
-- Enable Row Level Security
-- =============================================
ALTER TABLE public.admin_projects ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.admin_project_files ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.admin_project_versions ENABLE ROW LEVEL SECURITY;

-- =============================================
-- RLS Policies - Admin Only Access
-- =============================================

-- Admin Projects: Only admins can access
CREATE POLICY "Admins can view all admin projects"
ON public.admin_projects FOR SELECT
TO authenticated
USING (public.has_role(auth.uid(), 'admin'));

CREATE POLICY "Admins can create admin projects"
ON public.admin_projects FOR INSERT
TO authenticated
WITH CHECK (public.has_role(auth.uid(), 'admin') AND admin_id = auth.uid());

CREATE POLICY "Admins can update their admin projects"
ON public.admin_projects FOR UPDATE
TO authenticated
USING (public.has_role(auth.uid(), 'admin') AND admin_id = auth.uid());

CREATE POLICY "Admins can delete their admin projects"
ON public.admin_projects FOR DELETE
TO authenticated
USING (public.has_role(auth.uid(), 'admin') AND admin_id = auth.uid());

-- Admin Project Files: Only admins can access
CREATE POLICY "Admins can view admin project files"
ON public.admin_project_files FOR SELECT
TO authenticated
USING (
  EXISTS (
    SELECT 1 FROM public.admin_projects
    WHERE id = admin_project_files.project_id
    AND public.has_role(auth.uid(), 'admin')
  )
);

CREATE POLICY "Admins can create admin project files"
ON public.admin_project_files FOR INSERT
TO authenticated
WITH CHECK (
  EXISTS (
    SELECT 1 FROM public.admin_projects
    WHERE id = admin_project_files.project_id
    AND admin_id = auth.uid()
    AND public.has_role(auth.uid(), 'admin')
  )
);

CREATE POLICY "Admins can update admin project files"
ON public.admin_project_files FOR UPDATE
TO authenticated
USING (
  EXISTS (
    SELECT 1 FROM public.admin_projects
    WHERE id = admin_project_files.project_id
    AND admin_id = auth.uid()
    AND public.has_role(auth.uid(), 'admin')
  )
);

CREATE POLICY "Admins can delete admin project files"
ON public.admin_project_files FOR DELETE
TO authenticated
USING (
  EXISTS (
    SELECT 1 FROM public.admin_projects
    WHERE id = admin_project_files.project_id
    AND admin_id = auth.uid()
    AND public.has_role(auth.uid(), 'admin')
  )
);

-- Admin Project Versions: Only admins can access
CREATE POLICY "Admins can view admin project versions"
ON public.admin_project_versions FOR SELECT
TO authenticated
USING (
  EXISTS (
    SELECT 1 FROM public.admin_projects
    WHERE id = admin_project_versions.project_id
    AND public.has_role(auth.uid(), 'admin')
  )
);

CREATE POLICY "Admins can create admin project versions"
ON public.admin_project_versions FOR INSERT
TO authenticated
WITH CHECK (
  EXISTS (
    SELECT 1 FROM public.admin_projects
    WHERE id = admin_project_versions.project_id
    AND admin_id = auth.uid()
    AND public.has_role(auth.uid(), 'admin')
  )
);

-- =============================================
-- Indexes for Performance
-- =============================================
CREATE INDEX IF NOT EXISTS idx_admin_projects_admin_id ON public.admin_projects(admin_id);
CREATE INDEX IF NOT EXISTS idx_admin_projects_status ON public.admin_projects(status);
CREATE INDEX IF NOT EXISTS idx_admin_projects_type ON public.admin_projects(project_type);
CREATE INDEX IF NOT EXISTS idx_admin_project_files_project_id ON public.admin_project_files(project_id);
CREATE INDEX IF NOT EXISTS idx_admin_project_versions_project_id ON public.admin_project_versions(project_id);

-- =============================================
-- Trigger for updated_at
-- =============================================
CREATE OR REPLACE TRIGGER update_admin_projects_updated_at
BEFORE UPDATE ON public.admin_projects
FOR EACH ROW
EXECUTE FUNCTION public.update_updated_at_column();

CREATE OR REPLACE TRIGGER update_admin_project_files_updated_at
BEFORE UPDATE ON public.admin_project_files
FOR EACH ROW
EXECUTE FUNCTION public.update_updated_at_column();

-- =============================================
-- Enable Realtime for admin projects
-- =============================================
ALTER PUBLICATION supabase_realtime ADD TABLE public.admin_projects;
ALTER PUBLICATION supabase_realtime ADD TABLE public.admin_project_files;