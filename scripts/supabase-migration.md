# Supabase Migration Guide

## Overview

This guide explains how to migrate the VisionaryDev backend from Lovable Cloud to a standalone Supabase project.

## Prerequisites

1. Create a new Supabase project at https://supabase.com
2. Install Supabase CLI: `npm install -g supabase`
3. Have PostgreSQL tools installed (`psql`, `pg_dump`)

## Step 1: Export Database Schema

### Option A: Using pg_dump (Recommended)

```bash
# Get your database password from Supabase Dashboard > Settings > Database

# Export schema only
pg_dump "postgresql://postgres:[PASSWORD]@db.didqlskmpdqtjhlghwir.supabase.co:5432/postgres" \
  --schema-only \
  --no-owner \
  --no-privileges \
  --schema=public \
  -f schema_export.sql

# Export data (optional - for specific tables)
pg_dump "postgresql://postgres:[PASSWORD]@db.didqlskmpdqtjhlghwir.supabase.co:5432/postgres" \
  --data-only \
  --no-owner \
  --schema=public \
  -f data_export.sql
```

### Option B: Using Supabase CLI

```bash
# Link to old project
supabase link --project-ref didqlskmpdqtjhlghwir

# Pull schema
supabase db pull --schema public
```

## Step 2: Import to New Project

```bash
# Connect to new project
psql "postgresql://postgres:[NEW_PASSWORD]@db.[NEW_PROJECT_REF].supabase.co:5432/postgres"

# Run schema export
\i schema_export.sql

# Run data export (if needed)
\i data_export.sql
```

## Step 3: Deploy Edge Functions

```bash
# Navigate to project root
cd visionarydev

# Link to new project
supabase link --project-ref [NEW_PROJECT_REF]

# Deploy all functions
supabase functions deploy

# Or deploy specific functions
supabase functions deploy grok-chat
supabase functions deploy create-checkout
supabase functions deploy stripe-webhook
```

## Step 4: Configure Edge Function Secrets

In Supabase Dashboard > Edge Functions > Secrets, add:

```
# Required for AI features
XAI_API_KEY=[your-xai-key]

# Required for payments
STRIPE_SECRET_KEY=[your-stripe-key]
STRIPE_WEBHOOK_SECRET=[your-webhook-secret]

# Required for Cloudflare integration
CLOUDFLARE_ACCOUNT_ID=[your-account-id]
CLOUDFLARE_API_TOKEN=[your-api-token]
CLOUDFLARE_R2_ACCESS_KEY_ID=[your-r2-access-key]
CLOUDFLARE_R2_SECRET_ACCESS_KEY=[your-r2-secret]

# Optional - for email
RESEND_API_KEY=[your-resend-key]
```

## Step 5: Update Frontend Environment

Create/update `.env`:

```env
VITE_SUPABASE_URL=https://[NEW_PROJECT_REF].supabase.co
VITE_SUPABASE_PUBLISHABLE_KEY=[NEW_ANON_KEY]
VITE_SUPABASE_PROJECT_ID=[NEW_PROJECT_REF]
```

## Step 6: Configure Auth

In Supabase Dashboard > Authentication > Settings:

1. **URL Configuration:**
   - Site URL: `https://your-domain.com`
   - Redirect URLs: Add your allowed redirect URLs

2. **Email Templates:**
   - Customize confirmation, reset, and invite emails

3. **Providers:**
   - Enable desired OAuth providers (Google, GitHub, etc.)

## Step 7: Storage Buckets

Create these storage buckets in the new project:

```sql
-- Run in SQL Editor
INSERT INTO storage.buckets (id, name, public) VALUES
  ('avatars', 'avatars', true),
  ('project-assets', 'project-assets', false),
  ('admin-assets', 'admin-assets', false),
  ('generated-media', 'generated-media', false);
```

Set up storage policies as needed.

## Step 8: Enable Realtime

```sql
-- Enable realtime for specific tables
ALTER PUBLICATION supabase_realtime ADD TABLE public.chat_messages;
ALTER PUBLICATION supabase_realtime ADD TABLE public.projects;
ALTER PUBLICATION supabase_realtime ADD TABLE public.active_sessions;
```

## Step 9: Test the Migration

1. Run the frontend: `npm run dev`
2. Test authentication flow
3. Test database operations
4. Test edge function calls
5. Verify realtime subscriptions

## Troubleshooting

### RLS Policy Errors
If you get permission errors, check that all RLS policies were migrated:
```sql
SELECT * FROM pg_policies WHERE schemaname = 'public';
```

### Function Errors
Check edge function logs:
```bash
supabase functions logs grok-chat --tail
```

### Type Mismatches
Regenerate TypeScript types:
```bash
supabase gen types typescript --project-id [NEW_PROJECT_REF] > src/integrations/supabase/types.ts
```

## Key Tables to Migrate

Priority tables for data migration:

1. `profiles` - User data
2. `projects` - User projects
3. `project_files` - Project source files
4. `platform_config` - Platform settings
5. `admin_templates` - Templates
6. `credit_packs` - Credit configurations
7. `redemption_codes` - Promo codes

## Edge Functions List

Critical edge functions to verify after deployment:

- `grok-chat` - AI chat
- `create-checkout` - Stripe checkout
- `stripe-webhook` - Payment webhooks
- `publish-project` - Site publishing
- `r2-deploy` - R2 deployment
- `site-health` - Health checks
