-- VisionaryDev Database Export Script
-- Run this in Supabase SQL Editor to export data

-- =====================================================
-- SCHEMA EXPORT COMMANDS (Run pg_dump externally)
-- =====================================================

/*
To export the full database schema and data, run these commands
from a terminal with PostgreSQL tools installed:

# Export schema only
pg_dump "postgresql://postgres:[PASSWORD]@db.didqlskmpdqtjhlghwir.supabase.co:5432/postgres" \
  --schema-only \
  --no-owner \
  --no-privileges \
  -f schema_export.sql

# Export data only (for specific tables)
pg_dump "postgresql://postgres:[PASSWORD]@db.didqlskmpdqtjhlghwir.supabase.co:5432/postgres" \
  --data-only \
  --no-owner \
  -t public.profiles \
  -t public.projects \
  -t public.project_files \
  -t public.chat_sessions \
  -t public.chat_messages \
  -t public.platform_config \
  -t public.admin_templates \
  -t public.component_library \
  -t public.credit_packs \
  -t public.redemption_codes \
  -f data_export.sql

# Full export (schema + data)
pg_dump "postgresql://postgres:[PASSWORD]@db.didqlskmpdqtjhlghwir.supabase.co:5432/postgres" \
  --no-owner \
  --no-privileges \
  -f full_export.sql
*/

-- =====================================================
-- EXPORT PLATFORM CONFIGURATION
-- =====================================================

-- Get all platform config
SELECT json_agg(row_to_json(t))
FROM (SELECT * FROM platform_config) t;

-- Get all templates
SELECT json_agg(row_to_json(t))
FROM (SELECT * FROM admin_templates) t;

-- Get all credit packs
SELECT json_agg(row_to_json(t))
FROM (SELECT * FROM credit_packs) t;

-- Get redemption codes (without sensitive data)
SELECT json_agg(row_to_json(t))
FROM (
  SELECT code, code_type, description, is_active, max_uses, current_uses, valid_from, valid_until
  FROM redemption_codes
) t;

-- =====================================================
-- USER STATISTICS (Anonymized)
-- =====================================================

SELECT json_build_object(
  'total_users', (SELECT COUNT(*) FROM profiles),
  'by_tier', json_build_object(
    'free', (SELECT COUNT(*) FROM profiles WHERE subscription_tier = 'free'),
    'starter', (SELECT COUNT(*) FROM profiles WHERE subscription_tier = 'starter'),
    'pro', (SELECT COUNT(*) FROM profiles WHERE subscription_tier = 'pro'),
    'enterprise', (SELECT COUNT(*) FROM profiles WHERE subscription_tier = 'enterprise')
  ),
  'total_projects', (SELECT COUNT(*) FROM projects),
  'published_projects', (SELECT COUNT(*) FROM projects WHERE is_published = true)
);

-- =====================================================
-- DATABASE FUNCTIONS LIST
-- =====================================================

SELECT 
  routine_name as function_name,
  routine_type,
  data_type as return_type
FROM information_schema.routines
WHERE routine_schema = 'public'
ORDER BY routine_name;

-- =====================================================
-- TABLES WITH ROW COUNTS
-- =====================================================

SELECT 
  schemaname,
  relname as table_name,
  n_live_tup as row_count
FROM pg_stat_user_tables
WHERE schemaname = 'public'
ORDER BY n_live_tup DESC;

-- =====================================================
-- RLS POLICIES
-- =====================================================

SELECT 
  schemaname,
  tablename,
  policyname,
  permissive,
  roles,
  cmd,
  qual,
  with_check
FROM pg_policies
WHERE schemaname = 'public'
ORDER BY tablename, policyname;

-- =====================================================
-- INDEXES
-- =====================================================

SELECT
  schemaname,
  tablename,
  indexname,
  indexdef
FROM pg_indexes
WHERE schemaname = 'public'
ORDER BY tablename, indexname;

-- =====================================================
-- TRIGGERS
-- =====================================================

SELECT 
  event_object_table as table_name,
  trigger_name,
  event_manipulation,
  action_timing,
  action_statement
FROM information_schema.triggers
WHERE trigger_schema = 'public'
ORDER BY event_object_table, trigger_name;
