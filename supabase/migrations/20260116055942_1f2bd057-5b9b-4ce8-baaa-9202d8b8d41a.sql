-- Phase 1: Database Fixes

-- 1.1 Clean up stale sessions (older than 1 hour)
DELETE FROM public.active_sessions 
WHERE last_activity < NOW() - INTERVAL '1 hour';

-- 1.2 Add current_route column if not exists
ALTER TABLE public.active_sessions 
ADD COLUMN IF NOT EXISTS current_route TEXT DEFAULT '/';

-- 1.3 Update session limit for admins to 6
UPDATE public.session_limits 
SET max_sessions = 6 
WHERE role = 'admin';

-- Also update default if exists
UPDATE public.session_limits 
SET max_sessions = 4 
WHERE role = 'user';

-- 1.4 Create device_messages table for device-to-device communication
CREATE TABLE IF NOT EXISTS public.device_messages (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  from_session_id TEXT NOT NULL,
  to_session_id TEXT, -- NULL = broadcast to all user's devices
  user_id UUID NOT NULL,
  message_type TEXT NOT NULL, -- 'ping', 'navigate', 'notify', 'command', 'attention'
  payload JSONB DEFAULT '{}',
  read_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ DEFAULT now()
);

-- Enable RLS on device_messages
ALTER TABLE public.device_messages ENABLE ROW LEVEL SECURITY;

-- Users can only see their own device messages
CREATE POLICY "Users can view their own device messages"
ON public.device_messages
FOR SELECT
USING (auth.uid() = user_id);

-- Users can send messages to their own devices
CREATE POLICY "Users can send messages to their own devices"
ON public.device_messages
FOR INSERT
WITH CHECK (auth.uid() = user_id);

-- Users can update (mark as read) their own messages
CREATE POLICY "Users can update their own device messages"
ON public.device_messages
FOR UPDATE
USING (auth.uid() = user_id);

-- Users can delete their own messages
CREATE POLICY "Users can delete their own device messages"
ON public.device_messages
FOR DELETE
USING (auth.uid() = user_id);

-- Enable realtime for device_messages
ALTER PUBLICATION supabase_realtime ADD TABLE public.device_messages;

-- Create function to clean up old device messages (older than 24 hours)
CREATE OR REPLACE FUNCTION public.cleanup_old_device_messages()
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  DELETE FROM public.device_messages
  WHERE created_at < NOW() - INTERVAL '24 hours';
END;
$$;

-- Create function for aggressive session cleanup (sessions inactive for 5 minutes)
CREATE OR REPLACE FUNCTION public.cleanup_inactive_sessions()
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  DELETE FROM public.active_sessions
  WHERE last_activity < NOW() - INTERVAL '5 minutes';
END;
$$;