-- Add credit tracking columns to profiles table
ALTER TABLE public.profiles
ADD COLUMN IF NOT EXISTS credits_balance INTEGER DEFAULT 50,
ADD COLUMN IF NOT EXISTS credits_used_this_month INTEGER DEFAULT 0,
ADD COLUMN IF NOT EXISTS credits_rollover INTEGER DEFAULT 0,
ADD COLUMN IF NOT EXISTS last_daily_bonus TIMESTAMPTZ,
ADD COLUMN IF NOT EXISTS billing_cycle_start TIMESTAMPTZ DEFAULT now();

-- Create credit transactions table for tracking all credit usage
CREATE TABLE public.credit_transactions (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID NOT NULL,
  amount INTEGER NOT NULL,
  type TEXT NOT NULL CHECK (type IN ('consumption', 'purchase', 'bonus', 'subscription', 'rollover', 'refund')),
  description TEXT,
  metadata JSONB DEFAULT '{}',
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- Enable RLS on credit_transactions
ALTER TABLE public.credit_transactions ENABLE ROW LEVEL SECURITY;

-- Users can view their own credit transactions
CREATE POLICY "Users can view own credit transactions"
ON public.credit_transactions
FOR SELECT
USING (auth.uid() = user_id);

-- Users can insert their own credit transactions (for consumption tracking)
CREATE POLICY "Users can insert own credit transactions"
ON public.credit_transactions
FOR INSERT
WITH CHECK (auth.uid() = user_id);

-- Create index for faster queries
CREATE INDEX idx_credit_transactions_user_id ON public.credit_transactions(user_id);
CREATE INDEX idx_credit_transactions_created_at ON public.credit_transactions(created_at DESC);

-- Create credit top-up packs table
CREATE TABLE public.credit_packs (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  name TEXT NOT NULL,
  credits INTEGER NOT NULL,
  price_cents INTEGER NOT NULL,
  stripe_price_id TEXT,
  is_active BOOLEAN DEFAULT true,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- Insert credit pack options
INSERT INTO public.credit_packs (name, credits, price_cents) VALUES
('Small Pack', 100, 500),
('Medium Pack', 500, 2000),
('Large Pack', 1500, 5000),
('Mega Pack', 5000, 15000);

-- Enable RLS on credit_packs (public read)
ALTER TABLE public.credit_packs ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Anyone can view credit packs"
ON public.credit_packs
FOR SELECT
USING (true);

-- Function to consume credits
CREATE OR REPLACE FUNCTION public.consume_credits(
  p_user_id UUID,
  p_amount INTEGER,
  p_description TEXT DEFAULT NULL,
  p_metadata JSONB DEFAULT '{}'
)
RETURNS BOOLEAN
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_balance INTEGER;
BEGIN
  -- Get current balance
  SELECT credits_balance INTO v_balance
  FROM profiles
  WHERE user_id = p_user_id
  FOR UPDATE;
  
  -- Check if sufficient credits
  IF v_balance < p_amount THEN
    RETURN FALSE;
  END IF;
  
  -- Deduct credits
  UPDATE profiles
  SET 
    credits_balance = credits_balance - p_amount,
    credits_used_this_month = credits_used_this_month + p_amount,
    updated_at = now()
  WHERE user_id = p_user_id;
  
  -- Log transaction
  INSERT INTO credit_transactions (user_id, amount, type, description, metadata)
  VALUES (p_user_id, -p_amount, 'consumption', p_description, p_metadata);
  
  RETURN TRUE;
END;
$$;

-- Function to add credits (for purchases, bonuses, subscriptions)
CREATE OR REPLACE FUNCTION public.add_credits(
  p_user_id UUID,
  p_amount INTEGER,
  p_type TEXT,
  p_description TEXT DEFAULT NULL,
  p_metadata JSONB DEFAULT '{}'
)
RETURNS BOOLEAN
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  -- Add credits
  UPDATE profiles
  SET 
    credits_balance = credits_balance + p_amount,
    updated_at = now()
  WHERE user_id = p_user_id;
  
  -- Log transaction
  INSERT INTO credit_transactions (user_id, amount, type, description, metadata)
  VALUES (p_user_id, p_amount, p_type, p_description, p_metadata);
  
  RETURN TRUE;
END;
$$;

-- Function to claim daily bonus
CREATE OR REPLACE FUNCTION public.claim_daily_bonus(p_user_id UUID)
RETURNS INTEGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_last_bonus TIMESTAMPTZ;
  v_tier TEXT;
  v_bonus INTEGER;
BEGIN
  -- Get user info
  SELECT last_daily_bonus, subscription_tier INTO v_last_bonus, v_tier
  FROM profiles
  WHERE user_id = p_user_id
  FOR UPDATE;
  
  -- Check if already claimed today
  IF v_last_bonus IS NOT NULL AND v_last_bonus::date = CURRENT_DATE THEN
    RETURN 0;
  END IF;
  
  -- Determine bonus based on tier
  v_bonus := CASE v_tier
    WHEN 'enterprise' THEN 10
    WHEN 'pro' THEN 5
    WHEN 'starter' THEN 3
    ELSE 2
  END;
  
  -- Add bonus credits
  UPDATE profiles
  SET 
    credits_balance = credits_balance + v_bonus,
    last_daily_bonus = now(),
    updated_at = now()
  WHERE user_id = p_user_id;
  
  -- Log transaction
  INSERT INTO credit_transactions (user_id, amount, type, description)
  VALUES (p_user_id, v_bonus, 'bonus', 'Daily login bonus');
  
  RETURN v_bonus;
END;
$$;