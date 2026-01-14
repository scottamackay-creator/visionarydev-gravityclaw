-- 1. Add chat_mode to chat_sessions table
ALTER TABLE chat_sessions 
ADD COLUMN IF NOT EXISTS chat_mode TEXT DEFAULT 'create' 
CHECK (chat_mode IN ('chat', 'create'));

-- 2. Add preference columns to user_command_prefs
ALTER TABLE user_command_prefs
ADD COLUMN IF NOT EXISTS default_chat_mode TEXT DEFAULT 'create' CHECK (default_chat_mode IN ('chat', 'create')),
ADD COLUMN IF NOT EXISTS voice_mode_enabled BOOLEAN DEFAULT true,
ADD COLUMN IF NOT EXISTS grok_speaks_enabled BOOLEAN DEFAULT true;

-- 3. Enhance command_history with AI-generated descriptions
ALTER TABLE command_history
ADD COLUMN IF NOT EXISTS ai_description TEXT,
ADD COLUMN IF NOT EXISTS change_type TEXT DEFAULT 'modification',
ADD COLUMN IF NOT EXISTS affected_elements JSONB DEFAULT '[]'::jsonb;