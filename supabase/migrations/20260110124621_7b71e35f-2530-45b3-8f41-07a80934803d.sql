-- Create user_grok_profiles table for AI personalization learning
CREATE TABLE public.user_grok_profiles (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID NOT NULL UNIQUE,
  -- Communication style preferences
  communication_style TEXT DEFAULT 'balanced', -- 'concise' | 'detailed' | 'balanced' | 'casual' | 'technical'
  preferred_tone TEXT DEFAULT 'friendly', -- 'friendly' | 'professional' | 'playful' | 'direct'
  response_length_preference TEXT DEFAULT 'medium', -- 'short' | 'medium' | 'detailed'
  
  -- Tech stack preferences (learned from projects)
  preferred_frameworks JSONB DEFAULT '[]'::jsonb, -- e.g., ['react', 'tailwind', 'supabase']
  preferred_ui_libraries JSONB DEFAULT '[]'::jsonb, -- e.g., ['shadcn', 'radix']
  coding_patterns JSONB DEFAULT '{}'::jsonb, -- e.g., { "usesTypeScript": true, "prefersHooks": true }
  
  -- Project patterns
  common_project_types JSONB DEFAULT '[]'::jsonb, -- e.g., ['portfolio', 'saas', 'blog']
  design_preferences JSONB DEFAULT '{}'::jsonb, -- e.g., { "colorScheme": "dark", "style": "minimal" }
  
  -- Learning metrics
  interaction_count INTEGER DEFAULT 0,
  successful_completions INTEGER DEFAULT 0,
  avg_session_length INTEGER DEFAULT 0, -- in minutes
  last_topics JSONB DEFAULT '[]'::jsonb, -- recent conversation topics
  
  -- Growth tracking for suggestions
  current_skill_score INTEGER DEFAULT 0,
  growth_velocity DECIMAL DEFAULT 0.0, -- learning rate
  strengths JSONB DEFAULT '[]'::jsonb, -- identified strengths
  improvement_areas JSONB DEFAULT '[]'::jsonb, -- areas to improve
  suggested_challenges JSONB DEFAULT '[]'::jsonb, -- personalized challenges
  
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Enable Row Level Security
ALTER TABLE public.user_grok_profiles ENABLE ROW LEVEL SECURITY;

-- Create policies for user access
CREATE POLICY "Users can view their own grok profile" 
ON public.user_grok_profiles 
FOR SELECT 
USING (auth.uid() = user_id);

CREATE POLICY "Users can create their own grok profile" 
ON public.user_grok_profiles 
FOR INSERT 
WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update their own grok profile" 
ON public.user_grok_profiles 
FOR UPDATE 
USING (auth.uid() = user_id);

-- Create trigger for automatic timestamp updates
CREATE TRIGGER update_user_grok_profiles_updated_at
BEFORE UPDATE ON public.user_grok_profiles
FOR EACH ROW
EXECUTE FUNCTION public.update_updated_at_column();