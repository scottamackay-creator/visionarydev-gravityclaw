-- Create synthetic app ideas table (idea bank for daily builds)
CREATE TABLE public.synthetic_app_ideas (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  idea text NOT NULL,
  category text NOT NULL,
  complexity text DEFAULT 'medium' CHECK (complexity IN ('simple', 'medium', 'complex')),
  features jsonb DEFAULT '[]'::jsonb,
  times_built integer DEFAULT 0,
  avg_score numeric DEFAULT 0,
  last_built_at timestamptz,
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

-- Create synthetic daily builds log table
CREATE TABLE public.synthetic_daily_builds (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  idea_id uuid REFERENCES public.synthetic_app_ideas(id) ON DELETE SET NULL,
  agent_id text NOT NULL,
  build_date date DEFAULT CURRENT_DATE,
  
  -- Build results
  idea_text text,
  generated_html text,
  site_name text,
  published_url text,
  
  -- Test results
  test_run_id uuid,
  test_score integer,
  findings_count integer,
  
  -- Learning outcomes
  patterns_discovered jsonb DEFAULT '[]'::jsonb,
  improvements_suggested jsonb DEFAULT '[]'::jsonb,
  build_quality_score integer,
  
  -- Timing
  generation_time_ms integer,
  publish_time_ms integer,
  test_time_ms integer,
  total_time_ms integer,
  
  -- Status
  status text DEFAULT 'pending' CHECK (status IN ('pending', 'generating', 'publishing', 'testing', 'learning', 'completed', 'failed')),
  error_message text,
  
  created_at timestamptz DEFAULT now(),
  completed_at timestamptz
);

-- Enable RLS
ALTER TABLE public.synthetic_app_ideas ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.synthetic_daily_builds ENABLE ROW LEVEL SECURITY;

-- RLS policies - Admins can manage, everyone can read
CREATE POLICY "Admins can manage synthetic_app_ideas"
ON public.synthetic_app_ideas FOR ALL
USING (
  EXISTS (SELECT 1 FROM user_roles WHERE user_id = auth.uid() AND role = 'admin')
);

CREATE POLICY "Anyone can read synthetic_app_ideas"
ON public.synthetic_app_ideas FOR SELECT
USING (true);

CREATE POLICY "Admins can manage synthetic_daily_builds"
ON public.synthetic_daily_builds FOR ALL
USING (
  EXISTS (SELECT 1 FROM user_roles WHERE user_id = auth.uid() AND role = 'admin')
);

CREATE POLICY "Anyone can read synthetic_daily_builds"
ON public.synthetic_daily_builds FOR SELECT
USING (true);

-- Create indexes
CREATE INDEX idx_synthetic_app_ideas_category ON public.synthetic_app_ideas(category);
CREATE INDEX idx_synthetic_app_ideas_times_built ON public.synthetic_app_ideas(times_built);
CREATE INDEX idx_synthetic_daily_builds_build_date ON public.synthetic_daily_builds(build_date);
CREATE INDEX idx_synthetic_daily_builds_agent_id ON public.synthetic_daily_builds(agent_id);
CREATE INDEX idx_synthetic_daily_builds_status ON public.synthetic_daily_builds(status);

-- Seed with initial app ideas
INSERT INTO public.synthetic_app_ideas (idea, category, complexity, features) VALUES
-- Productivity
('Minimalist todo app with drag-and-drop prioritization', 'productivity', 'simple', '["drag-drop", "local-storage", "dark-mode"]'),
('Pomodoro timer with session statistics', 'productivity', 'medium', '["timer", "statistics", "notifications"]'),
('Habit tracker with streak visualization', 'productivity', 'medium', '["calendar", "streaks", "charts"]'),
('Daily journal with mood tracking', 'productivity', 'medium', '["forms", "calendar", "mood-selection"]'),
('Note-taking app with markdown support', 'productivity', 'complex', '["markdown", "rich-text", "search"]'),

-- E-commerce
('Product showcase card with hover effects', 'ecommerce', 'simple', '["animations", "responsive", "image-gallery"]'),
('Shopping cart with quantity controls', 'ecommerce', 'medium', '["cart-logic", "local-storage", "calculations"]'),
('Checkout form with validation', 'ecommerce', 'medium', '["form-validation", "multi-step", "error-handling"]'),
('Price comparison widget', 'ecommerce', 'simple', '["tables", "sorting", "highlighting"]'),
('Product filter sidebar', 'ecommerce', 'medium', '["filters", "checkboxes", "range-sliders"]'),

-- Social
('User profile card with social links', 'social', 'simple', '["responsive", "icons", "links"]'),
('Comment section with replies', 'social', 'medium', '["nested-comments", "forms", "timestamps"]'),
('Activity feed with real-time updates', 'social', 'complex', '["infinite-scroll", "animations", "timestamps"]'),
('Emoji reaction picker', 'social', 'simple', '["emoji-grid", "counters", "animations"]'),
('Share modal with copy-to-clipboard', 'social', 'simple', '["modal", "clipboard-api", "social-icons"]'),

-- Creative
('Color palette generator', 'creative', 'medium', '["color-picker", "copy-hex", "export"]'),
('Random quote generator with styling', 'creative', 'simple', '["api-fetch", "animations", "sharing"]'),
('Gradient background generator', 'creative', 'simple', '["sliders", "color-picker", "css-export"]'),
('Placeholder image generator', 'creative', 'simple', '["inputs", "preview", "download"]'),
('CSS animation playground', 'creative', 'complex', '["code-editor", "live-preview", "presets"]'),

-- Utility
('Calculator with history', 'utility', 'medium', '["math-operations", "history-log", "keyboard-input"]'),
('Unit converter (length, weight, temperature)', 'utility', 'medium', '["dropdowns", "calculations", "swap-button"]'),
('QR code generator', 'utility', 'simple', '["input", "qr-library", "download"]'),
('Password generator with strength meter', 'utility', 'medium', '["random-generation", "strength-indicator", "copy"]'),
('Countdown timer for events', 'utility', 'medium', '["date-picker", "countdown", "animations"]'),

-- Dashboard
('Analytics dashboard with charts', 'dashboard', 'complex', '["charts", "statistics", "responsive-grid"]'),
('Weather dashboard with forecast', 'dashboard', 'medium', '["api-fetch", "icons", "location"]'),
('Crypto price tracker', 'dashboard', 'medium', '["api-fetch", "real-time", "charts"]'),
('Server status monitor', 'dashboard', 'medium', '["status-indicators", "cards", "refresh"]'),
('Personal finance overview', 'dashboard', 'complex', '["charts", "categories", "totals"]'),

-- Forms
('Multi-step registration form', 'forms', 'complex', '["multi-step", "validation", "progress-bar"]'),
('Contact form with validation', 'forms', 'simple', '["form-validation", "error-messages", "success-state"]'),
('Survey form with various input types', 'forms', 'medium', '["radio", "checkbox", "textarea", "rating"]'),
('File upload with drag-and-drop', 'forms', 'medium', '["drag-drop", "preview", "progress"]'),
('Search with autocomplete', 'forms', 'medium', '["debounce", "suggestions", "keyboard-nav"]'),

-- Games
('Memory card matching game', 'games', 'medium', '["game-logic", "animations", "score"]'),
('Tic-tac-toe with AI opponent', 'games', 'medium', '["game-logic", "ai", "restart"]'),
('Typing speed test', 'games', 'medium', '["timer", "accuracy", "wpm-calculation"]'),
('Rock paper scissors', 'games', 'simple', '["game-logic", "animations", "score"]'),
('Number guessing game', 'games', 'simple', '["random", "hints", "attempts"]'),

-- Landing Pages
('SaaS landing page hero section', 'landing', 'simple', '["responsive", "cta-buttons", "hero-image"]'),
('Pricing table with toggle', 'landing', 'medium', '["toggle", "pricing-cards", "highlights"]'),
('Features showcase grid', 'landing', 'simple', '["grid", "icons", "descriptions"]'),
('Testimonials carousel', 'landing', 'medium', '["carousel", "autoplay", "navigation"]'),
('FAQ accordion section', 'landing', 'simple', '["accordion", "animations", "search"]');

-- Add updated_at trigger for synthetic_app_ideas
CREATE TRIGGER update_synthetic_app_ideas_updated_at
BEFORE UPDATE ON public.synthetic_app_ideas
FOR EACH ROW
EXECUTE FUNCTION public.update_updated_at_column();