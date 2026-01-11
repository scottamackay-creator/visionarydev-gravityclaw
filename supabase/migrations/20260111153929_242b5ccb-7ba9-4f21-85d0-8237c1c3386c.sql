-- Redemption Codes System
-- Table for storing promotional codes
CREATE TABLE public.redemption_codes (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  code TEXT NOT NULL,
  description TEXT,
  code_type TEXT NOT NULL CHECK (code_type IN (
    'subscription_upgrade',
    'subscription_discount',
    'trial_extension',
    'feature_unlock',
    'xp_bonus',
    'credit_bonus'
  )),
  
  -- What the code provides (JSON structure varies by code_type)
  benefit_value JSONB NOT NULL DEFAULT '{}',
  
  -- Usage limits
  max_uses INTEGER, -- NULL = unlimited
  current_uses INTEGER DEFAULT 0,
  max_uses_per_user INTEGER DEFAULT 1,
  
  -- Validity period
  valid_from TIMESTAMPTZ DEFAULT now(),
  valid_until TIMESTAMPTZ,
  
  -- Targeting
  new_users_only BOOLEAN DEFAULT false,
  required_current_tier TEXT[],
  
  -- Campaign tracking
  campaign_name TEXT,
  campaign_source TEXT,
  
  -- Status
  is_active BOOLEAN DEFAULT true,
  created_by UUID REFERENCES auth.users(id),
  created_at TIMESTAMPTZ DEFAULT now(),
  updated_at TIMESTAMPTZ DEFAULT now()
);

-- Unique index for case-insensitive code lookup
CREATE UNIQUE INDEX idx_redemption_codes_code_upper ON public.redemption_codes(UPPER(code));

-- Table for tracking code redemptions
CREATE TABLE public.code_redemptions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  code_id UUID NOT NULL REFERENCES public.redemption_codes(id) ON DELETE CASCADE,
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  redeemed_at TIMESTAMPTZ DEFAULT now(),
  
  -- What was applied
  benefit_applied JSONB NOT NULL DEFAULT '{}',
  
  -- User state at redemption (for analytics)
  user_tier_before TEXT,
  user_tier_after TEXT,
  
  -- Prevent duplicate redemptions per user
  UNIQUE(code_id, user_id)
);

-- Enable RLS
ALTER TABLE public.redemption_codes ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.code_redemptions ENABLE ROW LEVEL SECURITY;

-- RLS Policies for redemption_codes

-- Admins can do everything with codes
CREATE POLICY "Admins can manage redemption codes"
  ON public.redemption_codes FOR ALL
  USING (
    EXISTS (
      SELECT 1 FROM public.user_roles 
      WHERE user_id = auth.uid() 
      AND role = 'admin'
    )
  );

-- Users can read active codes (for validation purposes)
CREATE POLICY "Users can validate active codes"
  ON public.redemption_codes FOR SELECT
  USING (is_active = true);

-- RLS Policies for code_redemptions

-- Users can view their own redemptions
CREATE POLICY "Users can view own redemptions"
  ON public.code_redemptions FOR SELECT
  USING (user_id = auth.uid());

-- Users can insert their own redemptions
CREATE POLICY "Users can create own redemptions"
  ON public.code_redemptions FOR INSERT
  WITH CHECK (user_id = auth.uid());

-- Admins can view all redemptions
CREATE POLICY "Admins can view all redemptions"
  ON public.code_redemptions FOR SELECT
  USING (
    EXISTS (
      SELECT 1 FROM public.user_roles 
      WHERE user_id = auth.uid() 
      AND role = 'admin'
    )
  );

-- Trigger to update current_uses when a redemption is made
CREATE OR REPLACE FUNCTION public.increment_code_uses()
RETURNS TRIGGER AS $$
BEGIN
  UPDATE public.redemption_codes
  SET current_uses = current_uses + 1,
      updated_at = now()
  WHERE id = NEW.code_id;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER SET search_path = public;

CREATE TRIGGER on_code_redemption_increment_uses
  AFTER INSERT ON public.code_redemptions
  FOR EACH ROW
  EXECUTE FUNCTION public.increment_code_uses();

-- Trigger to update updated_at on redemption_codes
CREATE OR REPLACE FUNCTION public.update_redemption_codes_updated_at()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SET search_path = public;

CREATE TRIGGER update_redemption_codes_updated_at
  BEFORE UPDATE ON public.redemption_codes
  FOR EACH ROW
  EXECUTE FUNCTION public.update_redemption_codes_updated_at();