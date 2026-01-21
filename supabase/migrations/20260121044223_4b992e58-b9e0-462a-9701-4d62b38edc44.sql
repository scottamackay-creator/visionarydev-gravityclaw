-- =====================================================
-- SECURITY FIXES: Comprehensive security hardening
-- =====================================================

-- ===================
-- 1. CRITICAL: Session Replays - Add sanitization trigger to prevent password capture
-- ===================

-- Create a function to sanitize sensitive input fields from session replay events
CREATE OR REPLACE FUNCTION public.sanitize_session_replay_events()
RETURNS TRIGGER AS $$
DECLARE
  sanitized_events jsonb;
BEGIN
  -- Sanitize the events array to remove any potential password/sensitive field values
  -- This recursively removes text content from inputs with type=password, name containing 'password', 'secret', 'token', 'key', 'credit', 'card', 'cvv', 'ssn'
  sanitized_events := (
    SELECT jsonb_agg(
      CASE 
        WHEN e->>'type' = 'input' AND (
          LOWER(e->'data'->>'inputType') = 'password' OR
          LOWER(e->'data'->>'name') ~ '(password|secret|token|key|credit|card|cvv|ssn|pin|auth)' OR
          LOWER(e->'data'->>'id') ~ '(password|secret|token|key|credit|card|cvv|ssn|pin|auth)'
        ) THEN jsonb_set(e, '{data,text}', '"[REDACTED]"'::jsonb)
        ELSE e
      END
    )
    FROM jsonb_array_elements(NEW.events) AS e
  );
  
  NEW.events := COALESCE(sanitized_events, NEW.events);
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER SET search_path = public;

-- Drop trigger if exists, then create
DROP TRIGGER IF EXISTS sanitize_session_replay_trigger ON session_replays;
CREATE TRIGGER sanitize_session_replay_trigger
  BEFORE INSERT OR UPDATE ON session_replays
  FOR EACH ROW
  EXECUTE FUNCTION sanitize_session_replay_events();

-- ===================
-- 2. CRITICAL: Profiles - Restrict public profile visibility
-- ===================

-- Drop existing permissive policies and create stricter ones
DROP POLICY IF EXISTS "Users can view their own profile" ON profiles;
DROP POLICY IF EXISTS "Public profiles are viewable" ON profiles;

-- Users can only view their own profile (unless admin)
CREATE POLICY "Users can view own profile only"
  ON profiles FOR SELECT
  USING (
    user_id = auth.uid() OR 
    has_role(auth.uid(), 'admin'::app_role)
  );

-- ===================
-- 3. WARNING: Tighten service_role INSERT policies to actually check service_role
-- ===================

-- agent_usage_log
DROP POLICY IF EXISTS "Service role can insert usage" ON agent_usage_log;
CREATE POLICY "Service role can insert usage"
  ON agent_usage_log FOR INSERT
  WITH CHECK (auth.role() = 'service_role');

-- cloudflare_usage_history
DROP POLICY IF EXISTS "Service role can insert cloudflare usage" ON cloudflare_usage_history;
CREATE POLICY "Service role can insert cloudflare usage"
  ON cloudflare_usage_history FOR INSERT
  WITH CHECK (auth.role() = 'service_role');

-- edge_function_logs
DROP POLICY IF EXISTS "Service role can insert edge logs" ON edge_function_logs;
CREATE POLICY "Service role can insert edge logs"
  ON edge_function_logs FOR INSERT
  WITH CHECK (auth.role() = 'service_role');

-- godmode_audit
DROP POLICY IF EXISTS "Service role can insert audit logs" ON godmode_audit;
CREATE POLICY "Service role can insert godmode audit logs"
  ON godmode_audit FOR INSERT
  WITH CHECK (auth.role() = 'service_role');

-- review_board_agent_reports
DROP POLICY IF EXISTS "Service role can insert agent reports" ON review_board_agent_reports;
DROP POLICY IF EXISTS "Service role can update agent reports" ON review_board_agent_reports;
CREATE POLICY "Service role can insert agent reports"
  ON review_board_agent_reports FOR INSERT
  WITH CHECK (auth.role() = 'service_role');
CREATE POLICY "Service role can update agent reports"
  ON review_board_agent_reports FOR UPDATE
  USING (auth.role() = 'service_role');

-- review_board_sessions
DROP POLICY IF EXISTS "Service role can create review sessions" ON review_board_sessions;
CREATE POLICY "Service role can create review sessions"
  ON review_board_sessions FOR INSERT
  WITH CHECK (auth.role() = 'service_role');

-- store_orders - allow service_role OR users creating own orders
DROP POLICY IF EXISTS "Service role can create orders" ON store_orders;
CREATE POLICY "Service role or user can create orders"
  ON store_orders FOR INSERT
  WITH CHECK (
    auth.role() = 'service_role' OR 
    user_id = auth.uid()
  );

-- ===================
-- 4. WARNING: Add rate limiting to audit_logs inserts via a constraint function
-- ===================

-- Create a function to limit audit log inserts per user per minute
CREATE OR REPLACE FUNCTION public.check_audit_log_rate_limit()
RETURNS TRIGGER AS $$
DECLARE
  recent_count INTEGER;
BEGIN
  -- Skip rate limiting for service_role
  IF auth.role() = 'service_role' THEN
    RETURN NEW;
  END IF;
  
  -- Count recent entries from this user in the last minute
  SELECT COUNT(*) INTO recent_count
  FROM audit_logs
  WHERE actor_id = NEW.actor_id::text
    AND created_at > NOW() - INTERVAL '1 minute';
  
  -- Allow max 30 entries per minute per user
  IF recent_count >= 30 THEN
    RAISE EXCEPTION 'Rate limit exceeded for audit logging';
  END IF;
  
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER SET search_path = public;

DROP TRIGGER IF EXISTS audit_log_rate_limit_trigger ON audit_logs;
CREATE TRIGGER audit_log_rate_limit_trigger
  BEFORE INSERT ON audit_logs
  FOR EACH ROW
  EXECUTE FUNCTION check_audit_log_rate_limit();

-- ===================
-- 5. WARNING: Hash device fingerprints with user-specific salt
-- ===================

-- Create a function to hash fingerprints on insert/update
CREATE OR REPLACE FUNCTION public.hash_device_fingerprint()
RETURNS TRIGGER AS $$
BEGIN
  -- Only hash if it looks like a raw fingerprint (not already hashed)
  IF NEW.device_fingerprint IS NOT NULL 
     AND LENGTH(NEW.device_fingerprint) < 64 
     AND NEW.device_fingerprint !~ '^[a-f0-9]{64}$' THEN
    -- Hash with user_id as salt to prevent cross-user correlation
    NEW.device_fingerprint := encode(
      sha256((NEW.user_id::text || ':' || NEW.device_fingerprint)::bytea),
      'hex'
    );
  END IF;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER SET search_path = public;

-- Apply to active_sessions
DROP TRIGGER IF EXISTS hash_active_session_fingerprint ON active_sessions;
CREATE TRIGGER hash_active_session_fingerprint
  BEFORE INSERT OR UPDATE OF device_fingerprint ON active_sessions
  FOR EACH ROW
  EXECUTE FUNCTION hash_device_fingerprint();

-- Apply to known_devices
DROP TRIGGER IF EXISTS hash_known_device_fingerprint ON known_devices;
CREATE TRIGGER hash_known_device_fingerprint
  BEFORE INSERT OR UPDATE OF device_fingerprint ON known_devices
  FOR EACH ROW
  EXECUTE FUNCTION hash_device_fingerprint();

-- ===================
-- 6. INFO: Add admin access audit logging for chat sessions/messages
-- ===================

CREATE OR REPLACE FUNCTION public.log_admin_chat_access()
RETURNS TRIGGER AS $$
BEGIN
  -- Log when admin views chat they don't own
  IF has_role(auth.uid(), 'admin'::app_role) THEN
    INSERT INTO audit_logs (action, actor_id, actor_role, resource_type, resource_id, metadata)
    VALUES (
      'admin_chat_access',
      auth.uid()::text,
      'admin',
      TG_TABLE_NAME,
      OLD.id::text,
      jsonb_build_object('accessed_at', NOW())
    );
  END IF;
  RETURN OLD;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER SET search_path = public;

-- Note: SELECT triggers aren't directly supported, so we rely on application-level logging
-- This is documented for manual implementation in the application layer

-- ===================
-- 7. Ensure session_replays user_id is NOT NULL for proper RLS
-- ===================

ALTER TABLE session_replays ALTER COLUMN user_id SET NOT NULL;

-- Add/update RLS policy for session_replays
DROP POLICY IF EXISTS "Users can view own replays" ON session_replays;
DROP POLICY IF EXISTS "Users can insert own replays" ON session_replays;

CREATE POLICY "Users can view own replays"
  ON session_replays FOR SELECT
  USING (user_id = auth.uid());

CREATE POLICY "Users can insert own replays"
  ON session_replays FOR INSERT
  WITH CHECK (user_id = auth.uid());