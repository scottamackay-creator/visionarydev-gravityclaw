-- =====================================================
-- VisionaryDev Elite Feature Migration
-- Phase 1: E-commerce, Phase 2: Figma, Phase 3: Templates,
-- Phase 4: SEO, Phase 5: Multi-page Support
-- =====================================================

-- =====================================================
-- PHASE 1: E-commerce Tables
-- =====================================================

-- Store products for user's e-commerce
CREATE TABLE public.store_products (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  project_id UUID REFERENCES public.projects(id) ON DELETE CASCADE,
  user_id UUID NOT NULL,
  name TEXT NOT NULL,
  description TEXT,
  price_cents INTEGER NOT NULL,
  currency TEXT DEFAULT 'usd',
  stripe_product_id TEXT,
  stripe_price_id TEXT,
  is_subscription BOOLEAN DEFAULT false,
  billing_interval TEXT,
  image_url TEXT,
  active BOOLEAN DEFAULT true,
  created_at TIMESTAMPTZ DEFAULT now(),
  updated_at TIMESTAMPTZ DEFAULT now()
);

-- Store orders
CREATE TABLE public.store_orders (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  project_id UUID REFERENCES public.projects(id),
  user_id UUID,
  customer_email TEXT NOT NULL,
  stripe_session_id TEXT,
  stripe_payment_intent TEXT,
  stripe_subscription_id TEXT,
  status TEXT DEFAULT 'pending',
  total_cents INTEGER NOT NULL,
  currency TEXT DEFAULT 'usd',
  items JSONB,
  shipping_address JSONB,
  created_at TIMESTAMPTZ DEFAULT now(),
  updated_at TIMESTAMPTZ DEFAULT now()
);

-- Enable RLS for store tables
ALTER TABLE public.store_products ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.store_orders ENABLE ROW LEVEL SECURITY;

-- Store products policies
CREATE POLICY "Users can view their own products" ON public.store_products
  FOR SELECT USING (auth.uid() = user_id);

CREATE POLICY "Users can create products" ON public.store_products
  FOR INSERT WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update their own products" ON public.store_products
  FOR UPDATE USING (auth.uid() = user_id);

CREATE POLICY "Users can delete their own products" ON public.store_products
  FOR DELETE USING (auth.uid() = user_id);

-- Store orders policies
CREATE POLICY "Users can view their own orders" ON public.store_orders
  FOR SELECT USING (auth.uid() = user_id);

CREATE POLICY "Anyone can create orders" ON public.store_orders
  FOR INSERT WITH CHECK (true);

CREATE POLICY "Service role can update orders" ON public.store_orders
  FOR UPDATE USING (true);

-- =====================================================
-- PHASE 2: Figma Integration
-- =====================================================

-- Add Figma token to profiles
ALTER TABLE public.profiles 
ADD COLUMN IF NOT EXISTS figma_access_token TEXT,
ADD COLUMN IF NOT EXISTS figma_connected_at TIMESTAMPTZ;

-- =====================================================
-- PHASE 4: SEO Settings
-- =====================================================

-- SEO settings per project
CREATE TABLE public.project_seo (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  project_id UUID REFERENCES public.projects(id) ON DELETE CASCADE UNIQUE,
  meta_title TEXT,
  meta_description TEXT,
  og_title TEXT,
  og_description TEXT,
  og_image TEXT,
  twitter_card TEXT DEFAULT 'summary_large_image',
  canonical_url TEXT,
  robots_txt TEXT,
  sitemap_xml TEXT,
  structured_data JSONB,
  keywords TEXT[],
  last_analyzed_at TIMESTAMPTZ,
  seo_score INTEGER,
  issues JSONB,
  created_at TIMESTAMPTZ DEFAULT now(),
  updated_at TIMESTAMPTZ DEFAULT now()
);

ALTER TABLE public.project_seo ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can manage SEO for their projects" ON public.project_seo
  FOR ALL USING (
    EXISTS (
      SELECT 1 FROM public.projects p 
      WHERE p.id = project_seo.project_id 
      AND p.user_id = auth.uid()
    )
  );

-- =====================================================
-- PHASE 5: Multi-page Support
-- =====================================================

-- Project pages table
CREATE TABLE public.project_pages (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  project_id UUID REFERENCES public.projects(id) ON DELETE CASCADE NOT NULL,
  slug TEXT NOT NULL,
  title TEXT NOT NULL,
  html_content TEXT,
  css_content TEXT,
  js_content TEXT,
  is_home BOOLEAN DEFAULT false,
  meta_title TEXT,
  meta_description TEXT,
  sort_order INTEGER DEFAULT 0,
  published BOOLEAN DEFAULT true,
  created_at TIMESTAMPTZ DEFAULT now(),
  updated_at TIMESTAMPTZ DEFAULT now(),
  UNIQUE(project_id, slug)
);

ALTER TABLE public.project_pages ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can manage pages for their projects" ON public.project_pages
  FOR ALL USING (
    EXISTS (
      SELECT 1 FROM public.projects p 
      WHERE p.id = project_pages.project_id 
      AND p.user_id = auth.uid()
    )
  );

-- Migrate existing projects to use pages
INSERT INTO public.project_pages (project_id, slug, title, html_content, css_content, js_content, is_home, published)
SELECT 
  id as project_id, 
  'home' as slug, 
  title, 
  html_content,
  css_content,
  js_content,
  true as is_home,
  COALESCE(is_published, false) as published
FROM public.projects 
WHERE html_content IS NOT NULL
ON CONFLICT (project_id, slug) DO NOTHING;

-- =====================================================
-- PHASE 3: Expanded Templates (50+ templates)
-- =====================================================

-- Insert 50+ templates across categories
INSERT INTO public.templates (name, description, category, difficulty, is_featured, content, thumbnail_url) VALUES
-- Landing Pages (10)
('Gradient Hero', 'Bold gradient hero with animated CTA', 'Landing Pages', 'Beginner', true, '{"type":"landing"}', null),
('Video Background', 'Full-screen video hero section', 'Landing Pages', 'Intermediate', false, '{"type":"landing"}', null),
('Minimalist Launch', 'Simple coming soon page', 'Landing Pages', 'Beginner', false, '{"type":"landing"}', null),
('App Showcase', 'Mobile app landing with screenshots', 'Landing Pages', 'Intermediate', true, '{"type":"landing"}', null),
('Startup Bold', 'High-conversion startup landing', 'Landing Pages', 'Beginner', false, '{"type":"landing"}', null),
('Product Launch', 'Product announcement page', 'Landing Pages', 'Intermediate', false, '{"type":"landing"}', null),
('SaaS Features', 'Feature-focused SaaS page', 'Landing Pages', 'Intermediate', true, '{"type":"landing"}', null),
('Dark Mode Hero', 'Dark theme with neon accents', 'Landing Pages', 'Beginner', false, '{"type":"landing"}', null),
('Waitlist Page', 'Email capture waitlist', 'Landing Pages', 'Beginner', false, '{"type":"landing"}', null),
('Multi-CTA Landing', 'Multiple call-to-action sections', 'Landing Pages', 'Advanced', false, '{"type":"landing"}', null),

-- Portfolios (8)
('Designer Portfolio', 'Creative designer showcase', 'Portfolios', 'Beginner', true, '{"type":"portfolio"}', null),
('Developer Portfolio', 'Code-focused dev portfolio', 'Portfolios', 'Intermediate', false, '{"type":"portfolio"}', null),
('Photographer Grid', 'Photo gallery portfolio', 'Portfolios', 'Beginner', false, '{"type":"portfolio"}', null),
('Agency Showcase', 'Multi-project agency work', 'Portfolios', 'Intermediate', true, '{"type":"portfolio"}', null),
('Freelancer CV', 'Resume-style portfolio', 'Portfolios', 'Beginner', false, '{"type":"portfolio"}', null),
('Motion Designer', 'Animation-focused portfolio', 'Portfolios', 'Advanced', false, '{"type":"portfolio"}', null),
('Artist Gallery', 'Visual artist showcase', 'Portfolios', 'Beginner', false, '{"type":"portfolio"}', null),
('3D Artist', 'Three.js integrated portfolio', 'Portfolios', 'Advanced', false, '{"type":"portfolio"}', null),

-- E-commerce (8)
('Product Single', 'Single product page', 'E-commerce', 'Beginner', true, '{"type":"ecommerce"}', null),
('Product Grid', 'Multi-product catalog', 'E-commerce', 'Intermediate', false, '{"type":"ecommerce"}', null),
('Fashion Store', 'Clothing e-commerce', 'E-commerce', 'Intermediate', true, '{"type":"ecommerce"}', null),
('Digital Products', 'Download store', 'E-commerce', 'Beginner', false, '{"type":"ecommerce"}', null),
('Subscription Box', 'Monthly subscription product', 'E-commerce', 'Intermediate', false, '{"type":"ecommerce"}', null),
('Course Sales', 'Online course landing', 'E-commerce', 'Intermediate', false, '{"type":"ecommerce"}', null),
('Checkout Flow', 'Complete checkout page', 'E-commerce', 'Advanced', false, '{"type":"ecommerce"}', null),
('Cart Preview', 'Shopping cart modal', 'E-commerce', 'Intermediate', false, '{"type":"ecommerce"}', null),

-- Blogs (6)
('Minimal Blog', 'Clean reading experience', 'Blogs', 'Beginner', true, '{"type":"blog"}', null),
('Magazine Layout', 'Multi-column blog', 'Blogs', 'Intermediate', false, '{"type":"blog"}', null),
('Tech Blog', 'Code-focused blog', 'Blogs', 'Intermediate', false, '{"type":"blog"}', null),
('Newsletter', 'Email newsletter signup', 'Blogs', 'Beginner', false, '{"type":"blog"}', null),
('Personal Blog', 'Author-focused blog', 'Blogs', 'Beginner', false, '{"type":"blog"}', null),
('Documentation', 'Docs-style layout', 'Blogs', 'Intermediate', true, '{"type":"blog"}', null),

-- Dashboards (6)
('Analytics Dashboard', 'Data visualization', 'Dashboards', 'Advanced', true, '{"type":"dashboard"}', null),
('Admin Panel', 'Full admin interface', 'Dashboards', 'Advanced', false, '{"type":"dashboard"}', null),
('User Dashboard', 'User account page', 'Dashboards', 'Intermediate', false, '{"type":"dashboard"}', null),
('Settings Page', 'App settings UI', 'Dashboards', 'Intermediate', false, '{"type":"dashboard"}', null),
('Notifications', 'Notification center', 'Dashboards', 'Beginner', false, '{"type":"dashboard"}', null),
('Profile Editor', 'User profile settings', 'Dashboards', 'Intermediate', false, '{"type":"dashboard"}', null),

-- SaaS (6)
('Pricing Table', 'Tier comparison pricing', 'SaaS', 'Beginner', true, '{"type":"saas"}', null),
('Feature Grid', 'Feature showcase', 'SaaS', 'Beginner', false, '{"type":"saas"}', null),
('Testimonials', 'Customer reviews', 'SaaS', 'Beginner', false, '{"type":"saas"}', null),
('Integrations', 'Integration showcase', 'SaaS', 'Intermediate', false, '{"type":"saas"}', null),
('FAQ Section', 'Accordion FAQ', 'SaaS', 'Beginner', false, '{"type":"saas"}', null),
('CTA Section', 'Call-to-action block', 'SaaS', 'Beginner', false, '{"type":"saas"}', null),

-- Restaurants (3)
('Restaurant Menu', 'Food menu layout', 'Restaurants', 'Beginner', true, '{"type":"restaurant"}', null),
('Cafe Landing', 'Coffee shop page', 'Restaurants', 'Beginner', false, '{"type":"restaurant"}', null),
('Reservation Form', 'Table booking form', 'Restaurants', 'Intermediate', false, '{"type":"restaurant"}', null),

-- Real Estate (3)
('Property Listing', 'Single property page', 'Real Estate', 'Intermediate', true, '{"type":"realestate"}', null),
('Property Grid', 'Multi-property catalog', 'Real Estate', 'Intermediate', false, '{"type":"realestate"}', null),
('Agent Profile', 'Real estate agent page', 'Real Estate', 'Beginner', false, '{"type":"realestate"}', null),

-- Events (3)
('Event Landing', 'Conference landing', 'Events', 'Intermediate', true, '{"type":"events"}', null),
('Webinar Registration', 'Webinar signup', 'Events', 'Beginner', false, '{"type":"events"}', null),
('Event Schedule', 'Conference agenda', 'Events', 'Intermediate', false, '{"type":"events"}', null),

-- Non-profit (3)
('Charity Landing', 'Donation page', 'Non-profit', 'Beginner', true, '{"type":"nonprofit"}', null),
('Volunteer Signup', 'Volunteer form', 'Non-profit', 'Beginner', false, '{"type":"nonprofit"}', null),
('Impact Report', 'Org impact showcase', 'Non-profit', 'Intermediate', false, '{"type":"nonprofit"}', null)

ON CONFLICT DO NOTHING;

-- Update timestamp triggers
CREATE TRIGGER update_store_products_updated_at
  BEFORE UPDATE ON public.store_products
  FOR EACH ROW
  EXECUTE FUNCTION public.update_updated_at_column();

CREATE TRIGGER update_store_orders_updated_at
  BEFORE UPDATE ON public.store_orders
  FOR EACH ROW
  EXECUTE FUNCTION public.update_updated_at_column();

CREATE TRIGGER update_project_seo_updated_at
  BEFORE UPDATE ON public.project_seo
  FOR EACH ROW
  EXECUTE FUNCTION public.update_updated_at_column();

CREATE TRIGGER update_project_pages_updated_at
  BEFORE UPDATE ON public.project_pages
  FOR EACH ROW
  EXECUTE FUNCTION public.update_updated_at_column();