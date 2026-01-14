-- Add tsvector column for fast full-text search on chat_messages
ALTER TABLE chat_messages ADD COLUMN IF NOT EXISTS search_vector tsvector;

-- Create GIN index for performance
CREATE INDEX IF NOT EXISTS chat_messages_search_idx ON chat_messages USING GIN(search_vector);

-- Function to update search vector
CREATE OR REPLACE FUNCTION update_chat_search_vector() RETURNS trigger AS $$
BEGIN
  NEW.search_vector := to_tsvector('english', COALESCE(NEW.content, ''));
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SET search_path = public;

-- Trigger to auto-update search vector
DROP TRIGGER IF EXISTS chat_messages_search_trigger ON chat_messages;
CREATE TRIGGER chat_messages_search_trigger
  BEFORE INSERT OR UPDATE ON chat_messages
  FOR EACH ROW EXECUTE FUNCTION update_chat_search_vector();

-- Backfill existing messages
UPDATE chat_messages SET search_vector = to_tsvector('english', COALESCE(content, ''));

-- Add tags, pinned status, and admin session flag to chat_sessions
ALTER TABLE chat_sessions 
  ADD COLUMN IF NOT EXISTS tags text[] DEFAULT '{}',
  ADD COLUMN IF NOT EXISTS is_pinned boolean DEFAULT false,
  ADD COLUMN IF NOT EXISTS is_admin_session boolean DEFAULT false;

-- Create search function for chat history
CREATE OR REPLACE FUNCTION search_chat_history(
  p_user_id uuid,
  p_query text,
  p_limit int DEFAULT 50
)
RETURNS TABLE(
  session_id uuid,
  session_title text,
  message_id uuid,
  content text,
  role text,
  created_at timestamptz,
  relevance float
) AS $$
BEGIN
  RETURN QUERY
  SELECT 
    cs.id AS session_id,
    cs.title AS session_title,
    cm.id AS message_id,
    cm.content,
    cm.role,
    cm.created_at,
    ts_rank(cm.search_vector, plainto_tsquery('english', p_query)) AS relevance
  FROM chat_messages cm
  JOIN chat_sessions cs ON cs.id = cm.session_id
  WHERE cs.user_id = p_user_id
    AND cm.search_vector @@ plainto_tsquery('english', p_query)
  ORDER BY relevance DESC, cm.created_at DESC
  LIMIT p_limit;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER SET search_path = public;