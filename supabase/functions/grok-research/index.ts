import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

interface ResearchRequest {
  projectIdea: string;
  category?: string;
  depth?: "quick" | "standard" | "deep";
}

interface CompetitorInsight {
  name: string;
  url: string;
  features: string[];
  designPatterns: string[];
  colorScheme?: string;
  uniqueElements?: string[];
}

interface ColorPalette {
  primary: string;
  secondary: string;
  accent: string;
  background: string;
  text: string;
  gradient: string;
  inspiration: string;
}

interface ResearchBrief {
  category: string;
  competitors: CompetitorInsight[];
  recommendedFeatures: string[];
  designTrends: string[];
  uniqueDifferentiators: string[];
  suggestedAPIs: Array<{
    name: string;
    purpose: string;
    cost: string;
    difficulty: string;
  }>;
  colorPalette?: ColorPalette;
  summary: string;
}

// Category detection patterns
const CATEGORY_PATTERNS: Record<string, string[]> = {
  "fitness": ["fitness", "workout", "gym", "exercise", "health", "training", "wellness", "yoga", "nutrition"],
  "ecommerce": ["shop", "store", "ecommerce", "sell", "products", "marketplace", "cart", "checkout"],
  "saas": ["saas", "dashboard", "analytics", "platform", "tool", "software", "service", "subscription"],
  "portfolio": ["portfolio", "personal", "resume", "cv", "showcase", "freelance", "designer", "developer"],
  "social": ["social", "community", "chat", "messaging", "network", "forum", "connect", "share"],
  "education": ["education", "learning", "course", "tutorial", "school", "teach", "training", "lesson"],
  "finance": ["finance", "fintech", "banking", "money", "investment", "trading", "crypto", "payment"],
  "travel": ["travel", "booking", "hotel", "flight", "vacation", "trip", "tourism", "destination"],
  "food": ["food", "restaurant", "recipe", "cooking", "delivery", "menu", "cafe", "dining"],
  "media": ["media", "streaming", "video", "music", "podcast", "entertainment", "content"],
  "productivity": ["productivity", "todo", "task", "calendar", "notes", "organizer", "planning"],
  "healthcare": ["healthcare", "medical", "doctor", "patient", "clinic", "appointment", "telehealth"],
};

// API recommendations by category
const API_RECOMMENDATIONS: Record<string, Array<{ name: string; purpose: string; cost: string; difficulty: string }>> = {
  "fitness": [
    { name: "Strava API", purpose: "Activity tracking integration", cost: "Free tier available", difficulty: "medium" },
    { name: "Nutritionix API", purpose: "Food and nutrition data", cost: "$0.005/call", difficulty: "easy" },
  ],
  "ecommerce": [
    { name: "Stripe", purpose: "Payment processing", cost: "2.9% + 30¢ per transaction", difficulty: "easy" },
    { name: "Shippo", purpose: "Shipping and tracking", cost: "Free tier available", difficulty: "medium" },
  ],
  "saas": [
    { name: "Stripe", purpose: "Subscription billing", cost: "2.9% + 30¢ per transaction", difficulty: "easy" },
    { name: "Resend", purpose: "Transactional emails", cost: "Free tier: 3K emails/month", difficulty: "easy" },
  ],
  "social": [
    { name: "Stream", purpose: "Chat and activity feeds", cost: "Free tier available", difficulty: "medium" },
    { name: "Pusher", purpose: "Real-time messaging", cost: "Free tier: 200K messages/day", difficulty: "easy" },
  ],
  "finance": [
    { name: "Plaid", purpose: "Bank account integration", cost: "$0.30/connection + usage", difficulty: "medium" },
    { name: "Stripe", purpose: "Payment processing", cost: "2.9% + 30¢ per transaction", difficulty: "easy" },
  ],
  "default": [
    { name: "Supabase Auth", purpose: "Authentication", cost: "Free", difficulty: "easy" },
    { name: "Resend", purpose: "Email sending", cost: "Free tier: 3K emails/month", difficulty: "easy" },
  ],
};

function detectCategory(text: string): string {
  const lowerText = text.toLowerCase();
  for (const [category, patterns] of Object.entries(CATEGORY_PATTERNS)) {
    if (patterns.some(pattern => lowerText.includes(pattern))) {
      return category;
    }
  }
  return "general";
}

// Issue 3 Fix: Algorithmic fallback palette generation instead of hardcoded values
function hashString(str: string): number {
  let hash = 0;
  for (let i = 0; i < str.length; i++) {
    hash = ((hash << 5) - hash) + str.charCodeAt(i);
    hash = hash & hash;
  }
  return Math.abs(hash);
}

function hslToHex(h: number, s: number, l: number): string {
  s /= 100;
  l /= 100;
  const a = s * Math.min(l, 1 - l);
  const f = (n: number) => {
    const k = (n + h / 30) % 12;
    const color = l - a * Math.max(Math.min(k - 3, 9 - k, 1), -1);
    return Math.round(255 * color).toString(16).padStart(2, '0');
  };
  return `#${f(0)}${f(8)}${f(4)}`;
}

function generateFallbackPalette(projectIdea: string): ColorPalette {
  const hash = hashString(projectIdea);
  const hue = hash % 360;
  const secondaryHue = (hue + 30) % 360;
  const accentHue = (hue + 180) % 360;
  
  const primary = hslToHex(hue, 70, 50);
  const secondary = hslToHex(secondaryHue, 65, 45);
  const accent = hslToHex(accentHue, 80, 55);
  
  return {
    primary,
    secondary,
    accent,
    background: "#0a0a0a",
    text: "#fafafa",
    gradient: `linear-gradient(135deg, ${primary} 0%, ${hslToHex((hue + 60) % 360, 75, 45)} 100%)`,
    inspiration: `Algorithmically generated unique palette based on project concept (hue: ${hue}°)`
  };
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const authHeader = req.headers.get("Authorization");
    if (!authHeader) {
      return new Response(
        JSON.stringify({ error: "Missing authorization header" }),
        { status: 401, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    // Verify auth
    const supabaseUrl = Deno.env.get("SUPABASE_URL")!;
    const supabaseAnonKey = Deno.env.get("SUPABASE_ANON_KEY")!;
    const supabase = createClient(supabaseUrl, supabaseAnonKey, {
      global: { headers: { Authorization: authHeader } },
    });

    const token = authHeader.replace("Bearer ", "");
    const { data: claimsData, error: claimsError } = await supabase.auth.getClaims(token);
    if (claimsError || !claimsData?.claims) {
      return new Response(
        JSON.stringify({ error: "Unauthorized" }),
        { status: 401, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    const body: ResearchRequest = await req.json();
    const { projectIdea, category: providedCategory, depth = "standard" } = body;

    if (!projectIdea) {
      return new Response(
        JSON.stringify({ error: "Missing projectIdea" }),
        { status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    const category = providedCategory || detectCategory(projectIdea);
    const perplexityKey = Deno.env.get("PERPLEXITY_API_KEY");
    const firecrawlKey = Deno.env.get("FIRECRAWL_API_KEY");
    const lovableKey = Deno.env.get("LOVABLE_API_KEY");

    console.log(`Research request: "${projectIdea}" | Category: ${category} | Depth: ${depth}`);

    // Stage 1: Use Perplexity to find top sites in this category
    let competitorUrls: string[] = [];
    let perplexityInsights: any = null;

    if (perplexityKey) {
      try {
        console.log("Calling Perplexity for competitive research...");
        const searchQuery = `What are the top 5 best ${category} websites or apps in 2025-2026? List their URLs, key features, and what makes them stand out. Focus on design, UX, and unique features.`;
        
        const perplexityResponse = await fetch("https://api.perplexity.ai/chat/completions", {
          method: "POST",
          headers: {
            "Authorization": `Bearer ${perplexityKey}`,
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            model: "sonar",
            messages: [
              { role: "system", content: "You are a product research analyst. Provide specific, actionable insights about top products in any category. Always include specific website URLs when possible." },
              { role: "user", content: searchQuery }
            ],
            search_recency_filter: "month",
          }),
        });

        if (perplexityResponse.ok) {
          const data = await perplexityResponse.json();
          perplexityInsights = {
            content: data.choices?.[0]?.message?.content || "",
            citations: data.citations || [],
          };
          competitorUrls = (data.citations || []).slice(0, 5);
          console.log(`Perplexity found ${competitorUrls.length} competitor URLs`);
        }
      } catch (e) {
        console.error("Perplexity error:", e);
      }
    }

    // Stage 2: Use Firecrawl to scrape competitor homepages for design patterns
    let scrapedInsights: any[] = [];

    if (firecrawlKey && competitorUrls.length > 0 && depth !== "quick") {
      console.log("Scraping competitor sites with Firecrawl...");
      const scrapePromises = competitorUrls.slice(0, 3).map(async (url) => {
        try {
          const response = await fetch("https://api.firecrawl.dev/v1/scrape", {
            method: "POST",
            headers: {
              "Authorization": `Bearer ${firecrawlKey}`,
              "Content-Type": "application/json",
            },
            body: JSON.stringify({
              url,
              formats: ["markdown", "branding"],
              onlyMainContent: true,
            }),
          });

          if (response.ok) {
            const data = await response.json();
            return {
              url,
              success: true,
              markdown: data.data?.markdown?.substring(0, 2000) || "",
              branding: data.data?.branding || null,
            };
          }
        } catch (e) {
          console.error(`Scrape error for ${url}:`, e);
        }
        return { url, success: false };
      });

      scrapedInsights = await Promise.all(scrapePromises);
      console.log(`Successfully scraped ${scrapedInsights.filter(s => s.success).length} sites`);
    }

    // Stage 3: Use Lovable AI to synthesize everything into a research brief
    let researchBrief: ResearchBrief;

    // Extract color schemes from scraped branding data
    const competitorColors: string[] = [];
    scrapedInsights.filter(s => s.success && s.branding).forEach(s => {
      const branding = s.branding as any;
      if (branding?.colors) {
        Object.values(branding.colors).forEach((color: any) => {
          if (typeof color === 'string' && color.startsWith('#')) {
            competitorColors.push(color);
          }
        });
      }
    });

    if (lovableKey) {
      console.log("Synthesizing research with AI (including unique color palette)...");
      const synthesisPrompt = `
You are a product strategist AND visual designer. Based on the following research, create a comprehensive brief for building a new ${category} project.

PROJECT IDEA: ${projectIdea}

COMPETITIVE RESEARCH:
${perplexityInsights?.content || "No competitive research available."}

SCRAPED SITE DATA:
${scrapedInsights.filter(s => s.success).map(s => `
URL: ${s.url}
Content Preview: ${s.markdown?.substring(0, 500) || "N/A"}
Branding: ${JSON.stringify(s.branding) || "N/A"}
`).join("\n---\n")}

COMPETITOR COLORS DETECTED: ${competitorColors.join(', ') || 'None detected'}

Create a JSON response with this exact structure:
{
  "category": "${category}",
  "competitors": [{"name": "...", "url": "...", "features": ["..."], "designPatterns": ["..."], "colorScheme": "#hex1, #hex2", "uniqueElements": ["..."]}],
  "recommendedFeatures": ["feature 1", "feature 2", ...],
  "designTrends": ["trend 1", "trend 2", ...],
  "uniqueDifferentiators": ["idea 1", "idea 2", ...],
  "colorPalette": {
    "primary": "#hex (MUST be different from all competitor colors)",
    "secondary": "#hex (complementary to primary)",
    "accent": "#hex (bold pop color for CTAs)",
    "background": "#hex (dark: #0a-1a range, or light: #f5-ff range)",
    "text": "#hex (high contrast with background)",
    "gradient": "linear-gradient(135deg, #hex1, #hex2)",
    "inspiration": "Brief explanation of why this palette works and how it differentiates"
  },
  "summary": "A 2-3 sentence summary of the strategy"
}

CRITICAL COLOR PALETTE RULES:
1. NEVER use the exact same colors as competitors - always shift hue by at least 30 degrees
2. Create a UNIQUE palette that stands out in the ${category} space
3. Consider 2025-2026 color trends: bold gradients, neon accents on dark, muted earth tones, etc.
4. The palette should reflect the project's personality and target audience
5. Ensure WCAG AA contrast ratios between text and background

Focus on actionable, specific recommendations that will make this project world-class.`;

      try {
        const aiResponse = await fetch("https://ai.gateway.lovable.dev/v1/chat/completions", {
          method: "POST",
          headers: {
            "Authorization": `Bearer ${lovableKey}`,
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            model: "google/gemini-3-flash-preview",
            messages: [
              { role: "system", content: "You are a product research analyst. Always respond with valid JSON only, no markdown formatting." },
              { role: "user", content: synthesisPrompt }
            ],
          }),
        });

        if (aiResponse.ok) {
          const data = await aiResponse.json();
          const content = data.choices?.[0]?.message?.content || "";
          
          // Extract JSON from response
          const jsonMatch = content.match(/\{[\s\S]*\}/);
          if (jsonMatch) {
            researchBrief = JSON.parse(jsonMatch[0]);
          }
        }
      } catch (e) {
        console.error("AI synthesis error:", e);
      }
    }

    // Fallback if AI synthesis failed - now with algorithmic unique palette
    if (!researchBrief!) {
      researchBrief = {
        category,
        competitors: competitorUrls.map(url => {
          try {
            return {
              name: new URL(url).hostname.replace("www.", ""),
              url,
              features: [],
              designPatterns: ["Modern dark theme", "Glassmorphism", "Micro-interactions"],
              uniqueElements: [],
            };
          } catch {
            return {
              name: url.substring(0, 30),
              url,
              features: [],
              designPatterns: ["Modern dark theme", "Glassmorphism", "Micro-interactions"],
              uniqueElements: [],
            };
          }
        }),
        recommendedFeatures: [
          "User authentication with social login",
          "Responsive mobile-first design",
          "Real-time updates",
          "Dark/light theme toggle",
          "Smooth animations and transitions",
        ],
        designTrends: [
          "Glassmorphism with backdrop blur",
          "Gradient accents and text",
          "Bento grid layouts",
          "Micro-interactions on all interactive elements",
          "Large, bold typography",
        ],
        uniqueDifferentiators: [
          "AI-powered personalization",
          "Unique animation sequences",
          "Innovative navigation patterns",
        ],
        // Issue 3 Fix: Use algorithmic palette instead of hardcoded colors
        colorPalette: generateFallbackPalette(projectIdea),
        suggestedAPIs: API_RECOMMENDATIONS[category] || API_RECOMMENDATIONS.default,
        summary: `Based on current trends in the ${category} space, focusing on premium design with modern UI patterns will help this project stand out.`,
      };
    }

    // Add API recommendations
    researchBrief.suggestedAPIs = API_RECOMMENDATIONS[category] || API_RECOMMENDATIONS.default;

    console.log("Research complete!");
    
    return new Response(
      JSON.stringify({
        success: true,
        brief: researchBrief,
        sources: {
          perplexityCitations: perplexityInsights?.citations || [],
          scrapedSites: scrapedInsights.filter(s => s.success).map(s => s.url),
        },
      }),
      { headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );

  } catch (error) {
    console.error("Research error:", error);
    return new Response(
      JSON.stringify({ error: error instanceof Error ? error.message : "Research failed" }),
      { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  }
});
