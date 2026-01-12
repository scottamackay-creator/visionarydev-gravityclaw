-- Generate referral codes for existing users who don't have one
UPDATE profiles 
SET referral_code = UPPER(SUBSTRING(MD5(RANDOM()::TEXT || user_id::TEXT) FROM 1 FOR 8))
WHERE referral_code IS NULL;