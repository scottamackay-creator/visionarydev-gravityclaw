-- Create live_edit_sessions table
CREATE TABLE public.live_edit_sessions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  project_id UUID NOT NULL REFERENCES public.projects(id) ON DELETE CASCADE,
  user_id UUID NOT NULL,
  token_hash TEXT NOT NULL,
  ip_address TEXT,
  user_agent TEXT,
  domain TEXT,
  started_at TIMESTAMPTZ DEFAULT NOW(),
  expires_at TIMESTAMPTZ NOT NULL,
  is_active BOOLEAN DEFAULT TRUE,
  changes_count INTEGER DEFAULT 0,
  last_activity TIMESTAMPTZ DEFAULT NOW()
);

-- Create live_edit_changes table
CREATE TABLE public.live_edit_changes (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  session_id UUID REFERENCES public.live_edit_sessions(id) ON DELETE CASCADE,
  project_id UUID NOT NULL REFERENCES public.projects(id) ON DELETE CASCADE,
  user_id UUID NOT NULL,
  change_type TEXT NOT NULL,
  before_content JSONB,
  after_content JSONB,
  grok_prompt TEXT,
  grok_response TEXT,
  deployed_at TIMESTAMPTZ,
  status TEXT DEFAULT 'pending',
  error_message TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Enable RLS
ALTER TABLE public.live_edit_sessions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.live_edit_changes ENABLE ROW LEVEL SECURITY;

-- RLS policies for live_edit_sessions
CREATE POLICY "Users can view their own sessions"
ON public.live_edit_sessions FOR SELECT
USING (auth.uid() = user_id);

CREATE POLICY "Users can create their own sessions"
ON public.live_edit_sessions FOR INSERT
WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update their own sessions"
ON public.live_edit_sessions FOR UPDATE
USING (auth.uid() = user_id);

CREATE POLICY "Users can delete their own sessions"
ON public.live_edit_sessions FOR DELETE
USING (auth.uid() = user_id);

-- RLS policies for live_edit_changes
CREATE POLICY "Users can view their own changes"
ON public.live_edit_changes FOR SELECT
USING (auth.uid() = user_id);

CREATE POLICY "Users can create their own changes"
ON public.live_edit_changes FOR INSERT
WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update their own changes"
ON public.live_edit_changes FOR UPDATE
USING (auth.uid() = user_id);

-- Create indexes for performance
CREATE INDEX idx_live_edit_sessions_project ON public.live_edit_sessions(project_id);
CREATE INDEX idx_live_edit_sessions_user ON public.live_edit_sessions(user_id);
CREATE INDEX idx_live_edit_sessions_active ON public.live_edit_sessions(is_active, expires_at);
CREATE INDEX idx_live_edit_changes_session ON public.live_edit_changes(session_id);
CREATE INDEX idx_live_edit_changes_project ON public.live_edit_changes(project_id);