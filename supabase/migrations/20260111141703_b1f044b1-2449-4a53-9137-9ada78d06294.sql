-- Admin Content Creation Empire Tables

-- Admin's personal template collection
CREATE TABLE IF NOT EXISTS public.admin_templates (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  admin_id UUID NOT NULL,
  name TEXT NOT NULL,
  category TEXT NOT NULL DEFAULT 'general',
  description TEXT,
  html_template TEXT NOT NULL,
  css_template TEXT,
  js_template TEXT,
  preview_image TEXT,
  tags TEXT[],
  is_public BOOLEAN DEFAULT false,
  is_featured BOOLEAN DEFAULT false,
  usage_count INTEGER DEFAULT 0,
  created_at TIMESTAMPTZ DEFAULT now(),
  updated_at TIMESTAMPTZ DEFAULT now()
);

-- Enable RLS
ALTER TABLE public.admin_templates ENABLE ROW LEVEL SECURITY;

-- Only admins can manage templates
CREATE POLICY "Admins can manage templates"
ON public.admin_templates
FOR ALL
USING (public.has_role(auth.uid(), 'admin'));

-- Public templates are viewable by all authenticated users
CREATE POLICY "Public templates viewable by all"
ON public.admin_templates
FOR SELECT
USING (is_public = true);

-- Published content marketplace
CREATE TABLE IF NOT EXISTS public.marketplace_templates (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  template_id UUID REFERENCES public.admin_templates(id) ON DELETE CASCADE,
  price_cents INTEGER DEFAULT 0,
  downloads INTEGER DEFAULT 0,
  rating NUMERIC(3,2),
  review_count INTEGER DEFAULT 0,
  published_at TIMESTAMPTZ DEFAULT now(),
  is_active BOOLEAN DEFAULT true
);

-- Enable RLS
ALTER TABLE public.marketplace_templates ENABLE ROW LEVEL SECURITY;

-- Everyone can view active marketplace templates
CREATE POLICY "Active marketplace templates are public"
ON public.marketplace_templates
FOR SELECT
USING (is_active = true);

-- Only admins can manage marketplace
CREATE POLICY "Admins can manage marketplace"
ON public.marketplace_templates
FOR ALL
USING (public.has_role(auth.uid(), 'admin'));

-- Content creation sessions
CREATE TABLE IF NOT EXISTS public.admin_creations (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  admin_id UUID NOT NULL,
  session_name TEXT,
  content_type TEXT NOT NULL CHECK (content_type IN ('component', 'page', 'template', 'site')),
  current_state JSONB DEFAULT '{}',
  history JSONB[] DEFAULT ARRAY[]::JSONB[],
  is_active BOOLEAN DEFAULT true,
  created_at TIMESTAMPTZ DEFAULT now(),
  updated_at TIMESTAMPTZ DEFAULT now()
);

-- Enable RLS
ALTER TABLE public.admin_creations ENABLE ROW LEVEL SECURITY;

-- Only the admin who owns the creation can access it
CREATE POLICY "Admins can manage their creations"
ON public.admin_creations
FOR ALL
USING (public.has_role(auth.uid(), 'admin') AND admin_id = auth.uid());

-- Admin assets storage tracking
CREATE TABLE IF NOT EXISTS public.admin_assets (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  admin_id UUID NOT NULL,
  file_name TEXT NOT NULL,
  file_path TEXT NOT NULL,
  file_type TEXT NOT NULL,
  file_size INTEGER,
  file_url TEXT,
  category TEXT DEFAULT 'general',
  tags TEXT[],
  created_at TIMESTAMPTZ DEFAULT now()
);

-- Enable RLS
ALTER TABLE public.admin_assets ENABLE ROW LEVEL SECURITY;

-- Only admins can manage their assets
CREATE POLICY "Admins can manage their assets"
ON public.admin_assets
FOR ALL
USING (public.has_role(auth.uid(), 'admin') AND admin_id = auth.uid());

-- Update timestamp triggers
CREATE TRIGGER update_admin_templates_updated_at
BEFORE UPDATE ON public.admin_templates
FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

CREATE TRIGGER update_admin_creations_updated_at
BEFORE UPDATE ON public.admin_creations
FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

-- Create admin-assets storage bucket
INSERT INTO storage.buckets (id, name, public)
VALUES ('admin-assets', 'admin-assets', true)
ON CONFLICT (id) DO NOTHING;

-- Storage policies for admin-assets
CREATE POLICY "Admins can upload assets"
ON storage.objects
FOR INSERT
TO authenticated
WITH CHECK (
  bucket_id = 'admin-assets' 
  AND public.has_role(auth.uid(), 'admin')
);

CREATE POLICY "Admins can update their assets"
ON storage.objects
FOR UPDATE
TO authenticated
USING (
  bucket_id = 'admin-assets' 
  AND public.has_role(auth.uid(), 'admin')
);

CREATE POLICY "Admins can delete their assets"
ON storage.objects
FOR DELETE
TO authenticated
USING (
  bucket_id = 'admin-assets' 
  AND public.has_role(auth.uid(), 'admin')
);

CREATE POLICY "Admin assets are publicly viewable"
ON storage.objects
FOR SELECT
TO public
USING (bucket_id = 'admin-assets');