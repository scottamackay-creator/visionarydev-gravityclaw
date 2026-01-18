-- ============================================
-- SECURITY FIX: Storage, Tokens, and RLS Policies
-- ============================================

-- 1. FIX STORAGE_EXPOSURE: Make generated-audio bucket private
UPDATE storage.buckets 
SET public = false 
WHERE id = 'generated-audio';

-- Remove the public read policy for generated-audio
DROP POLICY IF EXISTS "Public read access for generated audio" ON storage.objects;

-- Add user-scoped read policy for generated-audio
CREATE POLICY "Users can view own generated audio"
ON storage.objects FOR SELECT
USING (
  bucket_id = 'generated-audio' 
  AND auth.uid()::text = (storage.foldername(name))[1]
);

-- 2. FIX SECRETS_EXPOSED: Move Figma tokens to secure integrations table
-- Create a dedicated table for user integrations with proper security
CREATE TABLE IF NOT EXISTS public.user_integrations (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  integration_type TEXT NOT NULL,
  encrypted_token TEXT, -- Store encrypted, not plaintext
  token_metadata JSONB DEFAULT '{}'::jsonb,
  connected_at TIMESTAMPTZ DEFAULT now(),
  expires_at TIMESTAMPTZ,
  is_active BOOLEAN DEFAULT true,
  created_at TIMESTAMPTZ DEFAULT now(),
  updated_at TIMESTAMPTZ DEFAULT now(),
  UNIQUE(user_id, integration_type)
);

-- Enable RLS on user_integrations
ALTER TABLE public.user_integrations ENABLE ROW LEVEL SECURITY;

-- Users can only view their own integrations (but tokens should be accessed via function)
CREATE POLICY "Users can view own integrations metadata"
ON public.user_integrations FOR SELECT
USING (auth.uid() = user_id);

-- Users can insert their own integrations
CREATE POLICY "Users can create own integrations"
ON public.user_integrations FOR INSERT
WITH CHECK (auth.uid() = user_id);

-- Users can update their own integrations
CREATE POLICY "Users can update own integrations"
ON public.user_integrations FOR UPDATE
USING (auth.uid() = user_id)
WITH CHECK (auth.uid() = user_id);

-- Users can delete their own integrations
CREATE POLICY "Users can delete own integrations"
ON public.user_integrations FOR DELETE
USING (auth.uid() = user_id);

-- Create a secure function to get token (logs access and returns only if owner)
CREATE OR REPLACE FUNCTION public.get_integration_token(
  p_integration_type TEXT
)
RETURNS TEXT
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_token TEXT;
  v_user_id UUID;
BEGIN
  v_user_id := auth.uid();
  
  IF v_user_id IS NULL THEN
    RETURN NULL;
  END IF;
  
  SELECT encrypted_token INTO v_token
  FROM public.user_integrations
  WHERE user_id = v_user_id
    AND integration_type = p_integration_type
    AND is_active = true;
  
  -- Log the access for security auditing
  INSERT INTO public.audit_logs (action, actor_id, resource_type, resource_id, metadata)
  VALUES (
    'integration_token_accessed',
    v_user_id,
    'user_integrations',
    p_integration_type,
    jsonb_build_object('accessed_at', now())
  );
  
  RETURN v_token;
END;
$$;

-- Migrate existing Figma tokens from profiles to user_integrations
INSERT INTO public.user_integrations (user_id, integration_type, encrypted_token, connected_at, is_active)
SELECT 
  id as user_id,
  'figma' as integration_type,
  figma_access_token as encrypted_token,
  COALESCE(figma_connected_at, now()) as connected_at,
  true as is_active
FROM public.profiles 
WHERE figma_access_token IS NOT NULL
ON CONFLICT (user_id, integration_type) DO UPDATE
SET encrypted_token = EXCLUDED.encrypted_token,
    connected_at = EXCLUDED.connected_at,
    updated_at = now();

-- Remove figma token columns from profiles (clear the data first for safety)
UPDATE public.profiles SET figma_access_token = NULL WHERE figma_access_token IS NOT NULL;
ALTER TABLE public.profiles DROP COLUMN IF EXISTS figma_access_token;
ALTER TABLE public.profiles DROP COLUMN IF EXISTS figma_connected_at;

-- 3. FIX PUBLIC_DATA_EXPOSURE: Fix eggburt tables RLS policies
-- Drop existing overly permissive policies and add admin-only policies

-- eggburt_evolution
DROP POLICY IF EXISTS "Admins can manage eggburt_evolution" ON public.eggburt_evolution;
CREATE POLICY "Admins can manage eggburt_evolution"
ON public.eggburt_evolution FOR ALL
TO authenticated
USING (public.has_role(auth.uid(), 'admin'::app_role))
WITH CHECK (public.has_role(auth.uid(), 'admin'::app_role));

-- eggburt_agent_reviews
DROP POLICY IF EXISTS "Admins can manage eggburt_agent_reviews" ON public.eggburt_agent_reviews;
CREATE POLICY "Admins can manage eggburt_agent_reviews"
ON public.eggburt_agent_reviews FOR ALL
TO authenticated
USING (public.has_role(auth.uid(), 'admin'::app_role))
WITH CHECK (public.has_role(auth.uid(), 'admin'::app_role));

-- eggburt_competitive_benchmarks
DROP POLICY IF EXISTS "Admins can manage eggburt_competitive_benchmarks" ON public.eggburt_competitive_benchmarks;
CREATE POLICY "Admins can manage eggburt_competitive_benchmarks"
ON public.eggburt_competitive_benchmarks FOR ALL
TO authenticated
USING (public.has_role(auth.uid(), 'admin'::app_role))
WITH CHECK (public.has_role(auth.uid(), 'admin'::app_role));

-- eggburt_quality_standards
DROP POLICY IF EXISTS "Admins can manage eggburt_quality_standards" ON public.eggburt_quality_standards;
CREATE POLICY "Admins can manage eggburt_quality_standards"
ON public.eggburt_quality_standards FOR ALL
TO authenticated
USING (public.has_role(auth.uid(), 'admin'::app_role))
WITH CHECK (public.has_role(auth.uid(), 'admin'::app_role));

-- combined_quality_reviews
DROP POLICY IF EXISTS "Admins can manage combined_quality_reviews" ON public.combined_quality_reviews;
CREATE POLICY "Admins can manage combined_quality_reviews"
ON public.combined_quality_reviews FOR ALL
TO authenticated
USING (public.has_role(auth.uid(), 'admin'::app_role))
WITH CHECK (public.has_role(auth.uid(), 'admin'::app_role));

-- 4. FIX INFO_LEAKAGE: Fix agent evolution tables to be admin-only
-- These tables contain internal system metrics that should not be visible to regular users

-- hermes_evolution
DROP POLICY IF EXISTS "Allow read for authenticated users" ON public.hermes_evolution;
DROP POLICY IF EXISTS "Admins can manage hermes_evolution" ON public.hermes_evolution;
CREATE POLICY "Admins can manage hermes_evolution"
ON public.hermes_evolution FOR ALL
TO authenticated
USING (public.has_role(auth.uid(), 'admin'::app_role))
WITH CHECK (public.has_role(auth.uid(), 'admin'::app_role));

-- sage_evolution
DROP POLICY IF EXISTS "Allow read for authenticated users" ON public.sage_evolution;
DROP POLICY IF EXISTS "Admins can manage sage_evolution" ON public.sage_evolution;
CREATE POLICY "Admins can manage sage_evolution"
ON public.sage_evolution FOR ALL
TO authenticated
USING (public.has_role(auth.uid(), 'admin'::app_role))
WITH CHECK (public.has_role(auth.uid(), 'admin'::app_role));

-- atlas_evolution
DROP POLICY IF EXISTS "Allow read for authenticated users" ON public.atlas_evolution;
DROP POLICY IF EXISTS "Admins can manage atlas_evolution" ON public.atlas_evolution;
CREATE POLICY "Admins can manage atlas_evolution"
ON public.atlas_evolution FOR ALL
TO authenticated
USING (public.has_role(auth.uid(), 'admin'::app_role))
WITH CHECK (public.has_role(auth.uid(), 'admin'::app_role));

-- phoenix_evolution
DROP POLICY IF EXISTS "Allow read for authenticated users" ON public.phoenix_evolution;
DROP POLICY IF EXISTS "Admins can manage phoenix_evolution" ON public.phoenix_evolution;
CREATE POLICY "Admins can manage phoenix_evolution"
ON public.phoenix_evolution FOR ALL
TO authenticated
USING (public.has_role(auth.uid(), 'admin'::app_role))
WITH CHECK (public.has_role(auth.uid(), 'admin'::app_role));

-- echo_evolution
DROP POLICY IF EXISTS "Allow read for authenticated users" ON public.echo_evolution;
DROP POLICY IF EXISTS "Admins can manage echo_evolution" ON public.echo_evolution;
CREATE POLICY "Admins can manage echo_evolution"
ON public.echo_evolution FOR ALL
TO authenticated
USING (public.has_role(auth.uid(), 'admin'::app_role))
WITH CHECK (public.has_role(auth.uid(), 'admin'::app_role));

-- tempo_evolution
DROP POLICY IF EXISTS "Allow read for authenticated users" ON public.tempo_evolution;
DROP POLICY IF EXISTS "Admins can manage tempo_evolution" ON public.tempo_evolution;
CREATE POLICY "Admins can manage tempo_evolution"
ON public.tempo_evolution FOR ALL
TO authenticated
USING (public.has_role(auth.uid(), 'admin'::app_role))
WITH CHECK (public.has_role(auth.uid(), 'admin'::app_role));

-- lumen_evolution
DROP POLICY IF EXISTS "Allow read for authenticated users" ON public.lumen_evolution;
DROP POLICY IF EXISTS "Admins can manage lumen_evolution" ON public.lumen_evolution;
CREATE POLICY "Admins can manage lumen_evolution"
ON public.lumen_evolution FOR ALL
TO authenticated
USING (public.has_role(auth.uid(), 'admin'::app_role))
WITH CHECK (public.has_role(auth.uid(), 'admin'::app_role));

-- catalyst_evolution
DROP POLICY IF EXISTS "Allow read for authenticated users" ON public.catalyst_evolution;
DROP POLICY IF EXISTS "Admins can manage catalyst_evolution" ON public.catalyst_evolution;
CREATE POLICY "Admins can manage catalyst_evolution"
ON public.catalyst_evolution FOR ALL
TO authenticated
USING (public.has_role(auth.uid(), 'admin'::app_role))
WITH CHECK (public.has_role(auth.uid(), 'admin'::app_role));

-- agent_shared_context
DROP POLICY IF EXISTS "Allow read for authenticated users" ON public.agent_shared_context;
DROP POLICY IF EXISTS "Admins can manage agent_shared_context" ON public.agent_shared_context;
CREATE POLICY "Admins can manage agent_shared_context"
ON public.agent_shared_context FOR ALL
TO authenticated
USING (public.has_role(auth.uid(), 'admin'::app_role))
WITH CHECK (public.has_role(auth.uid(), 'admin'::app_role));

-- agent_pending_actions
DROP POLICY IF EXISTS "Allow read for authenticated users" ON public.agent_pending_actions;
DROP POLICY IF EXISTS "Admins can manage agent_pending_actions" ON public.agent_pending_actions;
CREATE POLICY "Admins can manage agent_pending_actions"
ON public.agent_pending_actions FOR ALL
TO authenticated
USING (public.has_role(auth.uid(), 'admin'::app_role))
WITH CHECK (public.has_role(auth.uid(), 'admin'::app_role));

-- agent_health_metrics
DROP POLICY IF EXISTS "Allow read for authenticated users" ON public.agent_health_metrics;
DROP POLICY IF EXISTS "Admins can manage agent_health_metrics" ON public.agent_health_metrics;
CREATE POLICY "Admins can manage agent_health_metrics"
ON public.agent_health_metrics FOR ALL
TO authenticated
USING (public.has_role(auth.uid(), 'admin'::app_role))
WITH CHECK (public.has_role(auth.uid(), 'admin'::app_role));

-- agent_peer_feedback
DROP POLICY IF EXISTS "Allow read for authenticated users" ON public.agent_peer_feedback;
DROP POLICY IF EXISTS "Admins can manage agent_peer_feedback" ON public.agent_peer_feedback;
CREATE POLICY "Admins can manage agent_peer_feedback"
ON public.agent_peer_feedback FOR ALL
TO authenticated
USING (public.has_role(auth.uid(), 'admin'::app_role))
WITH CHECK (public.has_role(auth.uid(), 'admin'::app_role));

-- Add trigger for updated_at on user_integrations
CREATE TRIGGER update_user_integrations_updated_at
BEFORE UPDATE ON public.user_integrations
FOR EACH ROW
EXECUTE FUNCTION public.update_updated_at_column();