-- Create code_snippets table for storing user code snippets
CREATE TABLE public.code_snippets (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE NOT NULL,
  name TEXT NOT NULL,
  description TEXT,
  code TEXT NOT NULL,
  language TEXT NOT NULL DEFAULT 'html',
  tags TEXT[] DEFAULT '{}',
  category TEXT DEFAULT 'general',
  is_favorite BOOLEAN DEFAULT false,
  usage_count INTEGER DEFAULT 0,
  last_used_at TIMESTAMPTZ,
  is_public BOOLEAN DEFAULT false,
  shared_with UUID[] DEFAULT '{}',
  created_at TIMESTAMPTZ DEFAULT now(),
  updated_at TIMESTAMPTZ DEFAULT now()
);

-- Enable RLS
ALTER TABLE public.code_snippets ENABLE ROW LEVEL SECURITY;

-- Users can CRUD own snippets
CREATE POLICY "Users can CRUD own snippets"
ON public.code_snippets FOR ALL
USING (auth.uid() = user_id)
WITH CHECK (auth.uid() = user_id);

-- Users can view public snippets
CREATE POLICY "Users can view public snippets"
ON public.code_snippets FOR SELECT
USING (is_public = true);

-- Users can view snippets shared with them
CREATE POLICY "Users can view shared snippets"
ON public.code_snippets FOR SELECT
USING (auth.uid() = ANY(shared_with));

-- Indexes for fast searching
CREATE INDEX idx_snippets_user_id ON public.code_snippets(user_id);
CREATE INDEX idx_snippets_user_tags ON public.code_snippets USING GIN(tags);
CREATE INDEX idx_snippets_public ON public.code_snippets(is_public) WHERE is_public = true;
CREATE INDEX idx_snippets_shared ON public.code_snippets USING GIN(shared_with);
CREATE INDEX idx_snippets_search ON public.code_snippets(user_id, name);

-- Create snippet_share_links table for shareable links
CREATE TABLE public.snippet_share_links (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  snippet_id UUID REFERENCES public.code_snippets(id) ON DELETE CASCADE NOT NULL,
  share_token TEXT UNIQUE NOT NULL DEFAULT encode(gen_random_bytes(16), 'hex'),
  allow_duplicate BOOLEAN DEFAULT true,
  allow_edit BOOLEAN DEFAULT false,
  expires_at TIMESTAMPTZ,
  view_count INTEGER DEFAULT 0,
  created_at TIMESTAMPTZ DEFAULT now()
);

-- Enable RLS
ALTER TABLE public.snippet_share_links ENABLE ROW LEVEL SECURITY;

-- Owners can manage share links
CREATE POLICY "Owners can manage share links"
ON public.snippet_share_links FOR ALL
USING (
  snippet_id IN (SELECT id FROM public.code_snippets WHERE user_id = auth.uid())
);

-- Anyone can view via token (for public access)
CREATE POLICY "Anyone can view share links"
ON public.snippet_share_links FOR SELECT
USING (true);

-- Index for fast token lookup
CREATE INDEX idx_share_links_token ON public.snippet_share_links(share_token);

-- Trigger to update updated_at on code_snippets
CREATE TRIGGER update_code_snippets_updated_at
  BEFORE UPDATE ON public.code_snippets
  FOR EACH ROW
  EXECUTE FUNCTION public.update_updated_at_column();