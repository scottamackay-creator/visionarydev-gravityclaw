-- Add session_type to differentiate dashboard chats from project chats
ALTER TABLE chat_sessions ADD COLUMN session_type TEXT DEFAULT 'project';
-- Types: 'dashboard' (general help), 'project' (linked to a project)

-- Add initial_context to projects to store the starting conversation
ALTER TABLE projects ADD COLUMN initial_context JSONB;

-- Add version tracking and AI summary for project evolution
ALTER TABLE projects ADD COLUMN version_count INTEGER DEFAULT 1;
ALTER TABLE projects ADD COLUMN last_ai_summary TEXT;

-- Create index for faster dashboard chat lookups
CREATE INDEX idx_chat_sessions_type ON chat_sessions(session_type);
CREATE INDEX idx_chat_sessions_user_type ON chat_sessions(user_id, session_type);