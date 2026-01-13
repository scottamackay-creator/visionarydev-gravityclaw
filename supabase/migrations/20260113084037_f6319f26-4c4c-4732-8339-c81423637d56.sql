-- Drop the problematic duplicate and misconfigured policies
DROP POLICY IF EXISTS "Users can view their own roles" ON public.user_roles;
DROP POLICY IF EXISTS "Users can view own roles" ON public.user_roles;

-- Create a proper policy that allows authenticated users to view their own roles
-- This must work WITHOUT calling has_role to avoid circular dependency
CREATE POLICY "Users can view own roles"
ON public.user_roles
FOR SELECT
TO authenticated
USING (auth.uid() = user_id);