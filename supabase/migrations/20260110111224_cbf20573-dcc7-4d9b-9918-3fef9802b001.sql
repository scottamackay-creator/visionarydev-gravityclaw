-- Add project_id column to chat_sessions for project isolation
ALTER TABLE public.chat_sessions 
ADD COLUMN project_id UUID REFERENCES public.projects(id) ON DELETE CASCADE;

-- Create index for fast lookups by project
CREATE INDEX idx_chat_sessions_project_id ON public.chat_sessions(project_id);

-- Add web_citations column to chat_messages for storing web search sources
ALTER TABLE public.chat_messages
ADD COLUMN web_citations JSONB DEFAULT NULL;

-- Comment on new columns
COMMENT ON COLUMN public.chat_sessions.project_id IS 'Links chat session to a specific project for isolation';
COMMENT ON COLUMN public.chat_messages.web_citations IS 'Web search citations from Perplexity API';