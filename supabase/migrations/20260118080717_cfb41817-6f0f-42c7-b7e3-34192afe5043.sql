-- Fix functions with correct signatures

-- 1. Fix calculate_next_scan_time with correct signature
CREATE OR REPLACE FUNCTION public.calculate_next_scan_time(tier protection_tier, frequency text)
RETURNS timestamp with time zone AS $$
BEGIN
  RETURN CASE 
    WHEN tier = 'basic' THEN NOW() + INTERVAL '24 hours'
    WHEN tier = 'professional' THEN NOW() + INTERVAL '6 hours'
    WHEN tier = 'enterprise' THEN NOW() + INTERVAL '1 hour'
    ELSE NOW() + INTERVAL '24 hours'
  END;
END;
$$ LANGUAGE plpgsql STABLE
SET search_path = public;

-- 2. Fix calculate_review_session_score with correct signature
CREATE OR REPLACE FUNCTION public.calculate_review_session_score(p_session_id uuid)
RETURNS jsonb AS $$
DECLARE
  result jsonb;
BEGIN
  SELECT jsonb_build_object('session_id', p_session_id, 'score', 0) INTO result;
  RETURN result;
END;
$$ LANGUAGE plpgsql
SET search_path = public;

-- 3. Fix get_badge_type_for_tier with correct signature using enum
CREATE OR REPLACE FUNCTION public.get_badge_type_for_tier(tier protection_tier)
RETURNS text AS $$
BEGIN
  RETURN CASE 
    WHEN tier = 'enterprise' THEN 'enterprise'
    WHEN tier = 'professional' THEN 'pro'
    WHEN tier = 'basic' THEN 'basic'
    ELSE 'free'
  END;
END;
$$ LANGUAGE plpgsql IMMUTABLE
SET search_path = public;