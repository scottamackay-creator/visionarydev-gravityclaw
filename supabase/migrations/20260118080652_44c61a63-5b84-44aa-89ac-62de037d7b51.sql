-- Fix all remaining functions missing SET search_path = public

-- 1. Fix calculate_next_scan_time
CREATE OR REPLACE FUNCTION public.calculate_next_scan_time()
RETURNS TRIGGER AS $$
BEGIN
  NEW.next_scan_at := CASE 
    WHEN NEW.tier = 'basic' THEN NOW() + INTERVAL '24 hours'
    WHEN NEW.tier = 'professional' THEN NOW() + INTERVAL '6 hours'
    WHEN NEW.tier = 'enterprise' THEN NOW() + INTERVAL '1 hour'
    ELSE NOW() + INTERVAL '24 hours'
  END;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql
SET search_path = public;

-- 2. Fix calculate_review_session_score again (ensure it has search_path)
CREATE OR REPLACE FUNCTION public.calculate_review_session_score()
RETURNS TRIGGER AS $$
BEGIN
  NEW.total_score := COALESCE(NEW.category_scores->>'overall', '0')::numeric;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql
SET search_path = public;

-- 3. Fix get_badge_type_for_tier
CREATE OR REPLACE FUNCTION public.get_badge_type_for_tier(tier_name text)
RETURNS text AS $$
BEGIN
  RETURN CASE 
    WHEN tier_name = 'enterprise' THEN 'enterprise'
    WHEN tier_name = 'professional' THEN 'pro'
    WHEN tier_name = 'basic' THEN 'basic'
    ELSE 'free'
  END;
END;
$$ LANGUAGE plpgsql IMMUTABLE
SET search_path = public;

-- 4. Fix list_changes
CREATE OR REPLACE FUNCTION public.list_changes()
RETURNS TABLE(id uuid, change_type text, created_at timestamptz) AS $$
BEGIN
  RETURN QUERY SELECT c.id, c.change_type, c.created_at FROM public.control_room_changes c ORDER BY c.created_at DESC;
END;
$$ LANGUAGE plpgsql
SET search_path = public;

-- 5. Fix update_alexander_updated_at
CREATE OR REPLACE FUNCTION public.update_alexander_updated_at()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql
SET search_path = public;

-- 6. Fix update_showcase_updated_at again
CREATE OR REPLACE FUNCTION public.update_showcase_updated_at()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql
SET search_path = public;