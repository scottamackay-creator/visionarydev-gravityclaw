
-- Phase 6 & 7: New tables for collaboration, plugins, and affiliates

-- Project Comments for collaboration
CREATE TABLE IF NOT EXISTS public.project_comments (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  project_id UUID REFERENCES public.projects(id) ON DELETE CASCADE,
  user_id UUID NOT NULL,
  thread_id UUID,
  parent_id UUID REFERENCES public.project_comments(id) ON DELETE CASCADE,
  content TEXT NOT NULL,
  element_selector TEXT,
  position JSONB,
  resolved BOOLEAN DEFAULT FALSE,
  resolved_by UUID,
  resolved_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_comments_project ON public.project_comments(project_id);
CREATE INDEX IF NOT EXISTS idx_comments_thread ON public.project_comments(thread_id);
CREATE INDEX IF NOT EXISTS idx_comments_user ON public.project_comments(user_id);

ALTER TABLE public.project_comments ENABLE ROW LEVEL SECURITY;

-- Users can view comments on their own projects
CREATE POLICY "Users can view project comments" ON public.project_comments
FOR SELECT TO authenticated
USING (
  project_id IN (SELECT id FROM public.projects WHERE user_id = auth.uid())
  OR user_id = auth.uid()
);

-- Users can create comments on their projects
CREATE POLICY "Users can create comments" ON public.project_comments
FOR INSERT TO authenticated
WITH CHECK (auth.uid() = user_id);

-- Users can update their own comments
CREATE POLICY "Users can update own comments" ON public.project_comments
FOR UPDATE TO authenticated
USING (auth.uid() = user_id);

-- Users can delete their own comments
CREATE POLICY "Users can delete own comments" ON public.project_comments
FOR DELETE TO authenticated
USING (auth.uid() = user_id);

-- Plugin Registry
CREATE TABLE IF NOT EXISTS public.plugin_registry (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name TEXT NOT NULL,
  slug TEXT UNIQUE NOT NULL,
  description TEXT,
  long_description TEXT,
  category TEXT NOT NULL,
  author_id UUID NOT NULL,
  author_name TEXT,
  version TEXT DEFAULT '1.0.0',
  icon_url TEXT,
  banner_url TEXT,
  repository_url TEXT,
  documentation_url TEXT,
  price_cents INTEGER DEFAULT 0,
  is_free BOOLEAN DEFAULT TRUE,
  is_verified BOOLEAN DEFAULT FALSE,
  is_featured BOOLEAN DEFAULT FALSE,
  is_published BOOLEAN DEFAULT FALSE,
  install_count INTEGER DEFAULT 0,
  rating_avg DECIMAL(3,2) DEFAULT 0,
  rating_count INTEGER DEFAULT 0,
  permissions JSONB DEFAULT '[]'::jsonb,
  manifest JSONB,
  tags TEXT[] DEFAULT '{}',
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_plugins_category ON public.plugin_registry(category);
CREATE INDEX IF NOT EXISTS idx_plugins_author ON public.plugin_registry(author_id);
CREATE INDEX IF NOT EXISTS idx_plugins_slug ON public.plugin_registry(slug);

ALTER TABLE public.plugin_registry ENABLE ROW LEVEL SECURITY;

-- Anyone can view published plugins
CREATE POLICY "Anyone can view published plugins" ON public.plugin_registry
FOR SELECT USING (is_published = true);

-- Authors can view their own plugins
CREATE POLICY "Authors can view own plugins" ON public.plugin_registry
FOR SELECT TO authenticated
USING (author_id = auth.uid());

-- Authors can create plugins
CREATE POLICY "Authors can create plugins" ON public.plugin_registry
FOR INSERT TO authenticated
WITH CHECK (auth.uid() = author_id);

-- Authors can update their own plugins
CREATE POLICY "Authors can update own plugins" ON public.plugin_registry
FOR UPDATE TO authenticated
USING (author_id = auth.uid());

-- Affiliate Referrals
CREATE TABLE IF NOT EXISTS public.affiliate_referrals (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  affiliate_id UUID NOT NULL,
  referred_user_id UUID,
  referral_code TEXT NOT NULL,
  status TEXT DEFAULT 'pending' CHECK (status IN ('pending', 'converted', 'paid', 'expired')),
  commission_rate DECIMAL(5,2) DEFAULT 20.00,
  commission_earned_cents INTEGER DEFAULT 0,
  commission_paid_cents INTEGER DEFAULT 0,
  first_click_at TIMESTAMPTZ,
  converted_at TIMESTAMPTZ,
  paid_at TIMESTAMPTZ,
  metadata JSONB DEFAULT '{}'::jsonb,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_referrals_affiliate ON public.affiliate_referrals(affiliate_id);
CREATE INDEX IF NOT EXISTS idx_referrals_code ON public.affiliate_referrals(referral_code);
CREATE INDEX IF NOT EXISTS idx_referrals_referred ON public.affiliate_referrals(referred_user_id);

ALTER TABLE public.affiliate_referrals ENABLE ROW LEVEL SECURITY;

-- Affiliates can view their own referrals
CREATE POLICY "Affiliates can view own referrals" ON public.affiliate_referrals
FOR SELECT TO authenticated
USING (affiliate_id = auth.uid());

-- Affiliates can create referrals
CREATE POLICY "Affiliates can create referrals" ON public.affiliate_referrals
FOR INSERT TO authenticated
WITH CHECK (affiliate_id = auth.uid());

-- Affiliate Payouts
CREATE TABLE IF NOT EXISTS public.affiliate_payouts (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  affiliate_id UUID NOT NULL,
  amount_cents INTEGER NOT NULL,
  payout_method TEXT DEFAULT 'stripe',
  payout_reference TEXT,
  status TEXT DEFAULT 'pending' CHECK (status IN ('pending', 'processing', 'completed', 'failed')),
  processed_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

ALTER TABLE public.affiliate_payouts ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Affiliates can view own payouts" ON public.affiliate_payouts
FOR SELECT TO authenticated
USING (affiliate_id = auth.uid());

-- Project Branches for version control
CREATE TABLE IF NOT EXISTS public.project_branches (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  project_id UUID REFERENCES public.projects(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  description TEXT,
  parent_branch_id UUID REFERENCES public.project_branches(id),
  base_version_id UUID,
  is_default BOOLEAN DEFAULT FALSE,
  is_protected BOOLEAN DEFAULT FALSE,
  created_by UUID NOT NULL,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW(),
  UNIQUE(project_id, name)
);

ALTER TABLE public.project_branches ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view project branches" ON public.project_branches
FOR SELECT TO authenticated
USING (project_id IN (SELECT id FROM public.projects WHERE user_id = auth.uid()));

CREATE POLICY "Users can create branches" ON public.project_branches
FOR INSERT TO authenticated
WITH CHECK (
  created_by = auth.uid()
  AND project_id IN (SELECT id FROM public.projects WHERE user_id = auth.uid())
);

-- Team Permissions for enterprise
CREATE TABLE IF NOT EXISTS public.team_permissions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  team_id UUID NOT NULL,
  user_id UUID NOT NULL,
  permission TEXT NOT NULL,
  granted_by UUID NOT NULL,
  granted_at TIMESTAMPTZ DEFAULT NOW(),
  expires_at TIMESTAMPTZ,
  UNIQUE(team_id, user_id, permission)
);

ALTER TABLE public.team_permissions ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Team members can view permissions" ON public.team_permissions
FOR SELECT TO authenticated
USING (user_id = auth.uid() OR granted_by = auth.uid());
