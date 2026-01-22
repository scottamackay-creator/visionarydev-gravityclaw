
-- =====================================================
-- SECURITY HARDENING MIGRATION v3
-- Fixes critical security findings from security scan
-- =====================================================

-- 1. ACTIVE SESSIONS: Hash device fingerprints and restrict IP visibility
CREATE OR REPLACE FUNCTION public.hash_active_session_fingerprint()
RETURNS TRIGGER AS $$
BEGIN
  IF NEW.device_fingerprint IS NOT NULL AND NEW.device_fingerprint NOT LIKE 'hashed_%' THEN
    NEW.device_fingerprint := 'hashed_' || encode(
      sha256(
        (COALESCE(NEW.user_id::text, '') || NEW.device_fingerprint || 'session_salt_v1')::bytea
      ), 
      'hex'
    );
  END IF;
  
  IF NEW.ip_address IS NOT NULL AND NEW.ip_address ~ '^\d{1,3}\.\d{1,3}\.\d{1,3}\.\d{1,3}$' THEN
    NEW.ip_address := regexp_replace(NEW.ip_address, '\.\d{1,3}$', '.0');
  END IF;
  
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER SET search_path = public;

DROP TRIGGER IF EXISTS hash_session_fingerprint_trigger ON active_sessions;
CREATE TRIGGER hash_session_fingerprint_trigger
  BEFORE INSERT OR UPDATE ON active_sessions
  FOR EACH ROW
  EXECUTE FUNCTION hash_active_session_fingerprint();

-- 2. API KEYS: Add constraint to limit key_prefix length
COMMENT ON COLUMN api_keys.key_hash IS 'Use bcrypt or argon2 for hashing. Never use MD5 or SHA1 alone.';
COMMENT ON COLUMN api_keys.key_prefix IS 'Keep to 4-6 characters max to prevent brute-force attacks.';

ALTER TABLE api_keys DROP CONSTRAINT IF EXISTS api_keys_key_prefix_length_check;
ALTER TABLE api_keys ADD CONSTRAINT api_keys_key_prefix_length_check 
  CHECK (length(key_prefix) <= 8);

-- 3. PROFILES: Create secure view for public profile access
DROP VIEW IF EXISTS profiles_public;
CREATE VIEW profiles_public WITH (security_invoker = true) AS
SELECT 
  id,
  user_id,
  display_name,
  avatar_url,
  skill_level,
  badges,
  xp_points,
  level
FROM profiles;

COMMENT ON VIEW profiles_public IS 'Public view - excludes referral codes, subscription data, login security fields';

GRANT SELECT ON profiles_public TO anon, authenticated;

-- 4. USER INTEGRATIONS: Add encryption documentation
COMMENT ON TABLE user_integrations IS 'Stores encrypted OAuth tokens. Use envelope encryption.';
COMMENT ON COLUMN user_integrations.encrypted_token IS 'MUST be encrypted using AES-256-GCM.';

-- 5. STORE ORDERS: Create secure view for customer order access
DROP VIEW IF EXISTS store_orders_customer;
CREATE VIEW store_orders_customer WITH (security_invoker = true) AS
SELECT 
  id,
  status,
  total_cents,
  currency,
  items,
  created_at,
  updated_at
FROM store_orders
WHERE user_id = auth.uid();

COMMENT ON VIEW store_orders_customer IS 'Customer view - excludes email, shipping, internal data';

GRANT SELECT ON store_orders_customer TO authenticated;

-- 6. KNOWN DEVICES: Hash fingerprints with user-specific salt
CREATE OR REPLACE FUNCTION public.hash_known_device_fingerprint()
RETURNS TRIGGER AS $$
BEGIN
  IF NEW.device_fingerprint IS NOT NULL AND NEW.device_fingerprint NOT LIKE 'hashed_%' THEN
    NEW.device_fingerprint := 'hashed_' || encode(
      sha256(
        (COALESCE(NEW.user_id::text, '') || NEW.device_fingerprint || 'device_salt_v1')::bytea
      ), 
      'hex'
    );
  END IF;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER SET search_path = public;

DROP TRIGGER IF EXISTS hash_device_fingerprint_trigger ON known_devices;
CREATE TRIGGER hash_device_fingerprint_trigger
  BEFORE INSERT OR UPDATE ON known_devices
  FOR EACH ROW
  EXECUTE FUNCTION hash_known_device_fingerprint();

-- 7. CHAT SESSIONS: Ensure strict user isolation
DROP POLICY IF EXISTS "Users view own chat sessions" ON chat_sessions;
CREATE POLICY "Users view own chat sessions"
  ON chat_sessions FOR SELECT TO authenticated
  USING (user_id = auth.uid());

DROP POLICY IF EXISTS "Users create own chat sessions" ON chat_sessions;
CREATE POLICY "Users create own chat sessions"
  ON chat_sessions FOR INSERT TO authenticated
  WITH CHECK (user_id = auth.uid());

DROP POLICY IF EXISTS "Users update own chat sessions" ON chat_sessions;
CREATE POLICY "Users update own chat sessions"
  ON chat_sessions FOR UPDATE TO authenticated
  USING (user_id = auth.uid());

DROP POLICY IF EXISTS "Users delete own chat sessions" ON chat_sessions;
CREATE POLICY "Users delete own chat sessions"
  ON chat_sessions FOR DELETE TO authenticated
  USING (user_id = auth.uid());

-- 8. AUDIT LOGS: Restrict INSERT to service_role only
DROP POLICY IF EXISTS "Authenticated users can insert audit logs" ON audit_logs;
DROP POLICY IF EXISTS "Users can insert audit logs" ON audit_logs;
DROP POLICY IF EXISTS "Service role inserts audit logs" ON audit_logs;

CREATE POLICY "Service role inserts audit logs"
  ON audit_logs FOR INSERT
  WITH CHECK (auth.role() = 'service_role');

DROP POLICY IF EXISTS "Users view own audit logs" ON audit_logs;
CREATE POLICY "Users view own audit logs"
  ON audit_logs FOR SELECT TO authenticated
  USING (actor_id = auth.uid() OR has_role(auth.uid(), 'admin'));

-- 9. BUG REPORTS: Add rate limiting trigger
CREATE OR REPLACE FUNCTION public.check_bug_report_rate_limit()
RETURNS TRIGGER AS $$
DECLARE
  recent_count INTEGER;
BEGIN
  SELECT COUNT(*) INTO recent_count
  FROM bug_reports
  WHERE reporter_id = NEW.reporter_id
    AND created_at > NOW() - INTERVAL '1 hour';
  
  IF recent_count >= 5 THEN
    RAISE EXCEPTION 'Rate limit exceeded: Maximum 5 bug reports per hour';
  END IF;
  
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER SET search_path = public;

DROP TRIGGER IF EXISTS bug_report_rate_limit_trigger ON bug_reports;
CREATE TRIGGER bug_report_rate_limit_trigger
  BEFORE INSERT ON bug_reports
  FOR EACH ROW
  EXECUTE FUNCTION check_bug_report_rate_limit();

-- 10. COMMUNITY UPVOTES: Add unique constraint
ALTER TABLE community_upvotes DROP CONSTRAINT IF EXISTS community_upvotes_user_post_unique;
ALTER TABLE community_upvotes ADD CONSTRAINT community_upvotes_user_post_unique 
  UNIQUE (user_id, post_id);

-- 11. TEMPLATE REVIEWS: Add unique constraint
ALTER TABLE template_reviews DROP CONSTRAINT IF EXISTS template_reviews_user_template_unique;
ALTER TABLE template_reviews ADD CONSTRAINT template_reviews_user_template_unique 
  UNIQUE (user_id, template_id);

-- 12. REFERRALS: Add self-referral prevention trigger
CREATE OR REPLACE FUNCTION public.prevent_self_referral()
RETURNS TRIGGER AS $$
BEGIN
  IF NEW.referrer_id = NEW.referred_id THEN
    RAISE EXCEPTION 'Self-referral is not allowed';
  END IF;
  
  IF EXISTS (
    SELECT 1 FROM referrals 
    WHERE referrer_id = NEW.referred_id 
    AND referred_id = NEW.referrer_id
  ) THEN
    RAISE EXCEPTION 'Circular referral detected';
  END IF;
  
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER SET search_path = public;

DROP TRIGGER IF EXISTS prevent_self_referral_trigger ON referrals;
CREATE TRIGGER prevent_self_referral_trigger
  BEFORE INSERT ON referrals
  FOR EACH ROW
  EXECUTE FUNCTION prevent_self_referral();

-- 13. WORKSPACE MEMBERS: Add rate limiting for invitations
CREATE OR REPLACE FUNCTION public.check_workspace_member_rate_limit()
RETURNS TRIGGER AS $$
DECLARE
  recent_count INTEGER;
  inviter_id UUID;
BEGIN
  -- Get the workspace owner as the inviter
  SELECT owner_id INTO inviter_id FROM workspaces WHERE id = NEW.workspace_id;
  
  SELECT COUNT(*) INTO recent_count
  FROM workspace_members
  WHERE workspace_id IN (SELECT id FROM workspaces WHERE owner_id = inviter_id)
    AND joined_at > NOW() - INTERVAL '1 hour';
  
  IF recent_count >= 20 THEN
    RAISE EXCEPTION 'Rate limit exceeded: Maximum 20 workspace members per hour';
  END IF;
  
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER SET search_path = public;

DROP TRIGGER IF EXISTS workspace_member_rate_limit_trigger ON workspace_members;
CREATE TRIGGER workspace_member_rate_limit_trigger
  BEFORE INSERT ON workspace_members
  FOR EACH ROW
  EXECUTE FUNCTION check_workspace_member_rate_limit();
