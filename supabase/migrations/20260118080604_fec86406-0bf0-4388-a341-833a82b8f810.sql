-- Create secure view for whitelabel_configs to mask Stripe account IDs
CREATE OR REPLACE VIEW public.whitelabel_configs_safe 
WITH (security_invoker = false)
AS
SELECT 
  id,
  owner_id,
  brand_name,
  logo_url,
  favicon_url,
  primary_color,
  secondary_color,
  custom_domain,
  domain_verified,
  ssl_enabled,
  hide_powered_by,
  custom_footer,
  custom_support_email,
  custom_support_url,
  max_users,
  max_projects,
  enable_billing,
  CASE 
    WHEN owner_id = auth.uid() THEN stripe_account_id
    ELSE NULL
  END as stripe_account_id,
  is_active,
  created_at
FROM public.whitelabel_configs;

-- Grant access to the safe view
GRANT SELECT ON public.whitelabel_configs_safe TO authenticated;
GRANT SELECT ON public.whitelabel_configs_safe TO anon;