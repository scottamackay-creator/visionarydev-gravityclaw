-- Add new columns to projects table for Grok AI Builder integration
ALTER TABLE public.projects ADD COLUMN IF NOT EXISTS html_content TEXT;
ALTER TABLE public.projects ADD COLUMN IF NOT EXISTS css_content TEXT;
ALTER TABLE public.projects ADD COLUMN IF NOT EXISTS js_content TEXT;
ALTER TABLE public.projects ADD COLUMN IF NOT EXISTS published_url TEXT;
ALTER TABLE public.projects ADD COLUMN IF NOT EXISTS is_published BOOLEAN DEFAULT FALSE;
ALTER TABLE public.projects ADD COLUMN IF NOT EXISTS published_at TIMESTAMPTZ;
ALTER TABLE public.projects ADD COLUMN IF NOT EXISTS chat_session_id UUID REFERENCES public.chat_sessions(id) ON DELETE SET NULL;

-- Create storage bucket for published projects
INSERT INTO storage.buckets (id, name, public) 
VALUES ('published-projects', 'published-projects', true)
ON CONFLICT (id) DO NOTHING;

-- Storage policies for published-projects bucket
CREATE POLICY "Published projects are publicly accessible" 
ON storage.objects 
FOR SELECT 
USING (bucket_id = 'published-projects');

CREATE POLICY "Users can upload to their own published project folder" 
ON storage.objects 
FOR INSERT 
WITH CHECK (
  bucket_id = 'published-projects' 
  AND auth.uid()::text = (storage.foldername(name))[1]
);

CREATE POLICY "Users can update their own published project files" 
ON storage.objects 
FOR UPDATE 
USING (
  bucket_id = 'published-projects' 
  AND auth.uid()::text = (storage.foldername(name))[1]
);

CREATE POLICY "Users can delete their own published project files" 
ON storage.objects 
FOR DELETE 
USING (
  bucket_id = 'published-projects' 
  AND auth.uid()::text = (storage.foldername(name))[1]
);