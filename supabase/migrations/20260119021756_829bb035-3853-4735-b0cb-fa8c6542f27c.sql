-- Create a secure view for public access to published projects
-- This view excludes sensitive fields like user_id, initial_context, project_context, last_ai_summary
CREATE VIEW public.projects_public
WITH (security_invoker = on) AS
SELECT 
  id,
  title,
  description,
  html_content,
  css_content,
  js_content,
  published_url,
  is_published,
  published_at,
  site_name,
  hide_branding,
  created_at,
  updated_at
FROM public.projects
WHERE is_published = true;

-- Grant SELECT on the view to authenticated and anon roles
GRANT SELECT ON public.projects_public TO authenticated;
GRANT SELECT ON public.projects_public TO anon;

-- Drop the overly permissive public access policies on the base table
DROP POLICY IF EXISTS "Anyone can view published projects" ON public.projects;
DROP POLICY IF EXISTS "Users can view public projects" ON public.projects;

-- Create a secure function to check if user can hide branding
-- This allows checking subscription tier without exposing user_id
CREATE OR REPLACE FUNCTION public.get_project_branding_info(project_id uuid)
RETURNS TABLE(can_hide_branding boolean, hide_branding boolean)
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_user_id uuid;
  v_subscription_tier text;
  v_hide_branding boolean;
BEGIN
  -- Get the project's user_id and hide_branding setting
  SELECT p.user_id, p.hide_branding INTO v_user_id, v_hide_branding
  FROM public.projects p
  WHERE p.id = project_id AND p.is_published = true;
  
  IF v_user_id IS NULL THEN
    RETURN;
  END IF;
  
  -- Get the user's subscription tier
  SELECT pr.subscription_tier INTO v_subscription_tier
  FROM public.profiles pr
  WHERE pr.user_id = v_user_id;
  
  RETURN QUERY SELECT 
    (v_subscription_tier IN ('pro', 'enterprise'))::boolean AS can_hide_branding,
    COALESCE(v_hide_branding, false) AS hide_branding;
END;
$$;