-- Drop the overly permissive service role policy for api_keys
DROP POLICY IF EXISTS "Service role can validate api keys" ON public.api_keys;

-- Create a more restrictive policy that only allows service_role 
-- (service_role bypasses RLS anyway, so this policy was redundant and misleading)
-- The proper approach is to NOT have a public USING(true) policy
-- Service role will still work because it bypasses RLS by design