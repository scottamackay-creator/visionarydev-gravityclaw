export interface APIRecommendation {
  name: string;
  category: string;
  purpose: string;
  cost: string;
  costDetails?: string;
  pros: string[];
  cons: string[];
  difficulty: "easy" | "medium" | "hard";
  setupTime: string;
  documentation: string;
  lovableIntegration: boolean;
}

export const API_RECOMMENDATIONS: Record<string, APIRecommendation[]> = {
  payments: [
    {
      name: "Stripe",
      category: "payments",
      purpose: "Payment processing, subscriptions, invoicing",
      cost: "2.9% + 30¢ per transaction",
      costDetails: "No monthly fees. Volume discounts available.",
      pros: [
        "Best developer experience",
        "Extensive documentation",
        "Works in 46+ countries",
        "Built-in fraud protection",
        "One-click checkout available",
      ],
      cons: [
        "Higher fees for international cards (+1%)",
        "Account holds possible for new accounts",
      ],
      difficulty: "easy",
      setupTime: "5-10 minutes",
      documentation: "https://stripe.com/docs",
      lovableIntegration: true,
    },
    {
      name: "PayPal",
      category: "payments",
      purpose: "Payment processing, buyer protection",
      cost: "2.9% + 30¢ per transaction",
      costDetails: "Similar to Stripe. Higher for micropayments.",
      pros: [
        "Trusted by consumers",
        "Easy checkout without card entry",
        "Strong buyer protection",
      ],
      cons: [
        "Less developer-friendly API",
        "Account freezes more common",
        "Lower conversion on checkout forms",
      ],
      difficulty: "medium",
      setupTime: "15-30 minutes",
      documentation: "https://developer.paypal.com",
      lovableIntegration: false,
    },
    {
      name: "Paddle",
      category: "payments",
      purpose: "SaaS billing with tax handling",
      cost: "5% + 50¢ per transaction",
      costDetails: "Higher fees but handles sales tax globally.",
      pros: [
        "Handles VAT/sales tax automatically",
        "Merchant of record (less liability)",
        "Built-in subscription management",
      ],
      cons: [
        "Higher transaction fees",
        "Less flexibility than Stripe",
        "Slower payouts",
      ],
      difficulty: "medium",
      setupTime: "30-60 minutes",
      documentation: "https://developer.paddle.com",
      lovableIntegration: false,
    },
  ],
  
  authentication: [
    {
      name: "Lovable Cloud Auth",
      category: "authentication",
      purpose: "User authentication, social login, session management",
      cost: "Free (included)",
      costDetails: "Included with Lovable Cloud at no extra cost.",
      pros: [
        "Zero configuration needed",
        "Built into your project",
        "Social login support",
        "Secure by default",
      ],
      cons: [
        "Limited customization vs dedicated providers",
      ],
      difficulty: "easy",
      setupTime: "Already set up",
      documentation: "https://docs.lovable.dev",
      lovableIntegration: true,
    },
    {
      name: "Auth0",
      category: "authentication",
      purpose: "Enterprise authentication, SSO, MFA",
      cost: "$23/month (7K users)",
      costDetails: "Free up to 7,000 users, then paid tiers.",
      pros: [
        "Enterprise-grade security",
        "Extensive social providers",
        "Advanced MFA options",
        "SSO for enterprises",
      ],
      cons: [
        "Complex setup",
        "Can get expensive at scale",
        "Steep learning curve",
      ],
      difficulty: "hard",
      setupTime: "1-2 hours",
      documentation: "https://auth0.com/docs",
      lovableIntegration: false,
    },
    {
      name: "Clerk",
      category: "authentication",
      purpose: "Modern auth with beautiful UI components",
      cost: "Free up to 10K MAU",
      costDetails: "$25/month for 10K+ users.",
      pros: [
        "Beautiful pre-built components",
        "Excellent DX",
        "Built-in user management UI",
        "Webhooks for sync",
      ],
      cons: [
        "Newer platform",
        "Less enterprise features than Auth0",
      ],
      difficulty: "easy",
      setupTime: "15-30 minutes",
      documentation: "https://clerk.com/docs",
      lovableIntegration: false,
    },
  ],
  
  email: [
    {
      name: "Resend",
      category: "email",
      purpose: "Transactional emails, email templates",
      cost: "Free: 3K emails/month",
      costDetails: "$20/month for 50K emails.",
      pros: [
        "Beautiful React email templates",
        "Excellent deliverability",
        "Simple API",
        "Real-time analytics",
      ],
      cons: [
        "No marketing email features",
        "Newer platform",
      ],
      difficulty: "easy",
      setupTime: "5-10 minutes",
      documentation: "https://resend.com/docs",
      lovableIntegration: true,
    },
    {
      name: "SendGrid",
      category: "email",
      purpose: "Transactional and marketing emails",
      cost: "Free: 100 emails/day",
      costDetails: "$15/month for 40K emails.",
      pros: [
        "Industry standard",
        "Marketing + transactional",
        "Email validation",
        "Advanced analytics",
      ],
      cons: [
        "Complex pricing tiers",
        "UI can be confusing",
      ],
      difficulty: "medium",
      setupTime: "15-30 minutes",
      documentation: "https://docs.sendgrid.com",
      lovableIntegration: false,
    },
  ],
  
  storage: [
    {
      name: "Lovable Cloud Storage",
      category: "storage",
      purpose: "File uploads, image storage, CDN",
      cost: "Free (included)",
      costDetails: "Generous limits included with Lovable Cloud.",
      pros: [
        "Zero configuration",
        "Built-in CDN",
        "Automatic optimization",
        "Secure by default",
      ],
      cons: [
        "Size limits apply",
      ],
      difficulty: "easy",
      setupTime: "Already set up",
      documentation: "https://docs.lovable.dev",
      lovableIntegration: true,
    },
    {
      name: "Cloudinary",
      category: "storage",
      purpose: "Image and video transformation",
      cost: "Free: 25K transformations/month",
      costDetails: "$89/month for higher usage.",
      pros: [
        "Automatic image optimization",
        "On-the-fly transformations",
        "Video processing",
        "AI-powered cropping",
      ],
      cons: [
        "Can get expensive at scale",
        "Complex URL parameters",
      ],
      difficulty: "medium",
      setupTime: "15-30 minutes",
      documentation: "https://cloudinary.com/documentation",
      lovableIntegration: false,
    },
  ],
  
  ai: [
    {
      name: "Lovable AI",
      category: "ai",
      purpose: "AI chat, text generation, image generation",
      cost: "Included with credits",
      costDetails: "Uses your Lovable workspace credits.",
      pros: [
        "No API key needed",
        "Multiple models available",
        "Already integrated",
        "Streaming support",
      ],
      cons: [
        "Credit-based usage",
      ],
      difficulty: "easy",
      setupTime: "Already set up",
      documentation: "https://docs.lovable.dev",
      lovableIntegration: true,
    },
    {
      name: "OpenAI",
      category: "ai",
      purpose: "GPT models, DALL-E, embeddings",
      cost: "Pay per token",
      costDetails: "GPT-4: ~$0.03/1K input, $0.06/1K output",
      pros: [
        "Most capable models",
        "Extensive documentation",
        "Function calling",
        "Vision capabilities",
      ],
      cons: [
        "Requires API key",
        "Can get expensive",
        "Rate limits",
      ],
      difficulty: "medium",
      setupTime: "10-15 minutes",
      documentation: "https://platform.openai.com/docs",
      lovableIntegration: false,
    },
  ],
  
  maps: [
    {
      name: "Mapbox",
      category: "maps",
      purpose: "Custom maps, geocoding, routing",
      cost: "Free: 50K loads/month",
      costDetails: "$5/1K additional loads.",
      pros: [
        "Beautiful custom styles",
        "Great mobile performance",
        "3D maps support",
        "Turn-by-turn navigation",
      ],
      cons: [
        "More complex than Google Maps",
        "Smaller POI database",
      ],
      difficulty: "medium",
      setupTime: "15-30 minutes",
      documentation: "https://docs.mapbox.com",
      lovableIntegration: false,
    },
    {
      name: "Google Maps",
      category: "maps",
      purpose: "Maps, places, directions",
      cost: "$200/month free credit",
      costDetails: "$7/1K loads after credit.",
      pros: [
        "Best POI data",
        "Street View",
        "Familiar to users",
        "Extensive place details",
      ],
      cons: [
        "Can get expensive",
        "Less customizable",
        "Complex pricing",
      ],
      difficulty: "easy",
      setupTime: "10-15 minutes",
      documentation: "https://developers.google.com/maps",
      lovableIntegration: false,
    },
  ],
  
  analytics: [
    {
      name: "Plausible",
      category: "analytics",
      purpose: "Privacy-focused web analytics",
      cost: "$9/month (10K pageviews)",
      costDetails: "Scales with pageviews.",
      pros: [
        "GDPR compliant",
        "No cookie banner needed",
        "Simple, clean dashboard",
        "Lightweight script",
      ],
      cons: [
        "Less detailed than GA",
        "No free tier",
        "Limited user-level data",
      ],
      difficulty: "easy",
      setupTime: "5 minutes",
      documentation: "https://plausible.io/docs",
      lovableIntegration: false,
    },
    {
      name: "PostHog",
      category: "analytics",
      purpose: "Product analytics, session recordings, A/B tests",
      cost: "Free: 1M events/month",
      costDetails: "Generous free tier for startups.",
      pros: [
        "All-in-one product suite",
        "Session recordings",
        "Feature flags",
        "Self-host option",
      ],
      cons: [
        "Can be complex",
        "Heavy SDK",
      ],
      difficulty: "medium",
      setupTime: "15-30 minutes",
      documentation: "https://posthog.com/docs",
      lovableIntegration: false,
    },
  ],
  
  realtime: [
    {
      name: "Lovable Cloud Realtime",
      category: "realtime",
      purpose: "Real-time database subscriptions",
      cost: "Free (included)",
      costDetails: "Included with Lovable Cloud.",
      pros: [
        "Built into your database",
        "No extra setup",
        "Row-level subscriptions",
        "Presence features",
      ],
      cons: [
        "Tied to database changes",
      ],
      difficulty: "easy",
      setupTime: "Already set up",
      documentation: "https://docs.lovable.dev",
      lovableIntegration: true,
    },
    {
      name: "Pusher",
      category: "realtime",
      purpose: "Real-time messaging, presence, notifications",
      cost: "Free: 200K messages/day",
      costDetails: "$49/month for 2M messages.",
      pros: [
        "Simple API",
        "Great documentation",
        "Presence channels",
        "Client events",
      ],
      cons: [
        "Per-message pricing",
        "Can get expensive",
      ],
      difficulty: "easy",
      setupTime: "10-15 minutes",
      documentation: "https://pusher.com/docs",
      lovableIntegration: false,
    },
  ],
  
  search: [
    {
      name: "Algolia",
      category: "search",
      purpose: "Instant search, faceted filters",
      cost: "Free: 10K searches/month",
      costDetails: "$1/1K searches after.",
      pros: [
        "Blazing fast (<50ms)",
        "Typo tolerance",
        "Faceted search",
        "Great analytics",
      ],
      cons: [
        "Complex pricing",
        "Can get expensive at scale",
      ],
      difficulty: "medium",
      setupTime: "30-60 minutes",
      documentation: "https://www.algolia.com/doc",
      lovableIntegration: false,
    },
    {
      name: "Meilisearch",
      category: "search",
      purpose: "Open-source instant search",
      cost: "Free (self-hosted)",
      costDetails: "Cloud: $30/month starter.",
      pros: [
        "Open source",
        "Easy to set up",
        "Great for small-medium data",
        "Typo tolerance",
      ],
      cons: [
        "Less features than Algolia",
        "Smaller ecosystem",
      ],
      difficulty: "easy",
      setupTime: "15-30 minutes",
      documentation: "https://docs.meilisearch.com",
      lovableIntegration: false,
    },
  ],
};

export function getRecommendationsForCategory(category: string): APIRecommendation[] {
  const normalizedCategory = category.toLowerCase();
  
  // Map project categories to API categories
  const categoryMapping: Record<string, string[]> = {
    "fitness": ["authentication", "storage", "ai"],
    "ecommerce": ["payments", "email", "storage", "search"],
    "saas": ["payments", "authentication", "email", "analytics"],
    "social": ["authentication", "storage", "realtime"],
    "portfolio": ["email", "analytics"],
    "finance": ["payments", "authentication", "ai"],
    "education": ["authentication", "storage", "ai", "realtime"],
    "healthcare": ["authentication", "email", "storage"],
  };
  
  const apiCategories = categoryMapping[normalizedCategory] || ["authentication", "storage", "email"];
  
  const recommendations: APIRecommendation[] = [];
  for (const apiCategory of apiCategories) {
    const apis = API_RECOMMENDATIONS[apiCategory];
    if (apis) {
      // Prioritize Lovable integrations
      const sorted = [...apis].sort((a, b) => {
        if (a.lovableIntegration && !b.lovableIntegration) return -1;
        if (!a.lovableIntegration && b.lovableIntegration) return 1;
        return 0;
      });
      recommendations.push(...sorted.slice(0, 2));
    }
  }
  
  return recommendations;
}

export function formatAPIComparison(apis: APIRecommendation[]): string {
  if (apis.length === 0) return "";
  
  return apis.map(api => `
**${api.name}** (${api.difficulty} setup, ${api.setupTime})
- Cost: ${api.cost}
- ${api.lovableIntegration ? "✅ Built into Lovable" : "🔧 Requires API key"}
- Pros: ${api.pros.slice(0, 3).join(", ")}
`).join("\n");
}
