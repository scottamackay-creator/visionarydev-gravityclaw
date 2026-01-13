-- Security Hardening Migration - Final Part
-- Completing remaining policies

-- =====================================================
-- 8. WHITELABEL_CONFIGS - Based on user_id instead
-- =====================================================

DO $$
BEGIN
  IF EXISTS (SELECT FROM pg_tables WHERE schemaname = 'public' AND tablename = 'whitelabel_configs') THEN
    EXECUTE 'ALTER TABLE public.whitelabel_configs ENABLE ROW LEVEL SECURITY';
    EXECUTE 'DROP POLICY IF EXISTS "Users can view own whitelabel configs" ON public.whitelabel_configs';
    EXECUTE 'DROP POLICY IF EXISTS "Users can manage own whitelabel configs" ON public.whitelabel_configs';
    -- Check if user_id column exists
    IF EXISTS (SELECT FROM information_schema.columns WHERE table_name = 'whitelabel_configs' AND column_name = 'user_id') THEN
      EXECUTE 'CREATE POLICY "Users can view own whitelabel configs" ON public.whitelabel_configs FOR SELECT TO authenticated USING (user_id = auth.uid())';
      EXECUTE 'CREATE POLICY "Users can manage own whitelabel configs" ON public.whitelabel_configs FOR ALL TO authenticated USING (user_id = auth.uid()) WITH CHECK (user_id = auth.uid())';
    END IF;
    -- Admins can access all
    EXECUTE 'DROP POLICY IF EXISTS "Admins can view all whitelabel configs" ON public.whitelabel_configs';
    EXECUTE 'CREATE POLICY "Admins can view all whitelabel configs" ON public.whitelabel_configs FOR SELECT TO authenticated USING (public.has_role(auth.uid(), ''admin''))';
  END IF;
END
$$;

-- =====================================================
-- 9. AUDIT/SECURITY TABLES - Admin only read
-- =====================================================

DROP POLICY IF EXISTS "Admins can view audit logs" ON public.audit_logs;
CREATE POLICY "Admins can view audit logs"
ON public.audit_logs
FOR SELECT
TO authenticated
USING (public.has_role(auth.uid(), 'admin'));

-- Security events
DO $$
BEGIN
  IF EXISTS (SELECT FROM pg_tables WHERE schemaname = 'public' AND tablename = 'security_events') THEN
    EXECUTE 'DROP POLICY IF EXISTS "Admins can view security events" ON public.security_events';
    EXECUTE 'CREATE POLICY "Admins can view security events" ON public.security_events FOR SELECT TO authenticated USING (public.has_role(auth.uid(), ''admin''))';
  END IF;
END
$$;

-- Security scans
DO $$
BEGIN
  IF EXISTS (SELECT FROM pg_tables WHERE schemaname = 'public' AND tablename = 'security_scans') THEN
    EXECUTE 'DROP POLICY IF EXISTS "Admins can view security scans" ON public.security_scans';
    EXECUTE 'CREATE POLICY "Admins can view security scans" ON public.security_scans FOR SELECT TO authenticated USING (public.has_role(auth.uid(), ''admin''))';
  END IF;
END
$$;

-- Blocked entities
DROP POLICY IF EXISTS "Admins can view blocked entities" ON public.blocked_entities;
DROP POLICY IF EXISTS "Admins can manage blocked entities" ON public.blocked_entities;

CREATE POLICY "Admins can view blocked entities"
ON public.blocked_entities
FOR SELECT
TO authenticated
USING (public.has_role(auth.uid(), 'admin'));

CREATE POLICY "Admins can manage blocked entities"
ON public.blocked_entities
FOR ALL
TO authenticated
USING (public.has_role(auth.uid(), 'admin'))
WITH CHECK (public.has_role(auth.uid(), 'admin'));