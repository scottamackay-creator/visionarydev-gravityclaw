# VisionaryDev Edge Functions Reference

## Complete List of Edge Functions

### AI & Agents (25 functions)
| Function | Description |
|----------|-------------|
| `grok-chat` | Main AI chat handler |
| `grok-code-review` | Code analysis and review |
| `grok-commands` | Command execution |
| `grok-context-builder` | Context aggregation |
| `grok-daily-digest` | Daily summary generation |
| `grok-debug` | AI debugging assistance |
| `grok-dependencies` | Dependency analysis |
| `grok-documentation` | Documentation generation |
| `grok-ethics` | Ethical AI checks |
| `grok-evolve` | AI self-improvement |
| `grok-file-ops` | File operations |
| `grok-git` | Git operations |
| `grok-learn` | Learning system |
| `grok-migrations` | Database migrations |
| `grok-optimization` | Performance optimization |
| `grok-project-context` | Project understanding |
| `grok-quality-check` | Quality validation |
| `grok-react-generator` | React code generation |
| `grok-research` | Web research |
| `grok-scaffold` | Project scaffolding |
| `grok-scheduler` | Task scheduling |
| `grok-security` | Security analysis |
| `grok-summarize-memory` | Memory summarization |
| `grok-testing` | Test generation |
| `grok-tools` | Tool execution |
| `grok-typescript` | TypeScript helpers |
| `grok-vision` | Image analysis |
| `grok-xr` | XR/VR support |

### Creative & Branding (10 functions)
| Function | Description |
|----------|-------------|
| `aura-brand-extractor` | Brand element extraction |
| `aura-creative-agent` | Creative asset generation |
| `aura-evolve` | Creative AI evolution |
| `aura-music` | Music generation |
| `aura-sfx` | Sound effects generation |
| `aura-voice` | Voice synthesis |
| `brand-analyzer` | Brand analysis |
| `jade-evaluator` | Design evaluation |
| `eggburt-evaluator` | Competitive analysis |
| `figma-analyze` | Figma file analysis |

### Testing & Quality (12 functions)
| Function | Description |
|----------|-------------|
| `synthetic-agent-runner` | Test agent execution |
| `synthetic-ai-analyzer` | AI-powered test analysis |
| `synthetic-daily-builder` | Daily build automation |
| `synthetic-evolution` | Test evolution |
| `synthetic-orchestrator` | Test orchestration |
| `synthetic-scheduler` | Test scheduling |
| `design-system-check` | Design consistency |
| `perf-analyzer` | Performance analysis |
| `seo-analyzer` | SEO analysis |
| `wcag-analyzer` | Accessibility analysis |
| `lumen-accessibility` | A11y checks |
| `review-board` | Review automation |

### Security (6 functions)
| Function | Description |
|----------|-------------|
| `alexander-suite` | Security scanning |
| `scheduled-security-scan` | Scheduled scans |
| `emergency-auth` | Emergency access |
| `live-edit-auth` | Live editing auth |
| `self-heal` | Auto-recovery |
| `health-predictor` | Health prediction |

### Deployment & Infrastructure (10 functions)
| Function | Description |
|----------|-------------|
| `publish-project` | Site publishing |
| `live-deploy` | Live deployment |
| `r2-deploy` | R2 static hosting |
| `site-deploy` | Site deployment |
| `build-project` | Build automation |
| `auto-build` | Auto-build triggers |
| `auto-optimize` | Auto optimization |
| `site-health` | Health monitoring |
| `heartbeat` | Uptime monitoring |
| `verify-domain` | Domain verification |

### Commerce & Payments (8 functions)
| Function | Description |
|----------|-------------|
| `create-checkout` | Stripe checkout |
| `stripe-webhook` | Payment webhooks |
| `verify-payment` | Payment verification |
| `add-credits` | Credit addition |
| `consume-credits` | Credit consumption |
| `claim-daily-bonus` | Daily bonus |
| `sterling-revenue` | Revenue analytics |
| `madison-advertising` | Ad management |

### Media & Storage (8 functions)
| Function | Description |
|----------|-------------|
| `generate-image` | Image generation |
| `generate-video` | Video generation |
| `check-video-status` | Video status check |
| `cloudflare-images` | Cloudflare Images |
| `cloudflare-analytics` | CF analytics |
| `migrate-to-r2` | R2 migration |
| `log-cloudflare-usage` | Usage logging |
| `validate-upload` | Upload validation |

### Orchestration (8 functions)
| Function | Description |
|----------|-------------|
| `gabriel-orchestrator` | Multi-agent orchestration |
| `tempo-orchestrator` | Workflow timing |
| `commander-agent` | Command dispatch |
| `agent-lex` | Legal compliance |
| `agent-neo` | New agent training |
| `atlas-architect` | Architecture design |
| `catalyst-growth` | Growth automation |
| `phoenix-content` | Content recovery |

### Utilities (13 functions)
| Function | Description |
|----------|-------------|
| `ai-router` | AI model routing |
| `api-gateway` | API gateway |
| `api-proxy` | API proxy |
| `cf-workers-ai` | Workers AI bridge |
| `clone-website` | Website cloning |
| `competitive-analyzer` | Competition analysis |
| `control-room-apply` | Control room changes |
| `echo-advocate` | Feedback collection |
| `export-platform` | Platform export |
| `hermes-communicator` | Notifications |
| `legal-generator` | Legal docs |
| `lookup-site` | Site lookup |
| `manage-integration-token` | Token management |
| `manage-secrets` | Secret management |
| `manage-user-role` | Role management |
| `neo-realtime` | Realtime events |
| `platform-bootstrap` | Platform init |
| `sage-knowledge` | Knowledge base |
| `send-alert` | Alert dispatch |
| `send-branded-email` | Branded emails |
| `track-analytics` | Analytics tracking |
| `track-site-visit` | Visit tracking |
| `ab-variants` | A/B testing |
| `bootstrap-recovery` | Recovery bootstrap |
| `alert-dispatcher` | Alert routing |
| `lex-evolve` | Lex AI evolution |
| `lex-scheduler` | Lex scheduling |

## Shared Utilities

Located in `supabase/functions/_shared/`:

- `cors.ts` - CORS headers
- `supabase.ts` - Supabase client
- `auth.ts` - Auth helpers
- `ai.ts` - AI utilities
- `utils.ts` - Common utilities

## Required Secrets

Set these in Supabase Edge Function Secrets:

```
# Core
SUPABASE_SERVICE_ROLE_KEY

# AI
XAI_API_KEY

# Payments
STRIPE_SECRET_KEY
STRIPE_WEBHOOK_SECRET

# Cloudflare
CLOUDFLARE_ACCOUNT_ID
CLOUDFLARE_API_TOKEN
CLOUDFLARE_R2_ACCESS_KEY_ID
CLOUDFLARE_R2_SECRET_ACCESS_KEY

# Email
RESEND_API_KEY

# Analytics (optional)
PLAUSIBLE_API_KEY
```
