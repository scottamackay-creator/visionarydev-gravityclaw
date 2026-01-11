-- Fix DEFINER_OR_RPC_BYPASS: Revoke public access to sensitive security functions
-- These functions should ONLY be callable by service_role (edge functions)

-- Revoke EXECUTE from PUBLIC on track_failed_login
REVOKE EXECUTE ON FUNCTION public.track_failed_login(uuid, text) FROM PUBLIC;
REVOKE EXECUTE ON FUNCTION public.track_failed_login(uuid, text) FROM anon;
REVOKE EXECUTE ON FUNCTION public.track_failed_login(uuid, text) FROM authenticated;

-- Revoke EXECUTE from PUBLIC on reset_login_attempts
REVOKE EXECUTE ON FUNCTION public.reset_login_attempts(uuid) FROM PUBLIC;
REVOKE EXECUTE ON FUNCTION public.reset_login_attempts(uuid) FROM anon;
REVOKE EXECUTE ON FUNCTION public.reset_login_attempts(uuid) FROM authenticated;

-- Grant EXECUTE only to service_role (used by edge functions)
GRANT EXECUTE ON FUNCTION public.track_failed_login(uuid, text) TO service_role;
GRANT EXECUTE ON FUNCTION public.reset_login_attempts(uuid) TO service_role;

-- Fix STORAGE_EXPOSURE: Make project-assets bucket private and remove overly permissive policy
-- The published-projects bucket stays public (intentional for serving published sites)

-- Make project-assets bucket private
UPDATE storage.buckets SET public = false WHERE id = 'project-assets';

-- Drop the overly permissive "Anyone can view" policy if it exists
DROP POLICY IF EXISTS "Anyone can view project assets" ON storage.objects;

-- Ensure only authenticated users can view their own assets
-- (keeping existing user-scoped policies from migration 20260109065917)