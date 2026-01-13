-- Make admin-assets bucket private
UPDATE storage.buckets SET public = false WHERE id = 'admin-assets';

-- Drop the overly permissive public policy
DROP POLICY IF EXISTS "Admin assets are publicly viewable" ON storage.objects;

-- Add admin-only SELECT policy
CREATE POLICY "Admins can view admin assets"
ON storage.objects
FOR SELECT
TO authenticated
USING (bucket_id = 'admin-assets' AND public.has_role(auth.uid(), 'admin'));