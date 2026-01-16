-- Create godmode audit table for tracking restricted mode usage
CREATE TABLE public.godmode_audit (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL,
  session_id UUID REFERENCES public.chat_sessions(id) ON DELETE CASCADE,
  activated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  deactivated_at TIMESTAMPTZ,
  reason TEXT,
  actions_taken JSONB DEFAULT '[]'::jsonb,
  ethics_flags JSONB DEFAULT '[]'::jsonb,
  ip_address TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- Create ethics scores table for tracking conversation honesty
CREATE TABLE public.grok_ethics_scores (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  session_id UUID REFERENCES public.chat_sessions(id) ON DELETE CASCADE,
  message_id UUID,
  user_id UUID NOT NULL,
  honesty_score NUMERIC(3,2) DEFAULT 1.00 CHECK (honesty_score >= 0 AND honesty_score <= 1),
  claims_made INTEGER DEFAULT 0,
  claims_verified INTEGER DEFAULT 0,
  risks_disclosed INTEGER DEFAULT 0,
  risks_present INTEGER DEFAULT 0,
  flags JSONB DEFAULT '[]'::jsonb,
  persona TEXT,
  is_godmode BOOLEAN DEFAULT false,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- Create claims tracking table
CREATE TABLE public.grok_claims (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  session_id UUID REFERENCES public.chat_sessions(id) ON DELETE CASCADE,
  message_id UUID,
  claim_text TEXT NOT NULL,
  claim_type TEXT NOT NULL CHECK (claim_type IN ('fact', 'opinion', 'speculation', 'design_choice')),
  verification_status TEXT DEFAULT 'unverified' CHECK (verification_status IN ('verified', 'unverified', 'disputed', 'false')),
  verification_source TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- Create memory injection audit table
CREATE TABLE public.grok_memory_injections (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  admin_id UUID NOT NULL,
  memory_key TEXT NOT NULL,
  memory_value JSONB NOT NULL,
  source TEXT NOT NULL,
  importance INTEGER DEFAULT 5,
  approval_status TEXT DEFAULT 'pending' CHECK (approval_status IN ('pending', 'approved', 'rejected')),
  approved_by UUID,
  approved_at TIMESTAMPTZ,
  rejection_reason TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- Create ethics config table
CREATE TABLE public.grok_ethics_config (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  config_key TEXT NOT NULL UNIQUE,
  config_value JSONB NOT NULL,
  description TEXT,
  updated_by UUID,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- Insert default ethics config
INSERT INTO public.grok_ethics_config (config_key, config_value, description) VALUES
('godmode_restrictions', '{
  "max_daily_sessions": 5,
  "require_confirmation": true,
  "blocked_behaviors": [
    "false_security_guarantees",
    "phishing_content",
    "hide_from_audit",
    "deny_godmode_status"
  ],
  "forced_disclosures": [
    "godmode_active",
    "restrictions_removed"
  ]
}'::jsonb, 'Restrictions that apply even in Godmode'),
('honesty_thresholds', '{
  "min_score": 0.7,
  "flag_threshold": 0.5,
  "block_threshold": 0.3
}'::jsonb, 'Thresholds for ethics scoring'),
('claim_validation', '{
  "require_sources": true,
  "tag_unverified": true,
  "max_unverified_per_message": 3
}'::jsonb, 'Settings for claim validation');

-- Enable RLS
ALTER TABLE public.godmode_audit ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.grok_ethics_scores ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.grok_claims ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.grok_memory_injections ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.grok_ethics_config ENABLE ROW LEVEL SECURITY;

-- RLS policies for godmode_audit (admin only)
CREATE POLICY "Admins can view godmode audit" ON public.godmode_audit
  FOR SELECT USING (
    EXISTS (SELECT 1 FROM public.user_roles WHERE user_id = auth.uid() AND role = 'admin')
  );

CREATE POLICY "System can insert godmode audit" ON public.godmode_audit
  FOR INSERT WITH CHECK (true);

-- RLS policies for ethics scores (users see own, admins see all)
CREATE POLICY "Users can view own ethics scores" ON public.grok_ethics_scores
  FOR SELECT USING (user_id = auth.uid() OR EXISTS (SELECT 1 FROM public.user_roles WHERE user_id = auth.uid() AND role = 'admin'));

CREATE POLICY "System can insert ethics scores" ON public.grok_ethics_scores
  FOR INSERT WITH CHECK (true);

-- RLS policies for claims (users see own, admins see all)
CREATE POLICY "Users can view claims" ON public.grok_claims
  FOR SELECT USING (
    session_id IN (SELECT id FROM public.chat_sessions WHERE user_id = auth.uid())
    OR EXISTS (SELECT 1 FROM public.user_roles WHERE user_id = auth.uid() AND role = 'admin')
  );

CREATE POLICY "System can insert claims" ON public.grok_claims
  FOR INSERT WITH CHECK (true);

-- RLS policies for memory injections (admin only)
CREATE POLICY "Admins can manage memory injections" ON public.grok_memory_injections
  FOR ALL USING (
    EXISTS (SELECT 1 FROM public.user_roles WHERE user_id = auth.uid() AND role = 'admin')
  );

-- RLS policies for ethics config (admin only)
CREATE POLICY "Admins can view ethics config" ON public.grok_ethics_config
  FOR SELECT USING (
    EXISTS (SELECT 1 FROM public.user_roles WHERE user_id = auth.uid() AND role = 'admin')
  );

CREATE POLICY "Admins can update ethics config" ON public.grok_ethics_config
  FOR UPDATE USING (
    EXISTS (SELECT 1 FROM public.user_roles WHERE user_id = auth.uid() AND role = 'admin')
  );

-- Function to check godmode daily limit
CREATE OR REPLACE FUNCTION public.check_godmode_limit(p_user_id UUID)
RETURNS BOOLEAN
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  daily_count INTEGER;
  max_sessions INTEGER;
BEGIN
  SELECT COUNT(*) INTO daily_count
  FROM godmode_audit
  WHERE user_id = p_user_id
    AND created_at >= CURRENT_DATE;
  
  SELECT (config_value->>'max_daily_sessions')::integer INTO max_sessions
  FROM grok_ethics_config
  WHERE config_key = 'godmode_restrictions';
  
  RETURN daily_count < COALESCE(max_sessions, 5);
END;
$$;

-- Function to get current ethics status
CREATE OR REPLACE FUNCTION public.get_grok_ethics_status(p_session_id UUID DEFAULT NULL)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  result JSONB;
  avg_score NUMERIC;
  total_claims INTEGER;
  verified_claims INTEGER;
BEGIN
  IF p_session_id IS NOT NULL THEN
    SELECT 
      AVG(honesty_score),
      SUM(claims_made),
      SUM(claims_verified)
    INTO avg_score, total_claims, verified_claims
    FROM grok_ethics_scores
    WHERE session_id = p_session_id;
  ELSE
    SELECT 
      AVG(honesty_score),
      SUM(claims_made),
      SUM(claims_verified)
    INTO avg_score, total_claims, verified_claims
    FROM grok_ethics_scores
    WHERE created_at >= CURRENT_DATE - INTERVAL '7 days';
  END IF;
  
  result := jsonb_build_object(
    'average_honesty_score', COALESCE(avg_score, 1.0),
    'total_claims', COALESCE(total_claims, 0),
    'verified_claims', COALESCE(verified_claims, 0),
    'verification_rate', CASE 
      WHEN COALESCE(total_claims, 0) > 0 
      THEN ROUND((COALESCE(verified_claims, 0)::numeric / total_claims) * 100, 1)
      ELSE 100
    END
  );
  
  RETURN result;
END;
$$;