-- Command history for undo/redo
CREATE TABLE public.command_history (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  project_id UUID REFERENCES public.projects(id) ON DELETE CASCADE,
  user_id UUID NOT NULL,
  command TEXT NOT NULL,
  command_type TEXT NOT NULL,
  before_state JSONB,
  after_state JSONB,
  description TEXT,
  executed_at TIMESTAMPTZ DEFAULT now()
);

-- Enable RLS
ALTER TABLE public.command_history ENABLE ROW LEVEL SECURITY;

-- Users can only access their own command history
CREATE POLICY "Users can view own command history" ON public.command_history
  FOR SELECT USING (auth.uid() = user_id);

CREATE POLICY "Users can insert own command history" ON public.command_history
  FOR INSERT WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can delete own command history" ON public.command_history
  FOR DELETE USING (auth.uid() = user_id);

-- Component library (public, curated)
CREATE TABLE public.component_library (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name TEXT NOT NULL,
  category TEXT NOT NULL,
  description TEXT,
  html_template TEXT NOT NULL,
  css_template TEXT,
  js_template TEXT,
  preview_image TEXT,
  tags TEXT[],
  usage_count INTEGER DEFAULT 0,
  is_featured BOOLEAN DEFAULT false,
  created_at TIMESTAMPTZ DEFAULT now()
);

-- Enable RLS (public read, admin write)
ALTER TABLE public.component_library ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Anyone can view component library" ON public.component_library
  FOR SELECT USING (true);

-- User command preferences
CREATE TABLE public.user_command_prefs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL UNIQUE,
  favorite_commands TEXT[] DEFAULT '{}',
  recent_commands JSONB DEFAULT '[]',
  custom_aliases JSONB DEFAULT '{}',
  updated_at TIMESTAMPTZ DEFAULT now()
);

-- Enable RLS
ALTER TABLE public.user_command_prefs ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view own prefs" ON public.user_command_prefs
  FOR SELECT USING (auth.uid() = user_id);

CREATE POLICY "Users can insert own prefs" ON public.user_command_prefs
  FOR INSERT WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update own prefs" ON public.user_command_prefs
  FOR UPDATE USING (auth.uid() = user_id);

-- Index for faster lookups
CREATE INDEX idx_command_history_project ON public.command_history(project_id, executed_at DESC);
CREATE INDEX idx_command_history_user ON public.command_history(user_id, executed_at DESC);
CREATE INDEX idx_component_library_category ON public.component_library(category);
CREATE INDEX idx_component_library_tags ON public.component_library USING GIN(tags);