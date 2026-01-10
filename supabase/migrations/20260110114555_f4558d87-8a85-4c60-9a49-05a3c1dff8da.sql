-- Add skill level tracking to profiles
ALTER TABLE public.profiles 
ADD COLUMN IF NOT EXISTS skill_level text DEFAULT 'tutorial',
ADD COLUMN IF NOT EXISTS tutorials_completed text[] DEFAULT '{}',
ADD COLUMN IF NOT EXISTS projects_completed integer DEFAULT 0,
ADD COLUMN IF NOT EXISTS badges text[] DEFAULT '{}';

-- Create tutorial_progress table for tracking active tutorials
CREATE TABLE IF NOT EXISTS public.tutorial_progress (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  project_id UUID REFERENCES public.projects(id) ON DELETE CASCADE,
  tutorial_type text NOT NULL, -- 'portfolio', 'blog', 'saas'
  current_step integer NOT NULL DEFAULT 1,
  total_steps integer NOT NULL,
  completed boolean NOT NULL DEFAULT false,
  started_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  completed_at TIMESTAMP WITH TIME ZONE,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Enable RLS on tutorial_progress
ALTER TABLE public.tutorial_progress ENABLE ROW LEVEL SECURITY;

-- RLS policies for tutorial_progress
CREATE POLICY "Users can view their own tutorial progress"
ON public.tutorial_progress
FOR SELECT
USING (auth.uid() = user_id);

CREATE POLICY "Users can create their own tutorial progress"
ON public.tutorial_progress
FOR INSERT
WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update their own tutorial progress"
ON public.tutorial_progress
FOR UPDATE
USING (auth.uid() = user_id);

CREATE POLICY "Users can delete their own tutorial progress"
ON public.tutorial_progress
FOR DELETE
USING (auth.uid() = user_id);

-- Create index for faster queries
CREATE INDEX IF NOT EXISTS idx_tutorial_progress_user_id ON public.tutorial_progress(user_id);
CREATE INDEX IF NOT EXISTS idx_tutorial_progress_project_id ON public.tutorial_progress(project_id);

-- Trigger for updating updated_at
CREATE TRIGGER update_tutorial_progress_updated_at
BEFORE UPDATE ON public.tutorial_progress
FOR EACH ROW
EXECUTE FUNCTION public.update_updated_at_column();