-- Add 'creative' to synthetic_agent_persona enum if not exists
DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_enum WHERE enumlabel = 'creative' AND enumtypid = (SELECT oid FROM pg_type WHERE typname = 'synthetic_agent_persona')) THEN
    ALTER TYPE synthetic_agent_persona ADD VALUE 'creative';
  END IF;
END$$;

-- Create brand_profiles table for storing project brand DNA
CREATE TABLE IF NOT EXISTS public.brand_profiles (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  project_id UUID,
  user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE,
  name TEXT NOT NULL DEFAULT 'Default Brand',
  color_palette JSONB NOT NULL DEFAULT '{
    "primary": "#6366f1",
    "secondary": "#8b5cf6", 
    "accent": "#f59e0b",
    "background": "#ffffff",
    "foreground": "#1f2937"
  }'::jsonb,
  typography JSONB NOT NULL DEFAULT '{
    "headingFont": "Inter",
    "bodyFont": "Inter",
    "headingWeight": "700",
    "bodyWeight": "400"
  }'::jsonb,
  voice_tone TEXT[] DEFAULT ARRAY['professional', 'friendly'],
  target_audience JSONB DEFAULT '{}'::jsonb,
  competitors TEXT[] DEFAULT '{}',
  visual_style JSONB NOT NULL DEFAULT '{
    "borderRadius": "rounded",
    "density": "comfortable",
    "shadows": "subtle"
  }'::jsonb,
  audio_style JSONB NOT NULL DEFAULT '{
    "voiceGender": "neutral",
    "voicePersona": "professional",
    "musicMood": "upbeat",
    "pacing": "moderate"
  }'::jsonb,
  logo_url TEXT,
  is_active BOOLEAN DEFAULT true,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- Create creative_preferences table for tracking user preferences
CREATE TABLE IF NOT EXISTS public.creative_preferences (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  project_id UUID,
  asset_type TEXT NOT NULL CHECK (asset_type IN ('image', 'video', 'voice', 'music', 'sfx')),
  generation_id UUID,
  action TEXT NOT NULL CHECK (action IN ('kept', 'regenerated', 'edited', 'deleted', 'favorited')),
  feedback TEXT,
  style_signals JSONB DEFAULT '{}'::jsonb,
  prompt TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- Create generated_media table for storing generated assets
CREATE TABLE IF NOT EXISTS public.generated_media (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE,
  project_id UUID,
  brand_profile_id UUID REFERENCES public.brand_profiles(id) ON DELETE SET NULL,
  type TEXT NOT NULL CHECK (type IN ('image', 'video', 'voice', 'music', 'sfx')),
  prompt TEXT NOT NULL,
  style TEXT,
  url TEXT NOT NULL,
  thumbnail_url TEXT,
  duration_seconds INTEGER,
  file_size_bytes INTEGER,
  credits_used INTEGER NOT NULL DEFAULT 0,
  metadata JSONB DEFAULT '{}'::jsonb,
  is_favorite BOOLEAN DEFAULT false,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- Create aura_voice_personas table for custom voice characters
CREATE TABLE IF NOT EXISTS public.aura_voice_personas (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE,
  brand_profile_id UUID REFERENCES public.brand_profiles(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  voice_id TEXT NOT NULL,
  provider TEXT NOT NULL DEFAULT 'elevenlabs',
  description TEXT,
  settings JSONB DEFAULT '{
    "stability": 0.5,
    "similarity_boost": 0.75,
    "style": 0.5,
    "speed": 1.0
  }'::jsonb,
  is_default BOOLEAN DEFAULT false,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- Register Aura as a synthetic agent
INSERT INTO public.synthetic_agents (id, name, persona, avatar_url, description, behavior_config, access_level, capabilities, is_active)
VALUES (
  'aura_creative',
  'Aura',
  'admin',
  '🎨',
  'Visual creative genius. Generates stunning images, videos, voices, and music with brand awareness. Your tireless creative director.',
  '{
    "creativity": 0.9,
    "brand_adherence": 0.85,
    "variation_count": 4,
    "default_style": "professional",
    "temperature": 0.85
  }'::jsonb,
  'admin',
  ARRAY['image_generation', 'video_generation', 'voice_synthesis', 'music_generation', 'sfx_generation', 'brand_analysis', 'style_transfer'],
  true
) ON CONFLICT (id) DO UPDATE SET
  description = EXCLUDED.description,
  behavior_config = EXCLUDED.behavior_config,
  capabilities = EXCLUDED.capabilities,
  updated_at = now();

-- Enable RLS
ALTER TABLE public.brand_profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.creative_preferences ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.generated_media ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.aura_voice_personas ENABLE ROW LEVEL SECURITY;

-- RLS Policies for brand_profiles
CREATE POLICY "Users can view their own brand profiles"
  ON public.brand_profiles FOR SELECT
  USING (auth.uid() = user_id);

CREATE POLICY "Users can create their own brand profiles"
  ON public.brand_profiles FOR INSERT
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update their own brand profiles"
  ON public.brand_profiles FOR UPDATE
  USING (auth.uid() = user_id);

CREATE POLICY "Users can delete their own brand profiles"
  ON public.brand_profiles FOR DELETE
  USING (auth.uid() = user_id);

-- RLS Policies for creative_preferences
CREATE POLICY "Users can view their own creative preferences"
  ON public.creative_preferences FOR SELECT
  USING (auth.uid() = user_id);

CREATE POLICY "Users can create their own creative preferences"
  ON public.creative_preferences FOR INSERT
  WITH CHECK (auth.uid() = user_id);

-- RLS Policies for generated_media
CREATE POLICY "Users can view their own generated media"
  ON public.generated_media FOR SELECT
  USING (auth.uid() = user_id);

CREATE POLICY "Users can create their own generated media"
  ON public.generated_media FOR INSERT
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update their own generated media"
  ON public.generated_media FOR UPDATE
  USING (auth.uid() = user_id);

CREATE POLICY "Users can delete their own generated media"
  ON public.generated_media FOR DELETE
  USING (auth.uid() = user_id);

-- RLS Policies for aura_voice_personas
CREATE POLICY "Users can view their own voice personas"
  ON public.aura_voice_personas FOR SELECT
  USING (auth.uid() = user_id);

CREATE POLICY "Users can create their own voice personas"
  ON public.aura_voice_personas FOR INSERT
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update their own voice personas"
  ON public.aura_voice_personas FOR UPDATE
  USING (auth.uid() = user_id);

CREATE POLICY "Users can delete their own voice personas"
  ON public.aura_voice_personas FOR DELETE
  USING (auth.uid() = user_id);

-- Create indexes for performance
CREATE INDEX IF NOT EXISTS idx_brand_profiles_user_id ON public.brand_profiles(user_id);
CREATE INDEX IF NOT EXISTS idx_brand_profiles_project_id ON public.brand_profiles(project_id);
CREATE INDEX IF NOT EXISTS idx_creative_preferences_user_id ON public.creative_preferences(user_id);
CREATE INDEX IF NOT EXISTS idx_creative_preferences_asset_type ON public.creative_preferences(asset_type);
CREATE INDEX IF NOT EXISTS idx_generated_media_user_id ON public.generated_media(user_id);
CREATE INDEX IF NOT EXISTS idx_generated_media_type ON public.generated_media(type);
CREATE INDEX IF NOT EXISTS idx_generated_media_created_at ON public.generated_media(created_at DESC);
CREATE INDEX IF NOT EXISTS idx_aura_voice_personas_user_id ON public.aura_voice_personas(user_id);

-- Create updated_at trigger function if not exists
CREATE OR REPLACE FUNCTION public.handle_updated_at()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Add triggers for updated_at
DROP TRIGGER IF EXISTS brand_profiles_updated_at ON public.brand_profiles;
CREATE TRIGGER brand_profiles_updated_at
  BEFORE UPDATE ON public.brand_profiles
  FOR EACH ROW EXECUTE FUNCTION public.handle_updated_at();

DROP TRIGGER IF EXISTS aura_voice_personas_updated_at ON public.aura_voice_personas;
CREATE TRIGGER aura_voice_personas_updated_at
  BEFORE UPDATE ON public.aura_voice_personas
  FOR EACH ROW EXECUTE FUNCTION public.handle_updated_at();