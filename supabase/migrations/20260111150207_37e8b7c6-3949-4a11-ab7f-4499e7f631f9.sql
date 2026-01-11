-- Create user_custom_themes table for storing user-created themes
CREATE TABLE public.user_custom_themes (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL,
  name TEXT NOT NULL,
  description TEXT,
  colors JSONB NOT NULL,
  category TEXT DEFAULT 'Custom',
  is_public BOOLEAN DEFAULT false,
  created_at TIMESTAMPTZ DEFAULT now(),
  updated_at TIMESTAMPTZ DEFAULT now()
);

-- Enable RLS
ALTER TABLE public.user_custom_themes ENABLE ROW LEVEL SECURITY;

-- Users can view their own themes
CREATE POLICY "Users can view their own custom themes"
ON public.user_custom_themes
FOR SELECT
USING (auth.uid() = user_id);

-- Users can create their own themes
CREATE POLICY "Users can create their own custom themes"
ON public.user_custom_themes
FOR INSERT
WITH CHECK (auth.uid() = user_id);

-- Users can update their own themes
CREATE POLICY "Users can update their own custom themes"
ON public.user_custom_themes
FOR UPDATE
USING (auth.uid() = user_id);

-- Users can delete their own themes
CREATE POLICY "Users can delete their own custom themes"
ON public.user_custom_themes
FOR DELETE
USING (auth.uid() = user_id);

-- Trigger for updated_at
CREATE TRIGGER update_user_custom_themes_updated_at
BEFORE UPDATE ON public.user_custom_themes
FOR EACH ROW
EXECUTE FUNCTION public.update_updated_at_column();