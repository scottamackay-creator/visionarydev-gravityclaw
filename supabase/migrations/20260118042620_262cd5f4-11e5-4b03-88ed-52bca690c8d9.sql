-- Alexander Protection Suite Database Schema

-- Create protection tier enum
CREATE TYPE public.protection_tier AS ENUM ('shield', 'guardian', 'sentinel', 'fortress');

-- Create protection event type enum
CREATE TYPE public.protection_event_type AS ENUM ('threat_detected', 'threat_blocked', 'healing_executed', 'scan_completed', 'config_changed', 'subscription_changed');

-- Create healing action status enum
CREATE TYPE public.healing_action_status AS ENUM ('pending', 'running', 'success', 'failed', 'skipped');

-- Alexander Subscriptions Table
CREATE TABLE public.alexander_subscriptions (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE NOT NULL,
    project_id UUID REFERENCES public.admin_projects(id) ON DELETE CASCADE,
    tier protection_tier NOT NULL DEFAULT 'shield',
    is_active BOOLEAN DEFAULT true,
    stripe_subscription_id TEXT,
    stripe_customer_id TEXT,
    activated_at TIMESTAMP WITH TIME ZONE DEFAULT now(),
    expires_at TIMESTAMP WITH TIME ZONE,
    last_scan_at TIMESTAMP WITH TIME ZONE,
    next_scan_at TIMESTAMP WITH TIME ZONE,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT now(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT now(),
    UNIQUE(user_id, project_id)
);

-- Alexander Configurations Table
CREATE TABLE public.alexander_configs (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    subscription_id UUID REFERENCES public.alexander_subscriptions(id) ON DELETE CASCADE NOT NULL,
    scan_frequency TEXT DEFAULT 'weekly' CHECK (scan_frequency IN ('hourly', 'daily', 'weekly', 'manual')),
    auto_heal_enabled BOOLEAN DEFAULT false,
    auto_heal_severity TEXT[] DEFAULT ARRAY['critical', 'high'],
    alert_email BOOLEAN DEFAULT true,
    alert_dashboard BOOLEAN DEFAULT true,
    alert_sms BOOLEAN DEFAULT false,
    custom_rules JSONB DEFAULT '[]'::jsonb,
    excluded_checks TEXT[] DEFAULT ARRAY[]::text[],
    created_at TIMESTAMP WITH TIME ZONE DEFAULT now(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT now(),
    UNIQUE(subscription_id)
);

-- Curated Healing Actions Library (Management Controlled)
CREATE TABLE public.healing_actions_library (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    action_key TEXT UNIQUE NOT NULL,
    name TEXT NOT NULL,
    description TEXT,
    category TEXT NOT NULL,
    severity TEXT NOT NULL CHECK (severity IN ('critical', 'high', 'medium', 'low', 'info')),
    min_tier protection_tier NOT NULL DEFAULT 'shield',
    script_code TEXT NOT NULL,
    trigger_conditions JSONB DEFAULT '{}'::jsonb,
    rollback_script TEXT,
    version INTEGER DEFAULT 1,
    is_active BOOLEAN DEFAULT true,
    auto_deploy BOOLEAN DEFAULT false,
    success_count INTEGER DEFAULT 0,
    failure_count INTEGER DEFAULT 0,
    avg_execution_time_ms INTEGER,
    created_by UUID REFERENCES auth.users(id),
    created_at TIMESTAMP WITH TIME ZONE DEFAULT now(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT now()
);

-- Protection Events Log
CREATE TABLE public.protection_events (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    subscription_id UUID REFERENCES public.alexander_subscriptions(id) ON DELETE CASCADE NOT NULL,
    event_type protection_event_type NOT NULL,
    severity TEXT CHECK (severity IN ('critical', 'high', 'medium', 'low', 'info')),
    title TEXT NOT NULL,
    description TEXT,
    metadata JSONB DEFAULT '{}'::jsonb,
    threat_source TEXT,
    threat_category TEXT,
    action_taken TEXT,
    healing_action_id UUID REFERENCES public.healing_actions_library(id),
    healing_status healing_action_status,
    response_time_ms INTEGER,
    resolved_at TIMESTAMP WITH TIME ZONE,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT now()
);

-- Protection Badges
CREATE TABLE public.protection_badges (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    subscription_id UUID REFERENCES public.alexander_subscriptions(id) ON DELETE CASCADE NOT NULL,
    badge_type TEXT NOT NULL CHECK (badge_type IN ('bronze', 'silver', 'gold', 'platinum')),
    verification_token TEXT UNIQUE NOT NULL DEFAULT encode(gen_random_bytes(32), 'hex'),
    display_settings JSONB DEFAULT '{"showScore": true, "showTier": true, "theme": "dark"}'::jsonb,
    embed_code TEXT,
    is_active BOOLEAN DEFAULT true,
    views_count INTEGER DEFAULT 0,
    verifications_count INTEGER DEFAULT 0,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT now(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT now(),
    UNIQUE(subscription_id)
);

-- Protection Health Scores (Historical)
CREATE TABLE public.protection_health_scores (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    subscription_id UUID REFERENCES public.alexander_subscriptions(id) ON DELETE CASCADE NOT NULL,
    overall_score INTEGER NOT NULL CHECK (overall_score >= 0 AND overall_score <= 100),
    security_score INTEGER CHECK (security_score >= 0 AND security_score <= 100),
    performance_score INTEGER CHECK (performance_score >= 0 AND performance_score <= 100),
    reliability_score INTEGER CHECK (reliability_score >= 0 AND reliability_score <= 100),
    compliance_score INTEGER CHECK (compliance_score >= 0 AND compliance_score <= 100),
    threats_blocked INTEGER DEFAULT 0,
    healings_performed INTEGER DEFAULT 0,
    scan_details JSONB DEFAULT '{}'::jsonb,
    recorded_at TIMESTAMP WITH TIME ZONE DEFAULT now()
);

-- Create indexes for performance
CREATE INDEX idx_alexander_subscriptions_user ON public.alexander_subscriptions(user_id);
CREATE INDEX idx_alexander_subscriptions_project ON public.alexander_subscriptions(project_id);
CREATE INDEX idx_alexander_subscriptions_tier ON public.alexander_subscriptions(tier);
CREATE INDEX idx_protection_events_subscription ON public.protection_events(subscription_id);
CREATE INDEX idx_protection_events_type ON public.protection_events(event_type);
CREATE INDEX idx_protection_events_created ON public.protection_events(created_at DESC);
CREATE INDEX idx_protection_health_scores_subscription ON public.protection_health_scores(subscription_id);
CREATE INDEX idx_protection_health_scores_recorded ON public.protection_health_scores(recorded_at DESC);
CREATE INDEX idx_healing_actions_category ON public.healing_actions_library(category);
CREATE INDEX idx_healing_actions_active ON public.healing_actions_library(is_active);

-- Enable RLS on all tables
ALTER TABLE public.alexander_subscriptions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.alexander_configs ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.healing_actions_library ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.protection_events ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.protection_badges ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.protection_health_scores ENABLE ROW LEVEL SECURITY;

-- RLS Policies for alexander_subscriptions
CREATE POLICY "Users can view their own subscriptions"
ON public.alexander_subscriptions FOR SELECT
USING (auth.uid() = user_id);

CREATE POLICY "Users can create their own subscriptions"
ON public.alexander_subscriptions FOR INSERT
WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update their own subscriptions"
ON public.alexander_subscriptions FOR UPDATE
USING (auth.uid() = user_id);

CREATE POLICY "Admins can view all subscriptions"
ON public.alexander_subscriptions FOR SELECT
USING (public.has_role(auth.uid(), 'admin'));

-- RLS Policies for alexander_configs
CREATE POLICY "Users can manage configs for their subscriptions"
ON public.alexander_configs FOR ALL
USING (
    EXISTS (
        SELECT 1 FROM public.alexander_subscriptions s
        WHERE s.id = subscription_id AND s.user_id = auth.uid()
    )
);

CREATE POLICY "Admins can view all configs"
ON public.alexander_configs FOR SELECT
USING (public.has_role(auth.uid(), 'admin'));

-- RLS Policies for healing_actions_library (read-only for users, full for admins)
CREATE POLICY "Anyone can view active healing actions"
ON public.healing_actions_library FOR SELECT
USING (is_active = true);

CREATE POLICY "Admins can manage healing actions"
ON public.healing_actions_library FOR ALL
USING (public.has_role(auth.uid(), 'admin'));

-- RLS Policies for protection_events
CREATE POLICY "Users can view their own protection events"
ON public.protection_events FOR SELECT
USING (
    EXISTS (
        SELECT 1 FROM public.alexander_subscriptions s
        WHERE s.id = subscription_id AND s.user_id = auth.uid()
    )
);

CREATE POLICY "Admins can view all protection events"
ON public.protection_events FOR SELECT
USING (public.has_role(auth.uid(), 'admin'));

-- RLS Policies for protection_badges
CREATE POLICY "Users can manage their own badges"
ON public.protection_badges FOR ALL
USING (
    EXISTS (
        SELECT 1 FROM public.alexander_subscriptions s
        WHERE s.id = subscription_id AND s.user_id = auth.uid()
    )
);

CREATE POLICY "Anyone can verify badges"
ON public.protection_badges FOR SELECT
USING (is_active = true);

-- RLS Policies for protection_health_scores
CREATE POLICY "Users can view their own health scores"
ON public.protection_health_scores FOR SELECT
USING (
    EXISTS (
        SELECT 1 FROM public.alexander_subscriptions s
        WHERE s.id = subscription_id AND s.user_id = auth.uid()
    )
);

CREATE POLICY "Admins can view all health scores"
ON public.protection_health_scores FOR SELECT
USING (public.has_role(auth.uid(), 'admin'));

-- Function to update timestamps
CREATE OR REPLACE FUNCTION public.update_alexander_updated_at()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = now();
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Create triggers for updated_at
CREATE TRIGGER update_alexander_subscriptions_updated_at
    BEFORE UPDATE ON public.alexander_subscriptions
    FOR EACH ROW EXECUTE FUNCTION public.update_alexander_updated_at();

CREATE TRIGGER update_alexander_configs_updated_at
    BEFORE UPDATE ON public.alexander_configs
    FOR EACH ROW EXECUTE FUNCTION public.update_alexander_updated_at();

CREATE TRIGGER update_healing_actions_library_updated_at
    BEFORE UPDATE ON public.healing_actions_library
    FOR EACH ROW EXECUTE FUNCTION public.update_alexander_updated_at();

CREATE TRIGGER update_protection_badges_updated_at
    BEFORE UPDATE ON public.protection_badges
    FOR EACH ROW EXECUTE FUNCTION public.update_alexander_updated_at();

-- Insert default healing actions (curated by management)
INSERT INTO public.healing_actions_library (action_key, name, description, category, severity, min_tier, script_code, trigger_conditions) VALUES
('session_cleanup', 'Session Cleanup', 'Remove suspicious and stale user sessions to prevent unauthorized access', 'security', 'high', 'guardian', 
'DELETE FROM active_sessions WHERE last_activity < NOW() - INTERVAL ''7 days'' OR (is_current = false AND last_activity < NOW() - INTERVAL ''24 hours'')',
'{"max_age_days": 7, "inactive_hours": 24}'::jsonb),

('rate_limit_shield', 'Rate Limit Shield', 'Automatically block IPs with excessive request rates', 'security', 'critical', 'sentinel',
'INSERT INTO blocked_entities (entity_type, entity_value, reason, expires_at) SELECT ''ip'', ip_address, ''Automatic rate limit block'', NOW() + INTERVAL ''1 hour'' FROM (SELECT ip_address, COUNT(*) as req_count FROM security_events WHERE created_at > NOW() - INTERVAL ''5 minutes'' GROUP BY ip_address HAVING COUNT(*) > 100) excessive_ips ON CONFLICT DO NOTHING',
'{"threshold": 100, "window_minutes": 5, "block_hours": 1}'::jsonb),

('orphan_data_repair', 'Orphan Data Repair', 'Identify and optionally clean orphaned database records', 'maintenance', 'medium', 'guardian',
'SELECT table_name, orphan_count FROM (SELECT ''chat_messages'' as table_name, COUNT(*) as orphan_count FROM chat_messages WHERE session_id NOT IN (SELECT id FROM chat_sessions)) orphans WHERE orphan_count > 0',
'{"tables_to_check": ["chat_messages", "project_files"]}'::jsonb),

('backup_verify', 'Backup Verification', 'Verify recent backups exist and are valid', 'reliability', 'high', 'sentinel',
'SELECT id, backup_type, status, completed_at FROM auto_backups WHERE created_at > NOW() - INTERVAL ''24 hours'' ORDER BY created_at DESC LIMIT 5',
'{"max_age_hours": 24}'::jsonb),

('rls_audit', 'RLS Policy Audit', 'Audit Row Level Security policies for potential vulnerabilities', 'security', 'critical', 'guardian',
'SELECT schemaname, tablename, policyname, permissive, roles, cmd, qual FROM pg_policies WHERE schemaname = ''public'' ORDER BY tablename',
'{"schema": "public"}'::jsonb),

('dependency_scan', 'Dependency Scanner', 'Scan for known vulnerable dependencies', 'security', 'high', 'guardian',
'-- Placeholder: Would integrate with external vulnerability database',
'{"check_npm": true, "check_critical_only": false}'::jsonb),

('performance_optimize', 'Performance Optimizer', 'Identify and suggest query optimizations', 'performance', 'medium', 'sentinel',
'SELECT schemaname, relname, seq_scan, seq_tup_read, idx_scan, idx_tup_fetch FROM pg_stat_user_tables WHERE seq_scan > 1000 ORDER BY seq_scan DESC LIMIT 10',
'{"min_seq_scans": 1000}'::jsonb),

('secret_rotation_check', 'Secret Rotation Check', 'Alert on API keys that need rotation', 'security', 'medium', 'guardian',
'SELECT name, created_at, last_used_at FROM api_keys WHERE created_at < NOW() - INTERVAL ''90 days'' AND is_active = true',
'{"max_age_days": 90}'::jsonb),

('xss_sanitize_audit', 'XSS Sanitization Audit', 'Audit stored content for potential XSS vulnerabilities', 'security', 'high', 'sentinel',
'-- Placeholder: Would scan text fields for script tags and event handlers',
'{"fields_to_scan": ["content", "description", "title"]}'::jsonb),

('connection_pool_health', 'Connection Pool Health', 'Monitor database connection pool health', 'performance', 'medium', 'fortress',
'SELECT count(*) as active_connections, max_connections FROM pg_stat_activity, (SELECT setting::int as max_connections FROM pg_settings WHERE name = ''max_connections'') mc GROUP BY max_connections',
'{"warn_threshold_percent": 80}'::jsonb);

-- Function to get protection tier badge type
CREATE OR REPLACE FUNCTION public.get_badge_type_for_tier(tier protection_tier)
RETURNS TEXT AS $$
BEGIN
    RETURN CASE tier
        WHEN 'shield' THEN 'bronze'
        WHEN 'guardian' THEN 'silver'
        WHEN 'sentinel' THEN 'gold'
        WHEN 'fortress' THEN 'platinum'
        ELSE 'bronze'
    END;
END;
$$ LANGUAGE plpgsql IMMUTABLE;

-- Function to calculate next scan time based on tier
CREATE OR REPLACE FUNCTION public.calculate_next_scan_time(tier protection_tier, frequency TEXT)
RETURNS TIMESTAMP WITH TIME ZONE AS $$
BEGIN
    RETURN CASE frequency
        WHEN 'hourly' THEN NOW() + INTERVAL '1 hour'
        WHEN 'daily' THEN NOW() + INTERVAL '1 day'
        WHEN 'weekly' THEN NOW() + INTERVAL '7 days'
        ELSE NULL
    END;
END;
$$ LANGUAGE plpgsql IMMUTABLE;