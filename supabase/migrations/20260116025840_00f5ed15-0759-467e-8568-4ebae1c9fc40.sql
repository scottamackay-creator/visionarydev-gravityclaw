-- Phase 6: Session Replays table
CREATE TABLE IF NOT EXISTS public.session_replays (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE,
  project_id UUID REFERENCES public.projects(id) ON DELETE CASCADE,
  events JSONB NOT NULL DEFAULT '[]',
  console_logs JSONB DEFAULT '[]',
  network_requests JSONB DEFAULT '[]',
  errors JSONB DEFAULT '[]',
  metadata JSONB DEFAULT '{}',
  duration_ms INTEGER DEFAULT 0,
  created_at TIMESTAMPTZ DEFAULT now(),
  ended_at TIMESTAMPTZ
);

-- Enable RLS
ALTER TABLE public.session_replays ENABLE ROW LEVEL SECURITY;

-- Policies for session_replays
CREATE POLICY "Users can view their own session replays"
ON public.session_replays FOR SELECT
USING (auth.uid() = user_id);

CREATE POLICY "Users can create their own session replays"
ON public.session_replays FOR INSERT
WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update their own session replays"
ON public.session_replays FOR UPDATE
USING (auth.uid() = user_id);

-- Phase 7: Project Migrations table
CREATE TABLE IF NOT EXISTS public.project_migrations (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  project_id UUID REFERENCES public.projects(id) ON DELETE CASCADE,
  user_id UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  name TEXT NOT NULL,
  description TEXT,
  sql_up TEXT NOT NULL,
  sql_down TEXT,
  status TEXT DEFAULT 'pending' CHECK (status IN ('pending', 'applied', 'failed', 'rolled_back')),
  applied_at TIMESTAMPTZ,
  rolled_back_at TIMESTAMPTZ,
  error_message TEXT,
  created_at TIMESTAMPTZ DEFAULT now(),
  version_number INTEGER DEFAULT 1
);

-- Enable RLS
ALTER TABLE public.project_migrations ENABLE ROW LEVEL SECURITY;

-- Policies for project_migrations
CREATE POLICY "Users can view their project migrations"
ON public.project_migrations FOR SELECT
USING (
  EXISTS (
    SELECT 1 FROM public.projects
    WHERE projects.id = project_migrations.project_id
    AND projects.user_id = auth.uid()
  )
);

CREATE POLICY "Users can create migrations for their projects"
ON public.project_migrations FOR INSERT
WITH CHECK (
  EXISTS (
    SELECT 1 FROM public.projects
    WHERE projects.id = project_migrations.project_id
    AND projects.user_id = auth.uid()
  )
);

CREATE POLICY "Users can update their project migrations"
ON public.project_migrations FOR UPDATE
USING (
  EXISTS (
    SELECT 1 FROM public.projects
    WHERE projects.id = project_migrations.project_id
    AND projects.user_id = auth.uid()
  )
);

-- Grok Tool Calls tracking table
CREATE TABLE IF NOT EXISTS public.grok_tool_calls (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  session_id UUID REFERENCES public.chat_sessions(id) ON DELETE CASCADE,
  user_id UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  project_id UUID REFERENCES public.projects(id) ON DELETE SET NULL,
  tool_name TEXT NOT NULL,
  tool_input JSONB DEFAULT '{}',
  tool_output JSONB DEFAULT '{}',
  status TEXT DEFAULT 'pending' CHECK (status IN ('pending', 'running', 'completed', 'failed')),
  error_message TEXT,
  duration_ms INTEGER,
  created_at TIMESTAMPTZ DEFAULT now(),
  completed_at TIMESTAMPTZ
);

-- Enable RLS
ALTER TABLE public.grok_tool_calls ENABLE ROW LEVEL SECURITY;

-- Policies for grok_tool_calls
CREATE POLICY "Users can view their tool calls"
ON public.grok_tool_calls FOR SELECT
USING (auth.uid() = user_id);

CREATE POLICY "Users can create tool calls"
ON public.grok_tool_calls FOR INSERT
WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update their tool calls"
ON public.grok_tool_calls FOR UPDATE
USING (auth.uid() = user_id);

-- Add git-like versioning columns to project_versions if not exists
DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'project_versions' AND column_name = 'branch') THEN
    ALTER TABLE public.project_versions ADD COLUMN branch TEXT DEFAULT 'main';
  END IF;
  IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'project_versions' AND column_name = 'parent_version_id') THEN
    ALTER TABLE public.project_versions ADD COLUMN parent_version_id UUID REFERENCES public.project_versions(id);
  END IF;
  IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'project_versions' AND column_name = 'commit_message') THEN
    ALTER TABLE public.project_versions ADD COLUMN commit_message TEXT;
  END IF;
  IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'project_versions' AND column_name = 'commit_hash') THEN
    ALTER TABLE public.project_versions ADD COLUMN commit_hash TEXT;
  END IF;
END $$;

-- Indexes for performance
CREATE INDEX IF NOT EXISTS idx_session_replays_user_id ON public.session_replays(user_id);
CREATE INDEX IF NOT EXISTS idx_session_replays_project_id ON public.session_replays(project_id);
CREATE INDEX IF NOT EXISTS idx_project_migrations_project_id ON public.project_migrations(project_id);
CREATE INDEX IF NOT EXISTS idx_grok_tool_calls_session_id ON public.grok_tool_calls(session_id);
CREATE INDEX IF NOT EXISTS idx_grok_tool_calls_project_id ON public.grok_tool_calls(project_id);