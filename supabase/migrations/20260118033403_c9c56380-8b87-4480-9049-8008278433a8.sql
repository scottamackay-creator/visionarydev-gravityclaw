-- Create project_showcases table for detailed showcase data
CREATE TABLE IF NOT EXISTS public.project_showcases (
  id uuid NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  project_id uuid NOT NULL REFERENCES public.projects(id) ON DELETE CASCADE,
  user_id uuid NOT NULL,
  tier text NOT NULL CHECK (tier IN ('elite', 'exceptional', 'excellent', 'quality')),
  score numeric NOT NULL,
  category text,
  tags text[] DEFAULT '{}',
  preview_image_url text,
  builder_display_name text,
  show_builder_name boolean DEFAULT true,
  upvotes integer DEFAULT 0,
  view_count integer DEFAULT 0,
  is_featured boolean DEFAULT false,
  featured_at timestamp with time zone,
  created_at timestamp with time zone NOT NULL DEFAULT now(),
  updated_at timestamp with time zone NOT NULL DEFAULT now(),
  UNIQUE(project_id)
);

-- Enable RLS
ALTER TABLE public.project_showcases ENABLE ROW LEVEL SECURITY;

-- Drop existing policies if they exist
DROP POLICY IF EXISTS "Users can manage their own showcases" ON public.project_showcases;
DROP POLICY IF EXISTS "Public can view showcases" ON public.project_showcases;

-- Policies for project_showcases
CREATE POLICY "Users can manage their own showcases"
ON public.project_showcases
FOR ALL
USING (auth.uid() = user_id)
WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Public can view showcases"
ON public.project_showcases
FOR SELECT
USING (true);

-- Create builder leaderboard view with correct column name
CREATE OR REPLACE VIEW public.builder_leaderboard AS
SELECT 
  ps.user_id,
  p.display_name as builder_name,
  p.avatar_url,
  COUNT(ps.id) as showcase_count,
  ROUND(AVG(ps.score), 1) as avg_score,
  SUM(ps.upvotes) as total_upvotes,
  SUM(ps.view_count) as total_views,
  MAX(ps.created_at) as last_showcase_at
FROM public.project_showcases ps
LEFT JOIN public.profiles p ON ps.user_id = p.user_id
GROUP BY ps.user_id, p.display_name, p.avatar_url
ORDER BY avg_score DESC, showcase_count DESC;

-- Create indexes for performance
CREATE INDEX IF NOT EXISTS idx_project_showcases_tier ON public.project_showcases(tier);
CREATE INDEX IF NOT EXISTS idx_project_showcases_score ON public.project_showcases(score DESC);
CREATE INDEX IF NOT EXISTS idx_project_showcases_featured ON public.project_showcases(is_featured) WHERE is_featured = true;

-- Function to update showcase timestamp
CREATE OR REPLACE FUNCTION public.update_showcase_updated_at()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Drop trigger if exists and recreate
DROP TRIGGER IF EXISTS update_project_showcases_updated_at ON public.project_showcases;
CREATE TRIGGER update_project_showcases_updated_at
BEFORE UPDATE ON public.project_showcases
FOR EACH ROW
EXECUTE FUNCTION public.update_showcase_updated_at();

-- Enable realtime for showcases (will not error if already added)
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_publication_tables 
    WHERE pubname = 'supabase_realtime' 
    AND schemaname = 'public' 
    AND tablename = 'project_showcases'
  ) THEN
    ALTER PUBLICATION supabase_realtime ADD TABLE public.project_showcases;
  END IF;
END $$;