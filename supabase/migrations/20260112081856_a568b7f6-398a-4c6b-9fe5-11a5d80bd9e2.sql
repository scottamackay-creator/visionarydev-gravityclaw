-- Create referrals table to track referral relationships
CREATE TABLE public.referrals (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    referrer_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
    referred_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
    referral_code TEXT NOT NULL,
    status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'completed', 'expired')),
    credits_awarded INTEGER DEFAULT 0,
    created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
    completed_at TIMESTAMP WITH TIME ZONE,
    UNIQUE(referred_id)
);

-- Add referral_code to profiles table
ALTER TABLE public.profiles ADD COLUMN IF NOT EXISTS referral_code TEXT UNIQUE;
ALTER TABLE public.profiles ADD COLUMN IF NOT EXISTS referred_by UUID REFERENCES auth.users(id);
ALTER TABLE public.profiles ADD COLUMN IF NOT EXISTS total_referrals INTEGER DEFAULT 0;
ALTER TABLE public.profiles ADD COLUMN IF NOT EXISTS referral_credits_earned INTEGER DEFAULT 0;

-- Create index for faster lookups
CREATE INDEX idx_referrals_referrer ON public.referrals(referrer_id);
CREATE INDEX idx_referrals_code ON public.referrals(referral_code);
CREATE INDEX idx_profiles_referral_code ON public.profiles(referral_code);

-- Enable RLS
ALTER TABLE public.referrals ENABLE ROW LEVEL SECURITY;

-- RLS Policies for referrals table
CREATE POLICY "Users can view their own referrals"
ON public.referrals FOR SELECT
USING (auth.uid() = referrer_id OR auth.uid() = referred_id);

CREATE POLICY "Users can create referrals when signing up"
ON public.referrals FOR INSERT
WITH CHECK (auth.uid() = referred_id);

-- Function to generate unique referral code
CREATE OR REPLACE FUNCTION public.generate_referral_code()
RETURNS TRIGGER AS $$
DECLARE
    new_code TEXT;
    code_exists BOOLEAN;
BEGIN
    LOOP
        -- Generate a random 8-character code
        new_code := UPPER(SUBSTRING(MD5(RANDOM()::TEXT || CLOCK_TIMESTAMP()::TEXT) FROM 1 FOR 8));
        
        -- Check if code already exists
        SELECT EXISTS(SELECT 1 FROM public.profiles WHERE referral_code = new_code) INTO code_exists;
        
        -- Exit loop if code is unique
        EXIT WHEN NOT code_exists;
    END LOOP;
    
    NEW.referral_code := new_code;
    RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER SET search_path = public;

-- Trigger to auto-generate referral code on profile creation
CREATE TRIGGER generate_profile_referral_code
BEFORE INSERT ON public.profiles
FOR EACH ROW
WHEN (NEW.referral_code IS NULL)
EXECUTE FUNCTION public.generate_referral_code();

-- Function to process referral and award credits
CREATE OR REPLACE FUNCTION public.process_referral(
    p_referral_code TEXT,
    p_referred_user_id UUID
)
RETURNS INTEGER AS $$
DECLARE
    v_referrer_id UUID;
    v_bonus_credits INTEGER := 100; -- Bonus credits for referrer
    v_referred_bonus INTEGER := 50; -- Bonus credits for referred user
BEGIN
    -- Find the referrer by code
    SELECT user_id INTO v_referrer_id
    FROM public.profiles
    WHERE referral_code = UPPER(p_referral_code);
    
    IF v_referrer_id IS NULL THEN
        RETURN 0; -- Invalid referral code
    END IF;
    
    -- Don't allow self-referral
    IF v_referrer_id = p_referred_user_id THEN
        RETURN 0;
    END IF;
    
    -- Check if user was already referred
    IF EXISTS(SELECT 1 FROM public.referrals WHERE referred_id = p_referred_user_id) THEN
        RETURN 0;
    END IF;
    
    -- Create referral record
    INSERT INTO public.referrals (referrer_id, referred_id, referral_code, status, credits_awarded, completed_at)
    VALUES (v_referrer_id, p_referred_user_id, UPPER(p_referral_code), 'completed', v_bonus_credits, NOW());
    
    -- Update referrer's profile
    UPDATE public.profiles
    SET total_referrals = COALESCE(total_referrals, 0) + 1,
        referral_credits_earned = COALESCE(referral_credits_earned, 0) + v_bonus_credits,
        credits_balance = COALESCE(credits_balance, 0) + v_bonus_credits
    WHERE user_id = v_referrer_id;
    
    -- Update referred user's profile
    UPDATE public.profiles
    SET referred_by = v_referrer_id,
        credits_balance = COALESCE(credits_balance, 0) + v_referred_bonus
    WHERE user_id = p_referred_user_id;
    
    -- Create credit transaction for referrer
    INSERT INTO public.credit_transactions (user_id, amount, type, description, metadata)
    VALUES (
        v_referrer_id, 
        v_bonus_credits, 
        'referral_bonus',
        'Referral bonus - friend signed up',
        jsonb_build_object('referred_user_id', p_referred_user_id::TEXT)
    );
    
    -- Create credit transaction for referred user
    INSERT INTO public.credit_transactions (user_id, amount, type, description, metadata)
    VALUES (
        p_referred_user_id, 
        v_referred_bonus, 
        'referral_welcome',
        'Welcome bonus - signed up with referral',
        jsonb_build_object('referrer_id', v_referrer_id::TEXT)
    );
    
    RETURN v_bonus_credits;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER SET search_path = public;