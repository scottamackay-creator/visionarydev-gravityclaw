-- Fix overly permissive RLS policies that allow public insert/update
-- These policies should only allow service_role or authenticated users with proper checks

-- 1. cloudflare_usage_history - should only be insertable by service_role
DROP POLICY IF EXISTS "Service role can insert cloudflare usage" ON cloudflare_usage_history;
CREATE POLICY "Service role can insert cloudflare usage" 
ON cloudflare_usage_history 
FOR INSERT 
TO service_role
WITH CHECK (true);

-- 2. edge_function_logs - should only be insertable by service_role or authenticated with user_id check
DROP POLICY IF EXISTS "System can insert edge logs" ON edge_function_logs;
CREATE POLICY "Service role can insert edge logs" 
ON edge_function_logs 
FOR INSERT 
TO service_role
WITH CHECK (true);

-- Allow authenticated users to insert their own logs
CREATE POLICY "Users can insert own edge logs"
ON edge_function_logs
FOR INSERT
TO authenticated
WITH CHECK (auth.uid() = user_id);

-- 3. review_board_agent_reports - should only be insertable/updatable by service_role
DROP POLICY IF EXISTS "System can insert agent reports" ON review_board_agent_reports;
DROP POLICY IF EXISTS "System can update agent reports" ON review_board_agent_reports;

CREATE POLICY "Service role can insert agent reports" 
ON review_board_agent_reports 
FOR INSERT 
TO service_role
WITH CHECK (true);

CREATE POLICY "Service role can update agent reports" 
ON review_board_agent_reports 
FOR UPDATE 
TO service_role
USING (true);

-- 4. review_board_sessions - users should only create sessions with their own initiated_by
DROP POLICY IF EXISTS "Users can create review sessions" ON review_board_sessions;
CREATE POLICY "Users can create review sessions" 
ON review_board_sessions 
FOR INSERT 
TO authenticated
WITH CHECK (initiated_by = auth.uid()::text);

-- Allow service_role to create system sessions
CREATE POLICY "Service role can create review sessions"
ON review_board_sessions
FOR INSERT
TO service_role
WITH CHECK (true);