-- Create a public view for marketplace listings that excludes creator_id
-- This prevents user tracking/profiling while still allowing public access to approved listings

CREATE OR REPLACE VIEW public.marketplace_listings_public
WITH (security_invoker = on) AS
SELECT 
  id,
  name,
  description,
  long_description,
  category,
  tags,
  thumbnail_url,
  preview_images,
  html_content,
  css_content,
  js_content,
  price_cents,
  is_free,
  is_approved,
  is_featured,
  downloads_count,
  rating,
  reviews_count,
  created_at,
  updated_at
FROM public.marketplace_listings
WHERE is_approved = true;

-- Update RLS policy to prevent anonymous direct access to the base table
-- Creators can still manage their own listings, but public must use the view
DROP POLICY IF EXISTS "Anyone can view approved listings" ON public.marketplace_listings;

-- New policy: Only authenticated users can view listings (their own or approved)
CREATE POLICY "Authenticated users can view own or approved listings" 
ON public.marketplace_listings
FOR SELECT 
TO authenticated
USING (creator_id = auth.uid() OR is_approved = true);

-- Grant SELECT on the public view to anon and authenticated roles
GRANT SELECT ON public.marketplace_listings_public TO anon;
GRANT SELECT ON public.marketplace_listings_public TO authenticated;