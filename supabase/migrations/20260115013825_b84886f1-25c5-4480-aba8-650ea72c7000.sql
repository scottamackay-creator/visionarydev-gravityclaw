-- =============================================
-- PHASE 1: TUTORIALS SYSTEM
-- =============================================

-- Tutorials table
CREATE TABLE public.tutorials (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  title TEXT NOT NULL,
  description TEXT,
  category TEXT NOT NULL DEFAULT 'getting-started',
  difficulty TEXT DEFAULT 'beginner',
  video_url TEXT,
  thumbnail_url TEXT,
  duration_seconds INTEGER,
  transcript TEXT,
  steps JSONB,
  xp_reward INTEGER DEFAULT 25,
  order_index INTEGER DEFAULT 0,
  is_featured BOOLEAN DEFAULT false,
  view_count INTEGER DEFAULT 0,
  created_at TIMESTAMPTZ DEFAULT now(),
  updated_at TIMESTAMPTZ DEFAULT now()
);

-- User tutorial progress
CREATE TABLE public.user_tutorial_progress (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL,
  tutorial_id UUID REFERENCES public.tutorials(id) ON DELETE CASCADE,
  completed_at TIMESTAMPTZ,
  current_step INTEGER DEFAULT 0,
  xp_claimed BOOLEAN DEFAULT false,
  created_at TIMESTAMPTZ DEFAULT now(),
  UNIQUE(user_id, tutorial_id)
);

-- Enable RLS
ALTER TABLE public.tutorials ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.user_tutorial_progress ENABLE ROW LEVEL SECURITY;

-- Tutorials policies (public read)
CREATE POLICY "Anyone can view tutorials" ON public.tutorials
  FOR SELECT USING (true);

CREATE POLICY "Admins can manage tutorials" ON public.tutorials
  FOR ALL USING (public.has_role(auth.uid(), 'admin'));

-- User progress policies
CREATE POLICY "Users can view own progress" ON public.user_tutorial_progress
  FOR SELECT USING (auth.uid() = user_id);

CREATE POLICY "Users can insert own progress" ON public.user_tutorial_progress
  FOR INSERT WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update own progress" ON public.user_tutorial_progress
  FOR UPDATE USING (auth.uid() = user_id);

-- =============================================
-- PHASE 2: COMMUNITY HUB
-- =============================================

-- Community posts
CREATE TABLE public.community_posts (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  author_id UUID NOT NULL,
  type TEXT NOT NULL DEFAULT 'discussion',
  title TEXT NOT NULL,
  content TEXT NOT NULL,
  tags TEXT[],
  project_id UUID REFERENCES public.projects(id) ON DELETE SET NULL,
  thumbnail_url TEXT,
  upvotes INTEGER DEFAULT 0,
  view_count INTEGER DEFAULT 0,
  comment_count INTEGER DEFAULT 0,
  is_pinned BOOLEAN DEFAULT false,
  is_solved BOOLEAN DEFAULT false,
  created_at TIMESTAMPTZ DEFAULT now(),
  updated_at TIMESTAMPTZ DEFAULT now()
);

-- Community comments
CREATE TABLE public.community_comments (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  post_id UUID REFERENCES public.community_posts(id) ON DELETE CASCADE,
  author_id UUID NOT NULL,
  parent_id UUID REFERENCES public.community_comments(id) ON DELETE CASCADE,
  content TEXT NOT NULL,
  upvotes INTEGER DEFAULT 0,
  is_solution BOOLEAN DEFAULT false,
  created_at TIMESTAMPTZ DEFAULT now(),
  updated_at TIMESTAMPTZ DEFAULT now()
);

-- Community upvotes
CREATE TABLE public.community_upvotes (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL,
  post_id UUID REFERENCES public.community_posts(id) ON DELETE CASCADE,
  comment_id UUID REFERENCES public.community_comments(id) ON DELETE CASCADE,
  created_at TIMESTAMPTZ DEFAULT now()
);

-- Community follows
CREATE TABLE public.community_follows (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  follower_id UUID NOT NULL,
  following_id UUID NOT NULL,
  created_at TIMESTAMPTZ DEFAULT now(),
  UNIQUE(follower_id, following_id)
);

-- Enable RLS
ALTER TABLE public.community_posts ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.community_comments ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.community_upvotes ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.community_follows ENABLE ROW LEVEL SECURITY;

-- Community posts policies
CREATE POLICY "Anyone can view posts" ON public.community_posts
  FOR SELECT USING (true);

CREATE POLICY "Authenticated users can create posts" ON public.community_posts
  FOR INSERT WITH CHECK (auth.uid() = author_id);

CREATE POLICY "Authors can update own posts" ON public.community_posts
  FOR UPDATE USING (auth.uid() = author_id);

CREATE POLICY "Authors can delete own posts" ON public.community_posts
  FOR DELETE USING (auth.uid() = author_id);

-- Comments policies
CREATE POLICY "Anyone can view comments" ON public.community_comments
  FOR SELECT USING (true);

CREATE POLICY "Authenticated users can create comments" ON public.community_comments
  FOR INSERT WITH CHECK (auth.uid() = author_id);

CREATE POLICY "Authors can update own comments" ON public.community_comments
  FOR UPDATE USING (auth.uid() = author_id);

CREATE POLICY "Authors can delete own comments" ON public.community_comments
  FOR DELETE USING (auth.uid() = author_id);

-- Upvotes policies
CREATE POLICY "Anyone can view upvotes" ON public.community_upvotes
  FOR SELECT USING (true);

CREATE POLICY "Users can manage own upvotes" ON public.community_upvotes
  FOR ALL USING (auth.uid() = user_id);

-- Follows policies
CREATE POLICY "Anyone can view follows" ON public.community_follows
  FOR SELECT USING (true);

CREATE POLICY "Users can manage own follows" ON public.community_follows
  FOR ALL USING (auth.uid() = follower_id);

-- =============================================
-- PHASE 3: TEMPLATE REMIXES
-- =============================================

-- Template remixes table
CREATE TABLE public.template_remixes (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  original_template_id UUID REFERENCES public.templates(id) ON DELETE SET NULL,
  remixed_by UUID NOT NULL,
  project_id UUID REFERENCES public.projects(id) ON DELETE CASCADE,
  is_public BOOLEAN DEFAULT false,
  remix_count INTEGER DEFAULT 0,
  created_at TIMESTAMPTZ DEFAULT now()
);

-- Add columns to templates if they don't exist
ALTER TABLE public.templates 
  ADD COLUMN IF NOT EXISTS is_remixable BOOLEAN DEFAULT true,
  ADD COLUMN IF NOT EXISTS remix_count INTEGER DEFAULT 0,
  ADD COLUMN IF NOT EXISTS original_author_id UUID;

-- Enable RLS
ALTER TABLE public.template_remixes ENABLE ROW LEVEL SECURITY;

-- Remix policies
CREATE POLICY "Anyone can view public remixes" ON public.template_remixes
  FOR SELECT USING (is_public = true OR auth.uid() = remixed_by);

CREATE POLICY "Users can create remixes" ON public.template_remixes
  FOR INSERT WITH CHECK (auth.uid() = remixed_by);

CREATE POLICY "Users can update own remixes" ON public.template_remixes
  FOR UPDATE USING (auth.uid() = remixed_by);

-- =============================================
-- INDEXES FOR PERFORMANCE
-- =============================================

CREATE INDEX IF NOT EXISTS idx_tutorials_category ON public.tutorials(category);
CREATE INDEX IF NOT EXISTS idx_tutorials_featured ON public.tutorials(is_featured);
CREATE INDEX IF NOT EXISTS idx_user_tutorial_progress_user ON public.user_tutorial_progress(user_id);
CREATE INDEX IF NOT EXISTS idx_community_posts_type ON public.community_posts(type);
CREATE INDEX IF NOT EXISTS idx_community_posts_author ON public.community_posts(author_id);
CREATE INDEX IF NOT EXISTS idx_community_comments_post ON public.community_comments(post_id);
CREATE INDEX IF NOT EXISTS idx_template_remixes_template ON public.template_remixes(original_template_id);

-- =============================================
-- SEED INITIAL TUTORIAL DATA
-- =============================================

INSERT INTO public.tutorials (title, description, category, difficulty, duration_seconds, xp_reward, order_index, is_featured, steps) VALUES
('Welcome to VisionaryDev.Pro', 'Get started with your AI-powered website builder journey', 'getting-started', 'beginner', 120, 50, 1, true, 
 '[{"title": "Meet Grok", "description": "Your AI assistant that helps you build"}, {"title": "Explore the Dashboard", "description": "Navigate your project hub"}, {"title": "Start Your First Chat", "description": "Ask Grok to build something"}]'::jsonb),
('Your First Project in 5 Minutes', 'Create and publish a complete website from scratch', 'getting-started', 'beginner', 300, 75, 2, true,
 '[{"title": "Choose a Template", "description": "Pick from our gallery or start fresh"}, {"title": "Customize with AI", "description": "Describe your changes"}, {"title": "Preview & Publish", "description": "Go live in one click"}]'::jsonb),
('Mastering the AI Chat', 'Learn advanced prompting techniques for better results', 'features', 'intermediate', 240, 100, 3, false,
 '[{"title": "Skill Modes", "description": "Switch between Beginner, Pro, and Mad Scientist"}, {"title": "Slash Commands", "description": "Quick actions with /commands"}, {"title": "Context Awareness", "description": "How Grok remembers your project"}]'::jsonb),
('Clone Any Website', 'Use our AI cloning feature with originality protection', 'features', 'intermediate', 180, 100, 4, true,
 '[{"title": "Enter a URL", "description": "Paste the site you want to clone"}, {"title": "Originality Tracker", "description": "Ensure 25%+ uniqueness"}, {"title": "Make it Yours", "description": "Customize the cloned design"}]'::jsonb),
('Publishing Your Site', 'Deploy to custom domains and manage your live sites', 'features', 'beginner', 120, 50, 5, false,
 '[{"title": "One-Click Publish", "description": "Deploy to our CDN instantly"}, {"title": "Custom Domains", "description": "Connect your own domain"}, {"title": "SSL & Analytics", "description": "Secure and track your site"}]'::jsonb),
('Using the Canvas Editor', 'Visual drag-and-drop editing for precise control', 'advanced', 'advanced', 360, 150, 6, false,
 '[{"title": "Enable Canvas Mode", "description": "Switch to visual editing"}, {"title": "Drag Components", "description": "Position elements freely"}, {"title": "Inspector Panel", "description": "Fine-tune properties"}]'::jsonb),
('Team Collaboration', 'Invite team members and work together in real-time', 'advanced', 'intermediate', 240, 100, 7, false,
 '[{"title": "Invite Members", "description": "Share your workspace"}, {"title": "Role Permissions", "description": "Control access levels"}, {"title": "Real-time Sync", "description": "See changes instantly"}]'::jsonb);

-- Update trigger for timestamps
CREATE OR REPLACE FUNCTION public.update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER update_tutorials_updated_at
  BEFORE UPDATE ON public.tutorials
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

CREATE TRIGGER update_community_posts_updated_at
  BEFORE UPDATE ON public.community_posts
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

CREATE TRIGGER update_community_comments_updated_at
  BEFORE UPDATE ON public.community_comments
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();