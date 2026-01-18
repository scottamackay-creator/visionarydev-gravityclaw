-- CRITICAL SECURITY FIX: Revoke public access to credit manipulation functions
-- These functions must ONLY be callable by service_role (Edge Functions)

-- Revoke access from all public roles for consume_credits
REVOKE EXECUTE ON FUNCTION public.consume_credits(uuid, integer, text, jsonb) FROM PUBLIC;
REVOKE EXECUTE ON FUNCTION public.consume_credits(uuid, integer, text, jsonb) FROM anon;
REVOKE EXECUTE ON FUNCTION public.consume_credits(uuid, integer, text, jsonb) FROM authenticated;

-- Revoke access from all public roles for add_credits
REVOKE EXECUTE ON FUNCTION public.add_credits(uuid, integer, text, text, jsonb) FROM PUBLIC;
REVOKE EXECUTE ON FUNCTION public.add_credits(uuid, integer, text, text, jsonb) FROM anon;
REVOKE EXECUTE ON FUNCTION public.add_credits(uuid, integer, text, text, jsonb) FROM authenticated;

-- Revoke access from all public roles for claim_daily_bonus
REVOKE EXECUTE ON FUNCTION public.claim_daily_bonus(uuid) FROM PUBLIC;
REVOKE EXECUTE ON FUNCTION public.claim_daily_bonus(uuid) FROM anon;
REVOKE EXECUTE ON FUNCTION public.claim_daily_bonus(uuid) FROM authenticated;

-- Grant only to service_role (for Edge Functions to call)
GRANT EXECUTE ON FUNCTION public.consume_credits(uuid, integer, text, jsonb) TO service_role;
GRANT EXECUTE ON FUNCTION public.add_credits(uuid, integer, text, text, jsonb) TO service_role;
GRANT EXECUTE ON FUNCTION public.claim_daily_bonus(uuid) TO service_role;

-- Create API key rate limiting table for tracking validation attempts
CREATE TABLE IF NOT EXISTS public.api_key_validation_attempts (
    id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    ip_address text NOT NULL,
    attempted_at timestamp with time zone NOT NULL DEFAULT now(),
    key_prefix text,
    success boolean DEFAULT false
);

-- Add index for efficient rate limit queries
CREATE INDEX IF NOT EXISTS idx_api_key_attempts_ip_time 
ON public.api_key_validation_attempts(ip_address, attempted_at DESC);

-- Enable RLS on rate limiting table
ALTER TABLE public.api_key_validation_attempts ENABLE ROW LEVEL SECURITY;

-- Only service_role can access this table (Edge Functions)
CREATE POLICY "Service role only access"
ON public.api_key_validation_attempts
FOR ALL
USING (false)
WITH CHECK (false);

-- Auto-cleanup old records (older than 1 hour)
CREATE OR REPLACE FUNCTION public.cleanup_old_api_attempts()
RETURNS void
LANGUAGE sql
SECURITY DEFINER
SET search_path = public
AS $$
  DELETE FROM public.api_key_validation_attempts
  WHERE attempted_at < now() - interval '1 hour';
$$;