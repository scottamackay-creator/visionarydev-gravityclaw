-- Phase 1: Foundation Tables for Full Platform

-- 1. Project Files - Real file storage with path structure
CREATE TABLE public.project_files (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  project_id UUID NOT NULL REFERENCES public.projects(id) ON DELETE CASCADE,
  file_path TEXT NOT NULL,
  file_name TEXT NOT NULL,
  file_type TEXT NOT NULL DEFAULT 'file',
  content TEXT,
  size_bytes INTEGER DEFAULT 0,
  is_directory BOOLEAN DEFAULT false,
  parent_path TEXT,
  created_at TIMESTAMPTZ DEFAULT now(),
  updated_at TIMESTAMPTZ DEFAULT now(),
  UNIQUE(project_id, file_path)
);

-- 2. Project Secrets - Per-project environment variables
CREATE TABLE public.project_secrets (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  project_id UUID NOT NULL REFERENCES public.projects(id) ON DELETE CASCADE,
  key TEXT NOT NULL,
  encrypted_value TEXT NOT NULL,
  description TEXT,
  created_at TIMESTAMPTZ DEFAULT now(),
  updated_at TIMESTAMPTZ DEFAULT now(),
  UNIQUE(project_id, key)
);

-- 3. Project Domains - Custom domain configuration
CREATE TABLE public.project_domains (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  project_id UUID NOT NULL REFERENCES public.projects(id) ON DELETE CASCADE,
  domain TEXT NOT NULL UNIQUE,
  verified BOOLEAN DEFAULT false,
  verification_token TEXT,
  ssl_status TEXT DEFAULT 'pending',
  is_primary BOOLEAN DEFAULT false,
  dns_configured BOOLEAN DEFAULT false,
  created_at TIMESTAMPTZ DEFAULT now(),
  updated_at TIMESTAMPTZ DEFAULT now()
);

-- 4. GitHub Connections - Repository integration
CREATE TABLE public.github_connections (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  project_id UUID NOT NULL REFERENCES public.projects(id) ON DELETE CASCADE,
  user_id UUID NOT NULL,
  repo_owner TEXT NOT NULL,
  repo_name TEXT NOT NULL,
  branch TEXT DEFAULT 'main',
  last_sync_at TIMESTAMPTZ,
  sync_status TEXT DEFAULT 'disconnected',
  last_commit_sha TEXT,
  auto_sync BOOLEAN DEFAULT true,
  created_at TIMESTAMPTZ DEFAULT now(),
  updated_at TIMESTAMPTZ DEFAULT now(),
  UNIQUE(project_id)
);

-- 5. Workspaces - Team collaboration
CREATE TABLE public.workspaces (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name TEXT NOT NULL,
  slug TEXT NOT NULL UNIQUE,
  owner_id UUID NOT NULL,
  description TEXT,
  avatar_url TEXT,
  settings JSONB DEFAULT '{}',
  created_at TIMESTAMPTZ DEFAULT now(),
  updated_at TIMESTAMPTZ DEFAULT now()
);

-- 6. Workspace Members - Team members with roles
CREATE TABLE public.workspace_members (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  workspace_id UUID NOT NULL REFERENCES public.workspaces(id) ON DELETE CASCADE,
  user_id UUID NOT NULL,
  role TEXT DEFAULT 'member' CHECK (role IN ('owner', 'admin', 'editor', 'viewer')),
  invited_by UUID,
  invited_at TIMESTAMPTZ DEFAULT now(),
  accepted_at TIMESTAMPTZ,
  UNIQUE(workspace_id, user_id)
);

-- 7. Build Logs - Deployment pipeline logs
CREATE TABLE public.build_logs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  project_id UUID NOT NULL REFERENCES public.projects(id) ON DELETE CASCADE,
  build_number INTEGER NOT NULL,
  status TEXT DEFAULT 'pending' CHECK (status IN ('pending', 'building', 'success', 'failed')),
  started_at TIMESTAMPTZ DEFAULT now(),
  completed_at TIMESTAMPTZ,
  logs TEXT[],
  error_message TEXT,
  artifacts JSONB,
  triggered_by UUID,
  trigger_type TEXT DEFAULT 'manual'
);

-- Enable RLS on all new tables
ALTER TABLE public.project_files ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.project_secrets ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.project_domains ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.github_connections ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.workspaces ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.workspace_members ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.build_logs ENABLE ROW LEVEL SECURITY;

-- RLS Policies for project_files
CREATE POLICY "Users can view their project files" ON public.project_files
  FOR SELECT USING (
    EXISTS (SELECT 1 FROM public.projects WHERE id = project_id AND user_id = auth.uid())
  );

CREATE POLICY "Users can create files in their projects" ON public.project_files
  FOR INSERT WITH CHECK (
    EXISTS (SELECT 1 FROM public.projects WHERE id = project_id AND user_id = auth.uid())
  );

CREATE POLICY "Users can update their project files" ON public.project_files
  FOR UPDATE USING (
    EXISTS (SELECT 1 FROM public.projects WHERE id = project_id AND user_id = auth.uid())
  );

CREATE POLICY "Users can delete their project files" ON public.project_files
  FOR DELETE USING (
    EXISTS (SELECT 1 FROM public.projects WHERE id = project_id AND user_id = auth.uid())
  );

-- RLS Policies for project_secrets
CREATE POLICY "Users can view their project secrets" ON public.project_secrets
  FOR SELECT USING (
    EXISTS (SELECT 1 FROM public.projects WHERE id = project_id AND user_id = auth.uid())
  );

CREATE POLICY "Users can manage their project secrets" ON public.project_secrets
  FOR ALL USING (
    EXISTS (SELECT 1 FROM public.projects WHERE id = project_id AND user_id = auth.uid())
  );

-- RLS Policies for project_domains
CREATE POLICY "Users can view their project domains" ON public.project_domains
  FOR SELECT USING (
    EXISTS (SELECT 1 FROM public.projects WHERE id = project_id AND user_id = auth.uid())
  );

CREATE POLICY "Users can manage their project domains" ON public.project_domains
  FOR ALL USING (
    EXISTS (SELECT 1 FROM public.projects WHERE id = project_id AND user_id = auth.uid())
  );

-- RLS Policies for github_connections
CREATE POLICY "Users can view their github connections" ON public.github_connections
  FOR SELECT USING (user_id = auth.uid());

CREATE POLICY "Users can manage their github connections" ON public.github_connections
  FOR ALL USING (user_id = auth.uid());

-- RLS Policies for workspaces
CREATE POLICY "Users can view workspaces they own or are members of" ON public.workspaces
  FOR SELECT USING (
    owner_id = auth.uid() OR
    EXISTS (SELECT 1 FROM public.workspace_members WHERE workspace_id = id AND user_id = auth.uid())
  );

CREATE POLICY "Users can create workspaces" ON public.workspaces
  FOR INSERT WITH CHECK (owner_id = auth.uid());

CREATE POLICY "Owners can update their workspaces" ON public.workspaces
  FOR UPDATE USING (owner_id = auth.uid());

CREATE POLICY "Owners can delete their workspaces" ON public.workspaces
  FOR DELETE USING (owner_id = auth.uid());

-- RLS Policies for workspace_members
CREATE POLICY "Members can view their workspace membership" ON public.workspace_members
  FOR SELECT USING (
    user_id = auth.uid() OR
    EXISTS (SELECT 1 FROM public.workspaces WHERE id = workspace_id AND owner_id = auth.uid())
  );

CREATE POLICY "Workspace owners and admins can manage members" ON public.workspace_members
  FOR ALL USING (
    EXISTS (
      SELECT 1 FROM public.workspaces WHERE id = workspace_id AND owner_id = auth.uid()
    ) OR
    EXISTS (
      SELECT 1 FROM public.workspace_members wm 
      WHERE wm.workspace_id = workspace_id 
      AND wm.user_id = auth.uid() 
      AND wm.role IN ('owner', 'admin')
    )
  );

-- RLS Policies for build_logs
CREATE POLICY "Users can view their project build logs" ON public.build_logs
  FOR SELECT USING (
    EXISTS (SELECT 1 FROM public.projects WHERE id = project_id AND user_id = auth.uid())
  );

CREATE POLICY "Users can create build logs for their projects" ON public.build_logs
  FOR INSERT WITH CHECK (
    EXISTS (SELECT 1 FROM public.projects WHERE id = project_id AND user_id = auth.uid())
  );

-- Indexes for performance
CREATE INDEX idx_project_files_project ON public.project_files(project_id);
CREATE INDEX idx_project_files_path ON public.project_files(project_id, file_path);
CREATE INDEX idx_project_secrets_project ON public.project_secrets(project_id);
CREATE INDEX idx_project_domains_project ON public.project_domains(project_id);
CREATE INDEX idx_github_connections_project ON public.github_connections(project_id);
CREATE INDEX idx_workspace_members_workspace ON public.workspace_members(workspace_id);
CREATE INDEX idx_workspace_members_user ON public.workspace_members(user_id);
CREATE INDEX idx_build_logs_project ON public.build_logs(project_id);

-- Trigger for updating timestamps
CREATE TRIGGER update_project_files_updated_at
  BEFORE UPDATE ON public.project_files
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

CREATE TRIGGER update_project_secrets_updated_at
  BEFORE UPDATE ON public.project_secrets
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

CREATE TRIGGER update_project_domains_updated_at
  BEFORE UPDATE ON public.project_domains
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

CREATE TRIGGER update_github_connections_updated_at
  BEFORE UPDATE ON public.github_connections
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

CREATE TRIGGER update_workspaces_updated_at
  BEFORE UPDATE ON public.workspaces
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

-- Seed some starter templates
INSERT INTO public.templates (name, description, category, difficulty, is_featured, content) VALUES
('Modern Portfolio', 'A sleek, responsive portfolio with animations', 'Portfolios', 'Beginner', true, 
'{"elements":[{"id":"1","type":"heading","content":"Welcome to My Portfolio"},{"id":"2","type":"paragraph","content":"I create beautiful digital experiences."},{"id":"3","type":"button","content":"View My Work"}]}'::jsonb),
('E-commerce Landing', 'Product showcase with cart functionality', 'E-commerce', 'Intermediate', true,
'{"elements":[{"id":"1","type":"heading","content":"Shop Our Collection"},{"id":"2","type":"grid","content":"products"},{"id":"3","type":"button","content":"Add to Cart"}]}'::jsonb),
('AI Chat Interface', 'Ready-to-use AI chat component', 'AI Apps', 'Intermediate', true,
'{"elements":[{"id":"1","type":"heading","content":"AI Assistant"},{"id":"2","type":"container","content":"chat"},{"id":"3","type":"input","content":"Ask me anything..."}]}'::jsonb),
('Blog Template', 'Clean blog layout with categories', 'Blogs', 'Beginner', false,
'{"elements":[{"id":"1","type":"heading","content":"My Blog"},{"id":"2","type":"paragraph","content":"Thoughts and insights on technology."},{"id":"3","type":"grid","content":"posts"}]}'::jsonb),
('Dashboard UI', 'Admin dashboard with charts and tables', 'AI Apps', 'Advanced', true,
'{"elements":[{"id":"1","type":"heading","content":"Analytics Dashboard"},{"id":"2","type":"grid","content":"metrics"},{"id":"3","type":"container","content":"chart"}]}'::jsonb),
('Landing Page', 'High-converting landing page template', 'Portfolios', 'Beginner', false,
'{"elements":[{"id":"1","type":"heading","content":"Launch Your Idea"},{"id":"2","type":"paragraph","content":"Build, deploy, and scale in minutes."},{"id":"3","type":"button","content":"Get Started Free"}]}'::jsonb)
ON CONFLICT DO NOTHING;