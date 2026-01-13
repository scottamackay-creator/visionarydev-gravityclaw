-- Fix whitelabel_configs to use owner_id column

DO $$
BEGIN
  IF EXISTS (SELECT FROM pg_tables WHERE schemaname = 'public' AND tablename = 'whitelabel_configs') THEN
    -- Drop incorrect policies
    EXECUTE 'DROP POLICY IF EXISTS "Users can view own whitelabel configs" ON public.whitelabel_configs';
    EXECUTE 'DROP POLICY IF EXISTS "Users can manage own whitelabel configs" ON public.whitelabel_configs';
    
    -- Create correct policies using owner_id
    EXECUTE 'CREATE POLICY "Owners can view own whitelabel configs" ON public.whitelabel_configs FOR SELECT TO authenticated USING (owner_id = auth.uid())';
    EXECUTE 'CREATE POLICY "Owners can manage own whitelabel configs" ON public.whitelabel_configs FOR ALL TO authenticated USING (owner_id = auth.uid()) WITH CHECK (owner_id = auth.uid())';
  END IF;
END
$$;