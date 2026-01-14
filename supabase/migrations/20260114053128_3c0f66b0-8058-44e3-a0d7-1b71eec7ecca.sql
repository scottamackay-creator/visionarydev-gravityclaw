-- Grok Presence State: Track user session and Grok's awareness
CREATE TABLE public.grok_presence_state (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  
  -- Session state
  last_seen_at TIMESTAMPTZ,
  current_room TEXT, -- 'control-room', 'dashboard', 'editor', etc.
  session_duration_minutes INTEGER DEFAULT 0,
  
  -- Grok's awareness
  pending_observations JSONB DEFAULT '[]'::jsonb,
  unresolved_issues JSONB DEFAULT '[]'::jsonb,
  completed_tasks JSONB DEFAULT '[]'::jsonb,
  
  -- Conversation continuity
  last_conversation_topic TEXT,
  conversation_mood TEXT DEFAULT 'neutral',
  
  -- Personalization
  nickname TEXT,
  greeting_style TEXT DEFAULT 'friendly',
  
  created_at TIMESTAMPTZ DEFAULT now(),
  updated_at TIMESTAMPTZ DEFAULT now(),
  
  UNIQUE(user_id)
);

-- Enable RLS
ALTER TABLE public.grok_presence_state ENABLE ROW LEVEL SECURITY;

-- RLS policies
CREATE POLICY "Users can view their own presence state"
  ON public.grok_presence_state FOR SELECT
  USING (auth.uid() = user_id);

CREATE POLICY "Users can insert their own presence state"
  ON public.grok_presence_state FOR INSERT
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update their own presence state"
  ON public.grok_presence_state FOR UPDATE
  USING (auth.uid() = user_id);

-- Grok Observations: Things Grok notices while user is away
CREATE TABLE public.grok_observations (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  
  observation_type TEXT NOT NULL, -- 'issue', 'completion', 'suggestion', 'change', 'security', 'performance'
  priority INTEGER DEFAULT 5,
  title TEXT NOT NULL,
  description TEXT,
  context JSONB DEFAULT '{}'::jsonb,
  
  -- State
  surfaced BOOLEAN DEFAULT FALSE,
  surfaced_at TIMESTAMPTZ,
  acknowledged BOOLEAN DEFAULT FALSE,
  
  created_at TIMESTAMPTZ DEFAULT now()
);

-- Enable RLS
ALTER TABLE public.grok_observations ENABLE ROW LEVEL SECURITY;

-- RLS policies
CREATE POLICY "Users can view their own observations"
  ON public.grok_observations FOR SELECT
  USING (auth.uid() = user_id);

CREATE POLICY "Users can insert observations"
  ON public.grok_observations FOR INSERT
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update their own observations"
  ON public.grok_observations FOR UPDATE
  USING (auth.uid() = user_id);

CREATE POLICY "Users can delete their own observations"
  ON public.grok_observations FOR DELETE
  USING (auth.uid() = user_id);

-- Grok Interaction Outcomes: Track for learning
CREATE TABLE public.grok_interaction_outcomes (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  session_id UUID REFERENCES public.chat_sessions(id) ON DELETE CASCADE,
  
  -- Intent analysis
  detected_intent TEXT NOT NULL,
  confidence_score INTEGER,
  build_readiness INTEGER,
  clarity_score INTEGER,
  
  -- Action taken
  grok_action TEXT NOT NULL,
  assumptions_made JSONB DEFAULT '[]'::jsonb,
  
  -- Outcome
  user_response TEXT,
  modifications_requested JSONB DEFAULT '[]'::jsonb,
  rounds_to_acceptance INTEGER DEFAULT 1,
  options_presented INTEGER DEFAULT 0,
  option_selected INTEGER,
  
  -- Learning
  was_prediction_correct BOOLEAN,
  adjustment_notes TEXT,
  
  created_at TIMESTAMPTZ DEFAULT now()
);

-- Enable RLS
ALTER TABLE public.grok_interaction_outcomes ENABLE ROW LEVEL SECURITY;

-- RLS policies
CREATE POLICY "Users can view their own interaction outcomes"
  ON public.grok_interaction_outcomes FOR SELECT
  USING (auth.uid() = user_id);

CREATE POLICY "Users can insert interaction outcomes"
  ON public.grok_interaction_outcomes FOR INSERT
  WITH CHECK (auth.uid() = user_id);

-- Add columns to user_grok_profiles if they don't exist
DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'user_grok_profiles' AND column_name = 'learning_preferences') THEN
    ALTER TABLE public.user_grok_profiles ADD COLUMN learning_preferences JSONB DEFAULT '{
      "show_explanations": true,
      "confirm_before_build": true,
      "explain_after_build": true,
      "celebrate_wins": true,
      "show_thinking_process": true
    }'::jsonb;
  END IF;
  
  IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'user_grok_profiles' AND column_name = 'avg_rounds_to_acceptance') THEN
    ALTER TABLE public.user_grok_profiles ADD COLUMN avg_rounds_to_acceptance FLOAT DEFAULT 1.5;
  END IF;
  
  IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'user_grok_profiles' AND column_name = 'preferred_response_mode') THEN
    ALTER TABLE public.user_grok_profiles ADD COLUMN preferred_response_mode TEXT DEFAULT 'confirm';
  END IF;
  
  IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'user_grok_profiles' AND column_name = 'frustration_sensitivity') THEN
    ALTER TABLE public.user_grok_profiles ADD COLUMN frustration_sensitivity FLOAT DEFAULT 0.5;
  END IF;
END $$;

-- Create updated_at trigger for grok_presence_state
CREATE OR REPLACE FUNCTION public.update_grok_presence_updated_at()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER update_grok_presence_state_updated_at
  BEFORE UPDATE ON public.grok_presence_state
  FOR EACH ROW
  EXECUTE FUNCTION public.update_grok_presence_updated_at();