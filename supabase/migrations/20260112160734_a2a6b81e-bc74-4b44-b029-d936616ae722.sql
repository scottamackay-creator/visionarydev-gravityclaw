-- Create app role enum if not exists
DO $$ BEGIN
  CREATE TYPE public.app_role AS ENUM ('admin', 'moderator', 'user');
EXCEPTION
  WHEN duplicate_object THEN null;
END $$;

-- Create entry type enum for memory entries
CREATE TYPE public.memory_entry_type AS ENUM ('observation', 'decision', 'user_feedback', 'milestone', 'issue', 'idea', 'design_choice', 'rejection');

-- Create grok_project_memory table - Grok's private notebook per project
CREATE TABLE public.grok_project_memory (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  project_id UUID NOT NULL REFERENCES public.projects(id) ON DELETE CASCADE,
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  
  -- Project trajectory & vision
  project_vision TEXT,
  current_phase TEXT DEFAULT 'initial',
  key_decisions JSONB DEFAULT '[]'::jsonb,
  
  -- Design memory
  established_styles JSONB DEFAULT '{}'::jsonb,
  component_inventory JSONB DEFAULT '[]'::jsonb,
  rejected_approaches JSONB DEFAULT '[]'::jsonb,
  
  -- User preferences for THIS project
  feedback_patterns JSONB DEFAULT '{}'::jsonb,
  communication_notes TEXT,
  
  -- Trajectory tracking
  milestones JSONB DEFAULT '[]'::jsonb,
  next_steps TEXT[] DEFAULT ARRAY[]::TEXT[],
  blockers TEXT[] DEFAULT ARRAY[]::TEXT[],
  
  -- Compressed history
  conversation_summary TEXT,
  last_summarized_at TIMESTAMPTZ,
  total_message_count INTEGER DEFAULT 0,
  
  created_at TIMESTAMPTZ DEFAULT now(),
  updated_at TIMESTAMPTZ DEFAULT now(),
  
  UNIQUE(project_id)
);

-- Create grok_memory_entries table - Grok's working log
CREATE TABLE public.grok_memory_entries (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  project_id UUID NOT NULL REFERENCES public.projects(id) ON DELETE CASCADE,
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  
  entry_type memory_entry_type NOT NULL,
  content TEXT NOT NULL,
  importance INTEGER DEFAULT 5 CHECK (importance >= 1 AND importance <= 10),
  metadata JSONB DEFAULT '{}'::jsonb,
  
  created_at TIMESTAMPTZ DEFAULT now()
);

-- Create indexes for fast lookups
CREATE INDEX idx_grok_memory_project ON public.grok_project_memory(project_id);
CREATE INDEX idx_grok_memory_user ON public.grok_project_memory(user_id);
CREATE INDEX idx_memory_entries_project_time ON public.grok_memory_entries(project_id, created_at DESC);
CREATE INDEX idx_memory_entries_user ON public.grok_memory_entries(user_id);
CREATE INDEX idx_memory_entries_type ON public.grok_memory_entries(entry_type);

-- Enable RLS
ALTER TABLE public.grok_project_memory ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.grok_memory_entries ENABLE ROW LEVEL SECURITY;

-- RLS Policies for grok_project_memory
CREATE POLICY "Users can view their own project memory"
ON public.grok_project_memory
FOR SELECT
USING (auth.uid() = user_id);

CREATE POLICY "Users can create memory for their projects"
ON public.grok_project_memory
FOR INSERT
WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update their own project memory"
ON public.grok_project_memory
FOR UPDATE
USING (auth.uid() = user_id);

CREATE POLICY "Users can delete their own project memory"
ON public.grok_project_memory
FOR DELETE
USING (auth.uid() = user_id);

-- RLS Policies for grok_memory_entries
CREATE POLICY "Users can view their own memory entries"
ON public.grok_memory_entries
FOR SELECT
USING (auth.uid() = user_id);

CREATE POLICY "Users can create their own memory entries"
ON public.grok_memory_entries
FOR INSERT
WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update their own memory entries"
ON public.grok_memory_entries
FOR UPDATE
USING (auth.uid() = user_id);

CREATE POLICY "Users can delete their own memory entries"
ON public.grok_memory_entries
FOR DELETE
USING (auth.uid() = user_id);

-- Create trigger for updating updated_at
CREATE TRIGGER update_grok_project_memory_updated_at
BEFORE UPDATE ON public.grok_project_memory
FOR EACH ROW
EXECUTE FUNCTION public.update_updated_at_column();

-- Enhance user_grok_profiles for cross-project learning
ALTER TABLE public.user_grok_profiles 
ADD COLUMN IF NOT EXISTS successful_patterns JSONB DEFAULT '{}'::jsonb,
ADD COLUMN IF NOT EXISTS common_feedback JSONB DEFAULT '{}'::jsonb,
ADD COLUMN IF NOT EXISTS project_count INTEGER DEFAULT 0,
ADD COLUMN IF NOT EXISTS total_successful_completions INTEGER DEFAULT 0;