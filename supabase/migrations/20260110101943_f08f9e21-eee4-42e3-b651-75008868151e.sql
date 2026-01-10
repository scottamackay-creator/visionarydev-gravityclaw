-- Add project_context column to projects table for storing text context
ALTER TABLE public.projects 
ADD COLUMN IF NOT EXISTS project_context TEXT;

-- Create project_assets table for uploaded context files
CREATE TABLE public.project_assets (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  project_id UUID NOT NULL REFERENCES public.projects(id) ON DELETE CASCADE,
  file_name TEXT NOT NULL,
  file_type TEXT NOT NULL,
  file_url TEXT NOT NULL,
  file_size INTEGER,
  description TEXT,
  created_at TIMESTAMPTZ DEFAULT now()
);

-- Enable RLS on project_assets
ALTER TABLE public.project_assets ENABLE ROW LEVEL SECURITY;

-- Users can view their own project assets
CREATE POLICY "Users can view own project assets" ON public.project_assets
  FOR SELECT USING (
    project_id IN (SELECT id FROM public.projects WHERE user_id = auth.uid())
  );

-- Users can insert assets to their own projects
CREATE POLICY "Users can insert own project assets" ON public.project_assets
  FOR INSERT WITH CHECK (
    project_id IN (SELECT id FROM public.projects WHERE user_id = auth.uid())
  );

-- Users can delete their own project assets
CREATE POLICY "Users can delete own project assets" ON public.project_assets
  FOR DELETE USING (
    project_id IN (SELECT id FROM public.projects WHERE user_id = auth.uid())
  );

-- Create storage bucket for project assets
INSERT INTO storage.buckets (id, name, public)
VALUES ('project-assets', 'project-assets', true)
ON CONFLICT (id) DO NOTHING;

-- Storage policies for project assets bucket
CREATE POLICY "Authenticated users can upload project assets"
ON storage.objects FOR INSERT
WITH CHECK (
  bucket_id = 'project-assets' AND
  auth.role() = 'authenticated'
);

CREATE POLICY "Anyone can view project assets"
ON storage.objects FOR SELECT
USING (bucket_id = 'project-assets');

CREATE POLICY "Users can delete own project assets from storage"
ON storage.objects FOR DELETE
USING (
  bucket_id = 'project-assets' AND
  auth.role() = 'authenticated'
);