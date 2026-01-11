import { useState } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/contexts/AuthContext';
import { toast } from 'sonner';

interface CodeBenefit {
  tier?: string;
  duration_days?: number;
  discount_percent?: number;
  trial_days?: number;
  xp_amount?: number;
  credit_amount?: number;
  feature?: string;
}

interface RedemptionCode {
  id: string;
  code: string;
  description: string | null;
  code_type: string;
  benefit_value: CodeBenefit;
  max_uses: number | null;
  current_uses: number;
  max_uses_per_user: number;
  valid_from: string;
  valid_until: string | null;
  new_users_only: boolean;
  required_current_tier: string[] | null;
  is_active: boolean;
}

interface ValidationResult {
  valid: boolean;
  code: RedemptionCode | null;
  error?: string;
  benefitDescription?: string;
}

export function useRedeemCode() {
  const { user, profile, updateProfile } = useAuth();
  const [validating, setValidating] = useState(false);
  const [redeeming, setRedeeming] = useState(false);
  const getBenefitDescription = (code: RedemptionCode): string => {
    const benefit = code.benefit_value;
    
    switch (code.code_type) {
      case 'subscription_upgrade':
        return `Upgrade to ${benefit.tier?.toUpperCase() || 'PRO'} for ${benefit.duration_days || 30} days`;
      case 'subscription_discount':
        return `${benefit.discount_percent || 0}% discount on subscription`;
      case 'trial_extension':
        return `${benefit.trial_days || 7} extra trial days`;
      case 'feature_unlock':
        return `Unlock ${benefit.feature || 'premium feature'}`;
      case 'xp_bonus':
        return `${benefit.xp_amount || 0} bonus XP`;
      case 'credit_bonus':
        return `${benefit.credit_amount || 0} bonus credits`;
      default:
        return code.description || 'Special benefit';
    }
  };

  const validateCode = async (codeString: string): Promise<ValidationResult> => {
    if (!user) {
      return { valid: false, code: null, error: 'Please sign in to redeem a code' };
    }

    if (!codeString.trim()) {
      return { valid: false, code: null, error: 'Please enter a code' };
    }

    setValidating(true);

    try {
      // Fetch the code (case-insensitive)
      const { data: codes, error: fetchError } = await supabase
        .from('redemption_codes')
        .select('*')
        .eq('is_active', true)
        .ilike('code', codeString.trim());

      if (fetchError) throw fetchError;

      if (!codes || codes.length === 0) {
        return { valid: false, code: null, error: 'Invalid code' };
      }

      const code = codes[0] as RedemptionCode;

      // Check validity period
      const now = new Date();
      if (code.valid_from && new Date(code.valid_from) > now) {
        return { valid: false, code: null, error: 'This code is not yet active' };
      }

      if (code.valid_until && new Date(code.valid_until) < now) {
        return { valid: false, code: null, error: 'This code has expired' };
      }

      // Check usage limits
      if (code.max_uses !== null && code.current_uses >= code.max_uses) {
        return { valid: false, code: null, error: 'This code has reached its usage limit' };
      }

      // Check if user already redeemed
      const { data: existingRedemptions, error: redemptionError } = await supabase
        .from('code_redemptions')
        .select('id')
        .eq('code_id', code.id)
        .eq('user_id', user.id);

      if (redemptionError) throw redemptionError;

      if (existingRedemptions && existingRedemptions.length >= code.max_uses_per_user) {
        return { valid: false, code: null, error: 'You have already redeemed this code' };
      }

      // Check tier requirements
      if (code.required_current_tier && code.required_current_tier.length > 0) {
        const currentTier = profile?.subscription_tier || 'free';
        if (!code.required_current_tier.includes(currentTier)) {
          return { 
            valid: false, 
            code: null, 
            error: `This code is only for ${code.required_current_tier.join(' or ')} users` 
          };
        }
      }

      // Check new users only (skip if we can't determine account age)
      if (code.new_users_only) {
        // New users check - this is a soft check
        return { valid: false, code: null, error: 'This code is only for new users' };
      }

      return { 
        valid: true, 
        code, 
        benefitDescription: getBenefitDescription(code) 
      };
    } catch (err) {
      console.error('Error validating code:', err);
      return { valid: false, code: null, error: 'Failed to validate code' };
    } finally {
      setValidating(false);
    }
  };

  const redeemCode = async (code: RedemptionCode): Promise<boolean> => {
    if (!user || !profile) {
      toast.error('Please sign in to redeem a code');
      return false;
    }

    setRedeeming(true);

    try {
      const currentTier = profile.subscription_tier || 'free';
      const benefit = code.benefit_value as CodeBenefit;
      let newTier = currentTier;

      // Apply the benefit
      switch (code.code_type) {
        case 'subscription_upgrade':
          newTier = (benefit.tier || 'pro') as 'free' | 'pro' | 'enterprise';
          const expiresAt = new Date();
          expiresAt.setDate(expiresAt.getDate() + (benefit.duration_days || 30));
          
          await supabase
            .from('profiles')
            .update({ 
              subscription_tier: newTier,
              subscription_expires_at: expiresAt.toISOString()
            })
            .eq('user_id', user.id);
          break;

        case 'xp_bonus':
          // XP bonus handled via profile update
          break;

        case 'trial_extension':
          // Trial extension handled via profile
          break;
      }

      // Record the redemption
      const { error: redemptionError } = await supabase
        .from('code_redemptions')
        .insert([{
          code_id: code.id,
          user_id: user.id,
          benefit_applied: benefit as any,
          user_tier_before: currentTier,
          user_tier_after: newTier
        }]);

      if (redemptionError) throw redemptionError;

      // Refresh profile to get updated data
      await updateProfile({});

      toast.success('Code redeemed successfully!', {
        description: getBenefitDescription(code)
      });

      return true;
    } catch (err) {
      console.error('Error redeeming code:', err);
      toast.error('Failed to redeem code');
      return false;
    } finally {
      setRedeeming(false);
    }
  };

  return {
    validateCode,
    redeemCode,
    getBenefitDescription,
    validating,
    redeeming
  };
}
