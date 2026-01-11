-- Drop the old constraint first
ALTER TABLE public.chat_sessions DROP CONSTRAINT IF EXISTS chat_sessions_persona_check;

-- Update existing 'safe' values to 'tutorial'
UPDATE public.chat_sessions SET persona = 'tutorial' WHERE persona = 'safe';

-- Update existing 'friendly' values to 'beginner' 
UPDATE public.chat_sessions SET persona = 'beginner' WHERE persona = 'friendly';

-- Add a new constraint with all valid persona values (tutorial, beginner, pro, mad)
ALTER TABLE public.chat_sessions ADD CONSTRAINT chat_sessions_persona_check 
CHECK (persona = ANY (ARRAY['tutorial'::text, 'beginner'::text, 'pro'::text, 'mad'::text]));

-- Update the default value to 'tutorial'
ALTER TABLE public.chat_sessions ALTER COLUMN persona SET DEFAULT 'tutorial'::text;