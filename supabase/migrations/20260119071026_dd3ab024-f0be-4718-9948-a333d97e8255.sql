-- Fix: Remove user_id from projects_public view to prevent user enumeration
DROP VIEW IF EXISTS public.projects_public;

CREATE VIEW public.projects_public
WITH (security_invoker = on)
AS SELECT 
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
FROM projects
WHERE is_published = true;

-- Add security invoker to other views
DROP VIEW IF EXISTS public.builder_leaderboard;
CREATE VIEW public.builder_leaderboard
WITH (security_invoker = on)
AS SELECT 
    ps.user_id,
    p.display_name AS builder_name,
    p.avatar_url,
    count(ps.id) AS showcase_count,
    round(avg(ps.score), 1) AS avg_score,
    sum(ps.upvotes) AS total_upvotes,
    sum(ps.view_count) AS total_views,
    max(ps.created_at) AS last_showcase_at
FROM project_showcases ps
LEFT JOIN profiles p ON ps.user_id = p.user_id
GROUP BY ps.user_id, p.display_name, p.avatar_url
ORDER BY round(avg(ps.score), 1) DESC, count(ps.id) DESC;

DROP VIEW IF EXISTS public.agent_usage_daily;
CREATE VIEW public.agent_usage_daily
WITH (security_invoker = on)
AS SELECT 
    agent_id,
    agent_type,
    date(invocation_time) AS usage_date,
    count(*) AS total_invocations,
    sum(COALESCE(tokens_input, 0)) AS total_tokens_in,
    sum(COALESCE(tokens_output, 0)) AS total_tokens_out,
    sum(COALESCE(execution_time_ms, 0)) AS total_exec_time_ms,
    avg(COALESCE(execution_time_ms, 0))::integer AS avg_exec_time_ms,
    sum(COALESCE(bandwidth_bytes, 0::bigint)) AS total_bandwidth,
    count(*) FILTER (WHERE NOT success) AS error_count,
    array_agg(DISTINCT ai_model) FILTER (WHERE ai_model IS NOT NULL) AS models_used
FROM agent_usage_log
GROUP BY agent_id, agent_type, date(invocation_time);

-- whitelabel_configs_safe already has appropriate security, just add security_invoker
DROP VIEW IF EXISTS public.whitelabel_configs_safe;
CREATE VIEW public.whitelabel_configs_safe
WITH (security_invoker = on)
AS SELECT 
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
        ELSE NULL::text
    END AS stripe_account_id,
    is_active,
    created_at
FROM whitelabel_configs;