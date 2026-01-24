# VisionaryDev Platform - Full Export Documentation

## 📋 Project Overview

**Project Name:** VisionaryDev  
**Platform:** Lovable.dev + Supabase (Lovable Cloud)  
**Published URL:** https://visionarydev.lovable.app  
**Custom Domain:** visionarydev.pro  
**Preview URL:** https://id-preview--3b781a2a-9d41-4086-aca4-8382a7822568.lovable.app  

---

## 🗂️ Project Structure

```
visionarydev/
├── src/                          # Frontend React application
│   ├── components/               # UI components (200+ files)
│   ├── hooks/                    # Custom React hooks (50+ files)
│   ├── pages/                    # Route pages
│   ├── contexts/                 # React context providers
│   ├── utils/                    # Utility functions
│   ├── lib/                      # Library configurations
│   ├── integrations/             # Supabase client & types
│   ├── layouts/                  # Layout components
│   ├── locales/                  # i18n translations
│   ├── styles/                   # Additional stylesheets
│   ├── constants/                # App constants
│   ├── data/                     # Static data files
│   ├── App.tsx                   # Main app component
│   ├── main.tsx                  # React entry point
│   └── index.css                 # Global styles & design system
│
├── supabase/
│   ├── functions/                # 100+ Edge Functions (Deno)
│   │   ├── _shared/              # Shared utilities
│   │   ├── grok-*/               # AI assistant functions
│   │   ├── aura-*/               # Creative/branding AI
│   │   ├── synthetic-*/          # Testing automation
│   │   ├── alexander-*/          # Security scanning
│   │   └── [many more...]        # See full list below
│   ├── migrations/               # Database migrations
│   └── config.toml               # Supabase configuration
│
├── cloudflare-worker/            # Cloudflare Worker for subdomain routing
│   └── subdomain-router.js       # Wildcard *.visionarydev.pro router
│
├── public/                       # Static assets
├── package.json                  # Dependencies
├── vite.config.ts                # Vite build config
├── tailwind.config.ts            # Tailwind CSS config
├── index.html                    # HTML entry point
└── .env                          # Environment variables (template)
```

---

## 🔧 Technology Stack

### Frontend
- **Framework:** React 18.3+ with TypeScript
- **Build Tool:** Vite 5.4
- **Styling:** Tailwind CSS 3.4 + shadcn/ui
- **State Management:** TanStack Query (React Query)
- **Routing:** React Router v7
- **Animation:** Framer Motion
- **Charts:** Recharts
- **Editor:** Monaco Editor
- **Form Handling:** React Hook Form + Zod

### Backend (Lovable Cloud / Supabase)
- **Database:** PostgreSQL 14.1
- **Auth:** Supabase Auth
- **Edge Functions:** Deno runtime (100+ functions)
- **Storage:** Supabase Storage + Cloudflare R2
- **Realtime:** Supabase Realtime subscriptions

### Infrastructure
- **Hosting:** Lovable.dev
- **CDN:** Cloudflare
- **Worker:** Cloudflare Workers (subdomain routing)
- **Storage:** Cloudflare R2 (static site hosting)

---

## 🗄️ Database Schema

**Total Tables:** 218

### Core Tables
| Table | Description |
|-------|-------------|
| `profiles` | User profiles and subscription info |
| `projects` | User projects and sites |
| `project_files` | Project source files |
| `project_versions` | Version history |
| `chat_sessions` | AI chat sessions |
| `chat_messages` | Chat message history |

### AI & Agent Tables
| Table | Description |
|-------|-------------|
| `grok_memory` | AI memory/context storage |
| `grok_evolution_log` | AI evolution history |
| `agent_knowledge_base` | Shared agent knowledge |
| `agent_collaboration_log` | Multi-agent collaboration |
| `synthetic_agent_evolution` | Agent training data |

### Security & Auth
| Table | Description |
|-------|-------------|
| `user_roles` | Role-based access control |
| `api_keys` | API key management |
| `audit_logs` | Security audit trail |
| `active_sessions` | Session management |
| `security_events` | Security incident logs |

### Commerce
| Table | Description |
|-------|-------------|
| `credit_transactions` | Credit/token usage |
| `credit_packs` | Purchasable credit packs |
| `redemption_codes` | Promo/redemption codes |
| `referrals` | Referral tracking |

---

## ⚙️ Edge Functions (100+)

### AI Agents
- `grok-chat` - Main AI chat handler
- `grok-evolve` - AI self-improvement
- `grok-code-review` - Code analysis
- `grok-scaffold` - Project scaffolding
- `aura-creative-agent` - Creative asset generation
- `jade-evaluator` - Design evaluation
- `synthetic-orchestrator` - Test automation

### Core Functions
- `create-checkout` - Stripe checkout
- `stripe-webhook` - Payment webhooks
- `publish-project` - Site publishing
- `live-deploy` - Live deployments
- `r2-deploy` - R2 static hosting
- `site-health` - Health monitoring

### Security
- `alexander-suite` - Security scanning
- `grok-security` - Security analysis
- `scheduled-security-scan` - Automated scans

---

## 🔐 Environment Variables

Create a `.env` file with these variables:

```env
# Supabase (Required)
VITE_SUPABASE_URL=https://[project-id].supabase.co
VITE_SUPABASE_PUBLISHABLE_KEY=[anon-key]
VITE_SUPABASE_PROJECT_ID=[project-id]

# Edge Function Secrets (Set in Supabase Dashboard)
SUPABASE_SERVICE_ROLE_KEY=[service-role-key]
XAI_API_KEY=[xai-api-key]  # For Grok AI
STRIPE_SECRET_KEY=[stripe-secret]
STRIPE_WEBHOOK_SECRET=[webhook-secret]
CLOUDFLARE_ACCOUNT_ID=[cf-account]
CLOUDFLARE_API_TOKEN=[cf-token]
CLOUDFLARE_R2_ACCESS_KEY_ID=[r2-access]
CLOUDFLARE_R2_SECRET_ACCESS_KEY=[r2-secret]
```

---

## 🚀 Migration Guide

### Option 1: Vercel Deployment

```bash
# 1. Clone the repository
git clone [your-repo-url]
cd visionarydev

# 2. Install dependencies
npm install

# 3. Build for production
npm run build

# 4. Deploy to Vercel
vercel deploy --prod
```

**Vercel Configuration (`vercel.json`):**
```json
{
  "framework": "vite",
  "buildCommand": "npm run build",
  "outputDirectory": "dist",
  "rewrites": [
    { "source": "/(.*)", "destination": "/index.html" }
  ]
}
```

### Option 2: DigitalOcean App Platform

1. Connect your GitHub repository
2. Select "Static Site"
3. Configure:
   - Build Command: `npm run build`
   - Output Directory: `dist`
4. Add environment variables
5. Deploy

### Option 3: Self-Hosted (Node.js)

```bash
# Build
npm run build

# Serve with a static server
npm install -g serve
serve -s dist -l 3000
```

---

## 📦 Database Migration Script

To export and import the database:

```sql
-- Export schema (run in Supabase SQL Editor)
-- This generates the CREATE TABLE statements

-- Import to new Supabase project:
-- 1. Create new Supabase project
-- 2. Run migrations from supabase/migrations/ folder
-- 3. Use pg_dump for data export:

pg_dump -h [old-host] -U postgres -d postgres \
  --data-only --no-owner \
  > data_export.sql

-- Import to new database:
psql -h [new-host] -U postgres -d postgres \
  < data_export.sql
```

---

## 🌐 Cloudflare Worker Setup

The `cloudflare-worker/subdomain-router.js` handles:
- `visionarydev.pro` → Redirects to main app
- `www.visionarydev.pro` → Redirects to main app
- `*.visionarydev.pro` → Serves user sites from R2

### Deployment Steps:
1. Go to Cloudflare Dashboard → Workers & Pages
2. Create new Worker
3. Paste the code from `subdomain-router.js`
4. Add environment variables:
   - `SUPABASE_URL`
   - `SUPABASE_ANON_KEY`
5. Bind R2 bucket as `R2_BUCKET`
6. Add custom routes:
   - `visionarydev.pro/*`
   - `*.visionarydev.pro/*`

---

## 📊 Export Checklist

- [x] Frontend code (`src/`)
- [x] Edge functions (`supabase/functions/`)
- [x] Cloudflare worker (`cloudflare-worker/`)
- [x] Database schema (218 tables)
- [x] Database functions (70+ stored procedures)
- [x] Configuration files
- [x] Design system (`index.css`, `tailwind.config.ts`)
- [x] Dependencies (`package.json`)
- [x] Build configuration (`vite.config.ts`)

---

## 📞 Support

- **Lovable Docs:** https://docs.lovable.dev
- **Supabase Docs:** https://supabase.com/docs
- **Project Issues:** Use the Git repository issues

---

*Generated: 2026-01-24*
