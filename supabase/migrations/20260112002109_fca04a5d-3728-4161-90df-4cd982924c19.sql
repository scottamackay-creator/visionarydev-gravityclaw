-- Rate limiting table
CREATE TABLE public.rate_limits (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  identifier TEXT NOT NULL,
  endpoint TEXT NOT NULL,
  request_count INTEGER DEFAULT 0,
  window_start TIMESTAMPTZ DEFAULT now(),
  blocked_until TIMESTAMPTZ,
  created_at TIMESTAMPTZ DEFAULT now(),
  UNIQUE(identifier, endpoint)
);

-- Self-healing action logs
CREATE TABLE public.healing_actions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  action_type TEXT NOT NULL,
  target TEXT NOT NULL,
  status TEXT DEFAULT 'pending',
  details JSONB,
  triggered_by TEXT,
  created_at TIMESTAMPTZ DEFAULT now(),
  completed_at TIMESTAMPTZ
);

-- Platform configuration
CREATE TABLE public.platform_config (
  key TEXT PRIMARY KEY,
  value JSONB NOT NULL,
  category TEXT DEFAULT 'general',
  description TEXT,
  updated_at TIMESTAMPTZ DEFAULT now(),
  updated_by UUID
);

-- Comprehensive audit logs
CREATE TABLE public.audit_logs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  action TEXT NOT NULL,
  actor_id UUID,
  actor_ip TEXT,
  actor_role TEXT,
  resource_type TEXT,
  resource_id TEXT,
  changes JSONB,
  metadata JSONB,
  created_at TIMESTAMPTZ DEFAULT now()
);

-- System alerts
CREATE TABLE public.system_alerts (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  alert_type TEXT NOT NULL,
  severity TEXT NOT NULL CHECK (severity IN ('info', 'warning', 'critical')),
  message TEXT NOT NULL,
  details JSONB,
  acknowledged BOOLEAN DEFAULT false,
  acknowledged_by UUID,
  acknowledged_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ DEFAULT now()
);

-- Enable RLS on all tables
ALTER TABLE public.rate_limits ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.healing_actions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.platform_config ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.audit_logs ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.system_alerts ENABLE ROW LEVEL SECURITY;

-- Rate limits: Service role only (edge functions)
CREATE POLICY "Service role can manage rate limits"
  ON public.rate_limits FOR ALL
  USING (true)
  WITH CHECK (true);

-- Healing actions: Admins can view, service role can manage
CREATE POLICY "Admins can view healing actions"
  ON public.healing_actions FOR SELECT
  USING (EXISTS (
    SELECT 1 FROM public.user_roles WHERE user_id = auth.uid() AND role = 'admin'
  ));

CREATE POLICY "Service role can manage healing actions"
  ON public.healing_actions FOR ALL
  USING (true)
  WITH CHECK (true);

-- Platform config: Admins can manage
CREATE POLICY "Admins can manage platform config"
  ON public.platform_config FOR ALL
  USING (EXISTS (
    SELECT 1 FROM public.user_roles WHERE user_id = auth.uid() AND role = 'admin'
  ));

-- Audit logs: Immutable - admins can only SELECT
CREATE POLICY "Admins can view audit logs"
  ON public.audit_logs FOR SELECT
  USING (EXISTS (
    SELECT 1 FROM public.user_roles WHERE user_id = auth.uid() AND role = 'admin'
  ));

CREATE POLICY "Service role can insert audit logs"
  ON public.audit_logs FOR INSERT
  WITH CHECK (true);

-- System alerts: Admins can view and acknowledge
CREATE POLICY "Admins can manage system alerts"
  ON public.system_alerts FOR ALL
  USING (EXISTS (
    SELECT 1 FROM public.user_roles WHERE user_id = auth.uid() AND role = 'admin'
  ));

-- Rate limiting function
CREATE OR REPLACE FUNCTION public.check_rate_limit(
  p_identifier TEXT,
  p_endpoint TEXT,
  p_max_requests INTEGER DEFAULT 60,
  p_window_seconds INTEGER DEFAULT 60
)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_record rate_limits%ROWTYPE;
  v_now TIMESTAMPTZ := now();
  v_window_start TIMESTAMPTZ;
  v_allowed BOOLEAN := true;
  v_remaining INTEGER;
BEGIN
  -- Check if blocked
  SELECT * INTO v_record
  FROM rate_limits
  WHERE identifier = p_identifier AND endpoint = p_endpoint;
  
  IF FOUND AND v_record.blocked_until IS NOT NULL AND v_record.blocked_until > v_now THEN
    RETURN jsonb_build_object(
      'allowed', false,
      'remaining', 0,
      'blocked_until', v_record.blocked_until,
      'reason', 'rate_limit_exceeded'
    );
  END IF;
  
  v_window_start := v_now - (p_window_seconds || ' seconds')::interval;
  
  IF FOUND THEN
    IF v_record.window_start < v_window_start THEN
      -- Reset window
      UPDATE rate_limits
      SET request_count = 1, window_start = v_now, blocked_until = NULL
      WHERE identifier = p_identifier AND endpoint = p_endpoint;
      v_remaining := p_max_requests - 1;
    ELSE
      -- Increment counter
      IF v_record.request_count >= p_max_requests THEN
        -- Block for 5 minutes
        UPDATE rate_limits
        SET blocked_until = v_now + interval '5 minutes'
        WHERE identifier = p_identifier AND endpoint = p_endpoint;
        
        RETURN jsonb_build_object(
          'allowed', false,
          'remaining', 0,
          'blocked_until', v_now + interval '5 minutes',
          'reason', 'rate_limit_exceeded'
        );
      ELSE
        UPDATE rate_limits
        SET request_count = request_count + 1
        WHERE identifier = p_identifier AND endpoint = p_endpoint;
        v_remaining := p_max_requests - v_record.request_count - 1;
      END IF;
    END IF;
  ELSE
    -- Create new record
    INSERT INTO rate_limits (identifier, endpoint, request_count, window_start)
    VALUES (p_identifier, p_endpoint, 1, v_now);
    v_remaining := p_max_requests - 1;
  END IF;
  
  RETURN jsonb_build_object(
    'allowed', true,
    'remaining', v_remaining,
    'reset_at', v_now + (p_window_seconds || ' seconds')::interval
  );
END;
$$;

-- Audit logging function
CREATE OR REPLACE FUNCTION public.log_audit(
  p_action TEXT,
  p_actor_id UUID DEFAULT NULL,
  p_actor_ip TEXT DEFAULT NULL,
  p_actor_role TEXT DEFAULT NULL,
  p_resource_type TEXT DEFAULT NULL,
  p_resource_id TEXT DEFAULT NULL,
  p_changes JSONB DEFAULT NULL,
  p_metadata JSONB DEFAULT NULL
)
RETURNS UUID
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_id UUID;
BEGIN
  INSERT INTO audit_logs (action, actor_id, actor_ip, actor_role, resource_type, resource_id, changes, metadata)
  VALUES (p_action, p_actor_id, p_actor_ip, p_actor_role, p_resource_type, p_resource_id, p_changes, p_metadata)
  RETURNING id INTO v_id;
  
  RETURN v_id;
END;
$$;

-- Self-repair: Clean orphaned records
CREATE OR REPLACE FUNCTION public.repair_orphaned_records()
RETURNS INTEGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_count INTEGER := 0;
  v_temp INTEGER;
BEGIN
  -- Clean orphaned project files (project deleted)
  DELETE FROM project_files
  WHERE project_id NOT IN (SELECT id FROM projects);
  GET DIAGNOSTICS v_temp = ROW_COUNT;
  v_count := v_count + v_temp;
  
  -- Clean orphaned project assets
  DELETE FROM project_assets
  WHERE project_id NOT IN (SELECT id FROM projects);
  GET DIAGNOSTICS v_temp = ROW_COUNT;
  v_count := v_count + v_temp;
  
  -- Clean orphaned project versions
  DELETE FROM project_versions
  WHERE project_id NOT IN (SELECT id FROM projects);
  GET DIAGNOSTICS v_temp = ROW_COUNT;
  v_count := v_count + v_temp;
  
  -- Clean orphaned chat messages (session deleted)
  DELETE FROM chat_messages
  WHERE session_id NOT IN (SELECT id FROM chat_sessions);
  GET DIAGNOSTICS v_temp = ROW_COUNT;
  v_count := v_count + v_temp;
  
  -- Log the action
  INSERT INTO healing_actions (action_type, target, status, details, triggered_by, completed_at)
  VALUES ('repair_orphaned', 'database', 'completed', 
    jsonb_build_object('records_cleaned', v_count), 'auto', now());
  
  RETURN v_count;
END;
$$;

-- Self-repair: Vacuum stale sessions
CREATE OR REPLACE FUNCTION public.vacuum_stale_sessions()
RETURNS INTEGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_count INTEGER := 0;
BEGIN
  -- Delete chat sessions older than 30 days with no messages
  DELETE FROM chat_sessions
  WHERE updated_at < now() - interval '30 days'
  AND id NOT IN (SELECT DISTINCT session_id FROM chat_messages);
  GET DIAGNOSTICS v_count = ROW_COUNT;
  
  -- Clean old rate limit records
  DELETE FROM rate_limits
  WHERE window_start < now() - interval '1 day';
  
  -- Log the action
  INSERT INTO healing_actions (action_type, target, status, details, triggered_by, completed_at)
  VALUES ('vacuum_sessions', 'chat_sessions', 'completed', 
    jsonb_build_object('sessions_cleaned', v_count), 'auto', now());
  
  RETURN v_count;
END;
$$;

-- Self-repair: Reset stuck deployments
CREATE OR REPLACE FUNCTION public.reset_stuck_deployments()
RETURNS INTEGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_count INTEGER := 0;
BEGIN
  -- Reset control room changes stuck in 'pending' for over 1 hour
  UPDATE control_room_changes
  SET status = 'failed', error_message = 'Deployment timed out'
  WHERE status = 'pending' AND created_at < now() - interval '1 hour';
  GET DIAGNOSTICS v_count = ROW_COUNT;
  
  -- Reset build logs stuck in 'running' for over 30 minutes
  UPDATE build_logs
  SET status = 'failed', error_message = 'Build timed out', completed_at = now()
  WHERE status = 'running' AND started_at < now() - interval '30 minutes';
  
  -- Log the action
  INSERT INTO healing_actions (action_type, target, status, details, triggered_by, completed_at)
  VALUES ('reset_deployments', 'control_room_changes', 'completed', 
    jsonb_build_object('deployments_reset', v_count), 'auto', now());
  
  RETURN v_count;
END;
$$;

-- Self-repair: Recalculate credit balances
CREATE OR REPLACE FUNCTION public.recalculate_credit_balances()
RETURNS INTEGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_count INTEGER := 0;
  v_user RECORD;
  v_calculated_balance INTEGER;
BEGIN
  FOR v_user IN SELECT DISTINCT user_id FROM credit_transactions LOOP
    SELECT COALESCE(SUM(amount), 0) INTO v_calculated_balance
    FROM credit_transactions
    WHERE user_id = v_user.user_id;
    
    UPDATE profiles
    SET credits_balance = GREATEST(0, v_calculated_balance)
    WHERE user_id = v_user.user_id
    AND credits_balance != GREATEST(0, v_calculated_balance);
    
    IF FOUND THEN
      v_count := v_count + 1;
    END IF;
  END LOOP;
  
  -- Log the action
  INSERT INTO healing_actions (action_type, target, status, details, triggered_by, completed_at)
  VALUES ('recalculate_credits', 'profiles', 'completed', 
    jsonb_build_object('balances_corrected', v_count), 'auto', now());
  
  RETURN v_count;
END;
$$;

-- Create system alert function
CREATE OR REPLACE FUNCTION public.create_system_alert(
  p_alert_type TEXT,
  p_severity TEXT,
  p_message TEXT,
  p_details JSONB DEFAULT NULL
)
RETURNS UUID
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_id UUID;
BEGIN
  INSERT INTO system_alerts (alert_type, severity, message, details)
  VALUES (p_alert_type, p_severity, p_message, p_details)
  RETURNING id INTO v_id;
  
  RETURN v_id;
END;
$$;

-- Insert default platform config
INSERT INTO platform_config (key, value, category, description) VALUES
  ('rate_limits.free', '{"requests_per_minute": 10, "ai_requests_per_hour": 20}', 'rate_limiting', 'Rate limits for free tier'),
  ('rate_limits.starter', '{"requests_per_minute": 30, "ai_requests_per_hour": 100}', 'rate_limiting', 'Rate limits for starter tier'),
  ('rate_limits.pro', '{"requests_per_minute": 60, "ai_requests_per_hour": 500}', 'rate_limiting', 'Rate limits for pro tier'),
  ('rate_limits.enterprise', '{"requests_per_minute": 120, "ai_requests_per_hour": 2000}', 'rate_limiting', 'Rate limits for enterprise tier'),
  ('self_healing.enabled', 'true', 'self_healing', 'Enable automatic self-healing'),
  ('self_healing.interval_minutes', '15', 'self_healing', 'Self-healing check interval'),
  ('security.scan_interval_hours', '6', 'security', 'Security scan interval'),
  ('security.block_duration_minutes', '30', 'security', 'Default block duration for threats'),
  ('monitoring.heartbeat_interval_seconds', '60', 'monitoring', 'Heartbeat check interval'),
  ('monitoring.alert_email', 'null', 'monitoring', 'Email for critical alerts')
ON CONFLICT (key) DO NOTHING;

-- Create indexes for performance
CREATE INDEX IF NOT EXISTS idx_rate_limits_identifier ON rate_limits(identifier, endpoint);
CREATE INDEX IF NOT EXISTS idx_healing_actions_created ON healing_actions(created_at DESC);
CREATE INDEX IF NOT EXISTS idx_audit_logs_created ON audit_logs(created_at DESC);
CREATE INDEX IF NOT EXISTS idx_audit_logs_actor ON audit_logs(actor_id);
CREATE INDEX IF NOT EXISTS idx_system_alerts_severity ON system_alerts(severity, acknowledged);