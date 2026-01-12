-- Create API keys table for proper authentication
CREATE TABLE IF NOT EXISTS public.api_keys (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid REFERENCES auth.users(id) ON DELETE CASCADE,
  name text NOT NULL,
  key_hash text NOT NULL,
  key_prefix text NOT NULL, -- First 8 chars for display
  is_active boolean DEFAULT true,
  last_used_at timestamp with time zone,
  expires_at timestamp with time zone,
  created_at timestamp with time zone DEFAULT now(),
  permissions jsonb DEFAULT '["read"]'::jsonb
);

-- Enable RLS
ALTER TABLE public.api_keys ENABLE ROW LEVEL SECURITY;

-- Users can view/manage their own API keys
CREATE POLICY "Users can view own api keys" ON public.api_keys
  FOR SELECT USING (auth.uid() = user_id);

CREATE POLICY "Users can create own api keys" ON public.api_keys
  FOR INSERT WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update own api keys" ON public.api_keys
  FOR UPDATE USING (auth.uid() = user_id);

CREATE POLICY "Users can delete own api keys" ON public.api_keys
  FOR DELETE USING (auth.uid() = user_id);

-- Admins can view all API keys
CREATE POLICY "Admins can view all api keys" ON public.api_keys
  FOR SELECT USING (public.has_role(auth.uid(), 'admin'));

-- Service role policy for Edge Function validation
CREATE POLICY "Service role can validate api keys" ON public.api_keys
  FOR SELECT USING (true);

-- Create function to validate API key (for Edge Functions)
CREATE OR REPLACE FUNCTION public.validate_api_key(p_key_hash text)
RETURNS TABLE(user_id uuid, permissions jsonb, key_name text)
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT ak.user_id, ak.permissions, ak.name
  FROM public.api_keys ak
  WHERE ak.key_hash = p_key_hash
    AND ak.is_active = true
    AND (ak.expires_at IS NULL OR ak.expires_at > now())
$$;

-- Create function to update last used timestamp
CREATE OR REPLACE FUNCTION public.update_api_key_usage(p_key_hash text)
RETURNS void
LANGUAGE sql
SECURITY DEFINER
SET search_path = public
AS $$
  UPDATE public.api_keys
  SET last_used_at = now()
  WHERE key_hash = p_key_hash
$$;

-- Create a SECURITY DEFINER function for safe profile updates (field-level protection)
CREATE OR REPLACE FUNCTION public.update_user_profile(
  p_user_id uuid,
  p_display_name text DEFAULT NULL,
  p_avatar_url text DEFAULT NULL,
  p_theme text DEFAULT NULL,
  p_preferred_language text DEFAULT NULL,
  p_skill_level text DEFAULT NULL,
  p_sounds_enabled boolean DEFAULT NULL,
  p_animations_enabled boolean DEFAULT NULL
)
RETURNS boolean
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  -- Only allow users to update their own profile, or admins to update any
  IF auth.uid() IS NULL THEN
    RAISE EXCEPTION 'Not authenticated';
  END IF;
  
  IF auth.uid() != p_user_id AND NOT public.has_role(auth.uid(), 'admin') THEN
    RAISE EXCEPTION 'Not authorized to update this profile';
  END IF;
  
  UPDATE public.profiles
  SET
    display_name = COALESCE(p_display_name, display_name),
    avatar_url = COALESCE(p_avatar_url, avatar_url),
    theme = COALESCE(p_theme, theme),
    preferred_language = COALESCE(p_preferred_language, preferred_language),
    skill_level = COALESCE(p_skill_level, skill_level),
    sounds_enabled = COALESCE(p_sounds_enabled, sounds_enabled),
    animations_enabled = COALESCE(p_animations_enabled, animations_enabled),
    updated_at = now()
  WHERE user_id = p_user_id;
  
  RETURN FOUND;
END;
$$;

-- Create a function for admin-only sensitive field updates
CREATE OR REPLACE FUNCTION public.admin_update_profile_sensitive(
  p_user_id uuid,
  p_subscription_tier text DEFAULT NULL,
  p_subscription_expires_at timestamp with time zone DEFAULT NULL,
  p_is_lifetime_subscription boolean DEFAULT NULL,
  p_credits_balance integer DEFAULT NULL,
  p_credits_rollover integer DEFAULT NULL
)
RETURNS boolean
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  -- Only admins can update sensitive fields
  IF NOT public.has_role(auth.uid(), 'admin') THEN
    RAISE EXCEPTION 'Admin access required for sensitive field updates';
  END IF;
  
  UPDATE public.profiles
  SET
    subscription_tier = COALESCE(p_subscription_tier::subscription_tier, subscription_tier),
    subscription_expires_at = COALESCE(p_subscription_expires_at, subscription_expires_at),
    is_lifetime_subscription = COALESCE(p_is_lifetime_subscription, is_lifetime_subscription),
    credits_balance = COALESCE(p_credits_balance, credits_balance),
    credits_rollover = COALESCE(p_credits_rollover, credits_rollover),
    updated_at = now()
  WHERE user_id = p_user_id;
  
  -- Log the admin action
  INSERT INTO public.audit_logs (action, actor_id, actor_role, resource_type, resource_id, changes)
  VALUES (
    'admin_profile_update',
    auth.uid(),
    'admin',
    'profile',
    p_user_id::text,
    jsonb_build_object(
      'subscription_tier', p_subscription_tier,
      'is_lifetime_subscription', p_is_lifetime_subscription,
      'credits_balance', p_credits_balance
    )
  );
  
  RETURN FOUND;
END;
$$;