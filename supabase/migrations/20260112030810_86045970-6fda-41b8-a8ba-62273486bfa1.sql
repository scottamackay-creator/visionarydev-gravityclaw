
-- Add preferred_language to profiles
ALTER TABLE public.profiles ADD COLUMN IF NOT EXISTS preferred_language TEXT DEFAULT 'en';

-- Create app_role enum for proper role management
DO $$ BEGIN
  CREATE TYPE public.app_role AS ENUM ('admin', 'moderator', 'user', 'creator', 'enterprise');
EXCEPTION
  WHEN duplicate_object THEN null;
END $$;

-- Create user_roles table for secure role management
CREATE TABLE IF NOT EXISTS public.user_roles (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE NOT NULL,
  role app_role NOT NULL,
  created_at TIMESTAMPTZ DEFAULT now(),
  UNIQUE (user_id, role)
);

ALTER TABLE public.user_roles ENABLE ROW LEVEL SECURITY;

-- Security definer function for role checking
CREATE OR REPLACE FUNCTION public.has_role(_user_id UUID, _role app_role)
RETURNS BOOLEAN
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.user_roles
    WHERE user_id = _user_id
      AND role = _role
  )
$$;

-- Marketplace templates table
CREATE TABLE IF NOT EXISTS public.marketplace_listings (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  creator_id UUID NOT NULL,
  name TEXT NOT NULL,
  description TEXT,
  long_description TEXT,
  category TEXT NOT NULL DEFAULT 'landing',
  tags TEXT[] DEFAULT '{}',
  thumbnail_url TEXT,
  preview_images TEXT[] DEFAULT '{}',
  html_content TEXT NOT NULL,
  css_content TEXT,
  js_content TEXT,
  price_cents INTEGER DEFAULT 0,
  is_free BOOLEAN DEFAULT true,
  is_approved BOOLEAN DEFAULT false,
  is_featured BOOLEAN DEFAULT false,
  downloads_count INTEGER DEFAULT 0,
  rating NUMERIC(2,1) DEFAULT 0,
  reviews_count INTEGER DEFAULT 0,
  created_at TIMESTAMPTZ DEFAULT now(),
  updated_at TIMESTAMPTZ DEFAULT now()
);

ALTER TABLE public.marketplace_listings ENABLE ROW LEVEL SECURITY;

-- Template purchases
CREATE TABLE IF NOT EXISTS public.template_purchases (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL,
  template_id UUID NOT NULL REFERENCES public.marketplace_listings(id) ON DELETE CASCADE,
  price_paid INTEGER NOT NULL,
  purchased_at TIMESTAMPTZ DEFAULT now(),
  UNIQUE(user_id, template_id)
);

ALTER TABLE public.template_purchases ENABLE ROW LEVEL SECURITY;

-- Template reviews
CREATE TABLE IF NOT EXISTS public.template_reviews (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL,
  template_id UUID NOT NULL REFERENCES public.marketplace_listings(id) ON DELETE CASCADE,
  rating INTEGER NOT NULL CHECK (rating >= 1 AND rating <= 5),
  review_text TEXT,
  created_at TIMESTAMPTZ DEFAULT now(),
  UNIQUE(user_id, template_id)
);

ALTER TABLE public.template_reviews ENABLE ROW LEVEL SECURITY;

-- Creator earnings
CREATE TABLE IF NOT EXISTS public.creator_earnings (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  creator_id UUID NOT NULL,
  template_id UUID NOT NULL REFERENCES public.marketplace_listings(id) ON DELETE CASCADE,
  purchase_id UUID NOT NULL REFERENCES public.template_purchases(id) ON DELETE CASCADE,
  amount_cents INTEGER NOT NULL,
  platform_fee_cents INTEGER NOT NULL,
  status TEXT DEFAULT 'pending',
  paid_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ DEFAULT now()
);

ALTER TABLE public.creator_earnings ENABLE ROW LEVEL SECURITY;

-- Plugins table
CREATE TABLE IF NOT EXISTS public.plugins (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  slug TEXT UNIQUE NOT NULL,
  name TEXT NOT NULL,
  description TEXT,
  version TEXT NOT NULL DEFAULT '1.0.0',
  author_id UUID,
  icon_url TEXT,
  manifest JSONB NOT NULL DEFAULT '{}',
  code_url TEXT,
  is_official BOOLEAN DEFAULT false,
  is_approved BOOLEAN DEFAULT false,
  installs_count INTEGER DEFAULT 0,
  rating NUMERIC(2,1) DEFAULT 0,
  created_at TIMESTAMPTZ DEFAULT now()
);

ALTER TABLE public.plugins ENABLE ROW LEVEL SECURITY;

-- User installed plugins
CREATE TABLE IF NOT EXISTS public.user_plugins (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL,
  plugin_id UUID NOT NULL REFERENCES public.plugins(id) ON DELETE CASCADE,
  is_active BOOLEAN DEFAULT true,
  settings JSONB DEFAULT '{}',
  installed_at TIMESTAMPTZ DEFAULT now(),
  UNIQUE(user_id, plugin_id)
);

ALTER TABLE public.user_plugins ENABLE ROW LEVEL SECURITY;

-- White-label configurations
CREATE TABLE IF NOT EXISTS public.whitelabel_configs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  owner_id UUID NOT NULL,
  brand_name TEXT NOT NULL,
  logo_url TEXT,
  favicon_url TEXT,
  primary_color TEXT DEFAULT '#6366f1',
  secondary_color TEXT DEFAULT '#8b5cf6',
  custom_domain TEXT UNIQUE,
  domain_verified BOOLEAN DEFAULT false,
  ssl_enabled BOOLEAN DEFAULT false,
  hide_powered_by BOOLEAN DEFAULT false,
  custom_footer TEXT,
  custom_support_email TEXT,
  custom_support_url TEXT,
  max_users INTEGER DEFAULT 100,
  max_projects INTEGER DEFAULT 500,
  enable_billing BOOLEAN DEFAULT false,
  stripe_account_id TEXT,
  is_active BOOLEAN DEFAULT true,
  created_at TIMESTAMPTZ DEFAULT now()
);

ALTER TABLE public.whitelabel_configs ENABLE ROW LEVEL SECURITY;

-- White-label users
CREATE TABLE IF NOT EXISTS public.whitelabel_users (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  whitelabel_id UUID NOT NULL REFERENCES public.whitelabel_configs(id) ON DELETE CASCADE,
  user_id UUID NOT NULL,
  role TEXT DEFAULT 'user',
  created_at TIMESTAMPTZ DEFAULT now(),
  UNIQUE(whitelabel_id, user_id)
);

ALTER TABLE public.whitelabel_users ENABLE ROW LEVEL SECURITY;

-- RLS Policies

-- User roles: users can read their own roles
CREATE POLICY "Users can view own roles" ON public.user_roles
  FOR SELECT USING (auth.uid() = user_id);

-- Marketplace listings: anyone can view approved, creators can manage own
CREATE POLICY "Anyone can view approved listings" ON public.marketplace_listings
  FOR SELECT USING (is_approved = true OR creator_id = auth.uid());

CREATE POLICY "Creators can insert own listings" ON public.marketplace_listings
  FOR INSERT WITH CHECK (auth.uid() = creator_id);

CREATE POLICY "Creators can update own listings" ON public.marketplace_listings
  FOR UPDATE USING (auth.uid() = creator_id);

-- Template purchases: users can view and create own
CREATE POLICY "Users can view own purchases" ON public.template_purchases
  FOR SELECT USING (auth.uid() = user_id);

CREATE POLICY "Users can create purchases" ON public.template_purchases
  FOR INSERT WITH CHECK (auth.uid() = user_id);

-- Template reviews: anyone can view, users can manage own
CREATE POLICY "Anyone can view reviews" ON public.template_reviews
  FOR SELECT USING (true);

CREATE POLICY "Users can create own reviews" ON public.template_reviews
  FOR INSERT WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update own reviews" ON public.template_reviews
  FOR UPDATE USING (auth.uid() = user_id);

-- Creator earnings: creators can view own
CREATE POLICY "Creators can view own earnings" ON public.creator_earnings
  FOR SELECT USING (auth.uid() = creator_id);

-- Plugins: anyone can view approved
CREATE POLICY "Anyone can view approved plugins" ON public.plugins
  FOR SELECT USING (is_approved = true OR author_id = auth.uid());

CREATE POLICY "Authors can insert plugins" ON public.plugins
  FOR INSERT WITH CHECK (auth.uid() = author_id);

-- User plugins: users can manage own
CREATE POLICY "Users can view own plugins" ON public.user_plugins
  FOR SELECT USING (auth.uid() = user_id);

CREATE POLICY "Users can install plugins" ON public.user_plugins
  FOR INSERT WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update own plugins" ON public.user_plugins
  FOR UPDATE USING (auth.uid() = user_id);

CREATE POLICY "Users can uninstall plugins" ON public.user_plugins
  FOR DELETE USING (auth.uid() = user_id);

-- Whitelabel configs: owners can manage own
CREATE POLICY "Owners can view own whitelabel" ON public.whitelabel_configs
  FOR SELECT USING (auth.uid() = owner_id);

CREATE POLICY "Owners can create whitelabel" ON public.whitelabel_configs
  FOR INSERT WITH CHECK (auth.uid() = owner_id);

CREATE POLICY "Owners can update whitelabel" ON public.whitelabel_configs
  FOR UPDATE USING (auth.uid() = owner_id);

-- Whitelabel users: owners and members can view
CREATE POLICY "Members can view whitelabel users" ON public.whitelabel_users
  FOR SELECT USING (
    auth.uid() = user_id OR 
    EXISTS (SELECT 1 FROM public.whitelabel_configs WHERE id = whitelabel_id AND owner_id = auth.uid())
  );

CREATE POLICY "Owners can manage whitelabel users" ON public.whitelabel_users
  FOR ALL USING (
    EXISTS (SELECT 1 FROM public.whitelabel_configs WHERE id = whitelabel_id AND owner_id = auth.uid())
  );

-- Insert some default plugins
INSERT INTO public.plugins (slug, name, description, version, is_official, is_approved, manifest) VALUES
  ('analytics-pro', 'Analytics Pro', 'Advanced analytics dashboard with detailed metrics', '1.0.0', true, true, '{"category": "analytics", "icon": "BarChart3"}'),
  ('seo-boost', 'SEO Boost', 'Enhanced SEO tools and real-time suggestions', '1.0.0', true, true, '{"category": "seo", "icon": "Search"}'),
  ('social-share', 'Social Share', 'Add social media sharing buttons to your site', '1.0.0', true, true, '{"category": "social", "icon": "Share2"}'),
  ('form-builder', 'Form Builder', 'Drag-and-drop form creation with validation', '1.0.0', true, true, '{"category": "forms", "icon": "FileText"}'),
  ('animation-pack', 'Animation Pack', 'Pre-built animation effects and transitions', '1.0.0', true, true, '{"category": "design", "icon": "Sparkles"}'),
  ('icon-library', 'Icon Library', 'Extended icon collections with 5000+ icons', '1.0.0', true, true, '{"category": "design", "icon": "Smile"}')
ON CONFLICT (slug) DO NOTHING;
