-- Create storage bucket for project assets
INSERT INTO storage.buckets (id, name, public)
VALUES ('project-assets', 'project-assets', true);

-- Create policies for project assets bucket
CREATE POLICY "Users can view their own project assets"
ON storage.objects FOR SELECT
USING (bucket_id = 'project-assets' AND auth.uid()::text = (storage.foldername(name))[1]);

CREATE POLICY "Users can upload their own project assets"
ON storage.objects FOR INSERT
WITH CHECK (bucket_id = 'project-assets' AND auth.uid()::text = (storage.foldername(name))[1]);

CREATE POLICY "Users can update their own project assets"
ON storage.objects FOR UPDATE
USING (bucket_id = 'project-assets' AND auth.uid()::text = (storage.foldername(name))[1]);

CREATE POLICY "Users can delete their own project assets"
ON storage.objects FOR DELETE
USING (bucket_id = 'project-assets' AND auth.uid()::text = (storage.foldername(name))[1]);

-- Create templates table
CREATE TABLE public.templates (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  name TEXT NOT NULL,
  description TEXT,
  category TEXT NOT NULL,
  thumbnail_url TEXT,
  content JSONB DEFAULT '{}'::jsonb,
  difficulty TEXT DEFAULT 'Beginner',
  is_featured BOOLEAN DEFAULT false,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Enable RLS on templates (public read, no write)
ALTER TABLE public.templates ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Templates are publicly readable"
ON public.templates FOR SELECT
USING (true);

-- Insert default templates
INSERT INTO public.templates (name, description, category, difficulty, is_featured, content) VALUES
('AI Chat Assistant', 'Full-featured chatbot with memory and context awareness.', 'AI Apps', 'Beginner', true, '{"elements":[{"id":"hero-1","type":"section","content":"Welcome to Your AI App","styles":{},"position":{"x":0,"y":0}},{"id":"heading-1","type":"heading","content":"AI Chat Assistant","styles":{},"position":{"x":0,"y":80}},{"id":"para-1","type":"paragraph","content":"Build intelligent conversations with AI-powered responses.","styles":{},"position":{"x":0,"y":160}}]}'),
('Creator Portfolio', 'Showcase your work with stunning animations and galleries.', 'Portfolios', 'Beginner', false, '{"elements":[{"id":"hero-1","type":"section","content":"Portfolio Hero","styles":{},"position":{"x":0,"y":0}},{"id":"heading-1","type":"heading","content":"Your Name","styles":{},"position":{"x":0,"y":80}},{"id":"para-1","type":"paragraph","content":"Creative Developer & Designer","styles":{},"position":{"x":0,"y":160}}]}'),
('Modern E-commerce', 'Complete store with cart, checkout, and payment integration.', 'E-commerce', 'Advanced', true, '{"elements":[{"id":"hero-1","type":"section","content":"Shop Hero","styles":{},"position":{"x":0,"y":0}},{"id":"heading-1","type":"heading","content":"Welcome to Our Store","styles":{},"position":{"x":0,"y":80}},{"id":"grid-1","type":"grid","content":"Product Grid","styles":{},"position":{"x":0,"y":160}}]}'),
('Minimalist Blog', 'Clean, readable blog with markdown support and SEO optimization.', 'Blogs', 'Beginner', false, '{"elements":[{"id":"heading-1","type":"heading","content":"My Blog","styles":{},"position":{"x":0,"y":0}},{"id":"para-1","type":"paragraph","content":"Thoughts, stories, and ideas.","styles":{},"position":{"x":0,"y":80}},{"id":"list-1","type":"card-list","content":"Recent Posts","styles":{},"position":{"x":0,"y":160}}]}'),
('AI Image Generator', 'Generate stunning images with AI-powered prompts and styles.', 'AI Apps', 'Advanced', true, '{"elements":[{"id":"hero-1","type":"section","content":"AI Image Generator","styles":{},"position":{"x":0,"y":0}},{"id":"heading-1","type":"heading","content":"Create Amazing Images","styles":{},"position":{"x":0,"y":80}},{"id":"input-1","type":"textarea","content":"Enter your prompt...","styles":{},"position":{"x":0,"y":160}}]}'),
('Agency Landing', 'Professional agency site with services, team, and contact forms.', 'Portfolios', 'Beginner', false, '{"elements":[{"id":"hero-1","type":"section","content":"Agency Hero","styles":{},"position":{"x":0,"y":0}},{"id":"heading-1","type":"heading","content":"Your Agency Name","styles":{},"position":{"x":0,"y":80}},{"id":"para-1","type":"paragraph","content":"We build digital experiences that matter.","styles":{},"position":{"x":0,"y":160}}]}');