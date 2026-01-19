import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

interface ToolRequest {
  tool: string;
  params: Record<string, unknown>;
}

interface ToolResult {
  success: boolean;
  data?: unknown;
  error?: string;
}

// Tool definitions for Grok Ultra
const TOOLS: Record<string, (params: any) => Promise<ToolResult> | ToolResult> = {
  // ========== SEARCH & WEB ==========
  
  // Search the web for information
  search_web: async (params: { query: string }): Promise<ToolResult> => {
    try {
      const response = await fetch("https://ai.gateway.lovable.dev/v1/chat/completions", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "X-Lovable-Project-Id": Deno.env.get("PROJECT_ID") || "",
        },
        body: JSON.stringify({
          model: "perplexity/sonar",
          messages: [{ role: "user", content: params.query }],
          max_tokens: 2000,
        }),
      });

      if (!response.ok) {
        throw new Error(`Search failed: ${response.status}`);
      }

      const data = await response.json();
      return {
        success: true,
        data: {
          answer: data.choices?.[0]?.message?.content || "No results found",
          sources: data.citations || [],
        },
      };
    } catch (error) {
      return {
        success: false,
        error: error instanceof Error ? error.message : "Search failed",
      };
    }
  },

  // AI-powered search using Perplexity
  perplexity_search: async (params: { query: string; focus?: string }): Promise<ToolResult> => {
    try {
      const response = await fetch("https://ai.gateway.lovable.dev/v1/chat/completions", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "X-Lovable-Project-Id": Deno.env.get("PROJECT_ID") || "",
        },
        body: JSON.stringify({
          model: "perplexity/sonar-pro",
          messages: [{ role: "user", content: params.query }],
          max_tokens: 4000,
        }),
      });

      if (!response.ok) throw new Error(`Perplexity search failed: ${response.status}`);
      const data = await response.json();
      
      return {
        success: true,
        data: {
          answer: data.choices?.[0]?.message?.content,
          citations: data.citations || [],
          focus: params.focus || 'general',
        },
      };
    } catch (error) {
      return { success: false, error: error instanceof Error ? error.message : "Search failed" };
    }
  },

  // Firecrawl web scraping
  firecrawl_scrape: async (params: { url: string; format?: string }): Promise<ToolResult> => {
    try {
      const firecrawlKey = Deno.env.get("FIRECRAWL_API_KEY");
      if (!firecrawlKey) {
        return { success: false, error: "Firecrawl API key not configured" };
      }

      const response = await fetch("https://api.firecrawl.dev/v1/scrape", {
        method: "POST",
        headers: {
          "Authorization": `Bearer ${firecrawlKey}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          url: params.url,
          formats: [params.format || "markdown"],
        }),
      });

      if (!response.ok) throw new Error(`Firecrawl failed: ${response.status}`);
      const data = await response.json();
      
      return {
        success: true,
        data: {
          content: data.data?.markdown || data.data?.html,
          metadata: data.data?.metadata,
          url: params.url,
        },
      };
    } catch (error) {
      return { success: false, error: error instanceof Error ? error.message : "Scrape failed" };
    }
  },

  // ========== IMAGE GENERATION ==========

  // Generate image using Lovable AI
  generate_image: async (params: { prompt: string; style?: string }): Promise<ToolResult> => {
    try {
      const enhancedPrompt = params.style 
        ? `${params.prompt}, style: ${params.style}` 
        : params.prompt;

      const response = await fetch("https://ai.gateway.lovable.dev/v1/chat/completions", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "X-Lovable-Project-Id": Deno.env.get("PROJECT_ID") || "",
        },
        body: JSON.stringify({
          model: "google/gemini-3-pro-image-preview",
          messages: [{ 
            role: "user", 
            content: `Generate an image: ${enhancedPrompt}` 
          }],
          modalities: ["image", "text"],
        }),
      });

      if (!response.ok) {
        throw new Error(`Image generation failed: ${response.status}`);
      }

      const data = await response.json();
      const imageUrl = data.choices?.[0]?.message?.images?.[0]?.image_url?.url;
      
      return {
        success: true,
        data: {
          imageUrl: imageUrl || null,
          description: enhancedPrompt,
        },
      };
    } catch (error) {
      return {
        success: false,
        error: error instanceof Error ? error.message : "Image generation failed",
      };
    }
  },

  // Edit an existing image
  edit_image: async (params: { imageUrl: string; instruction: string }): Promise<ToolResult> => {
    try {
      const response = await fetch("https://ai.gateway.lovable.dev/v1/chat/completions", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "X-Lovable-Project-Id": Deno.env.get("PROJECT_ID") || "",
        },
        body: JSON.stringify({
          model: "google/gemini-3-pro-image-preview",
          messages: [{
            role: "user",
            content: [
              { type: "text", text: params.instruction },
              { type: "image_url", image_url: { url: params.imageUrl } }
            ]
          }],
          modalities: ["image", "text"],
        }),
      });

      if (!response.ok) throw new Error(`Image edit failed: ${response.status}`);
      const data = await response.json();
      const editedUrl = data.choices?.[0]?.message?.images?.[0]?.image_url?.url;
      
      return {
        success: true,
        data: { imageUrl: editedUrl, instruction: params.instruction },
      };
    } catch (error) {
      return { success: false, error: error instanceof Error ? error.message : "Edit failed" };
    }
  },

  // ========== PAYMENT PROCESSING (STRIPE) ==========

  // Create a Stripe checkout session
  create_checkout: async (params: { priceId: string; mode?: string; successUrl?: string; cancelUrl?: string }): Promise<ToolResult> => {
    try {
      const supabaseUrl = Deno.env.get("SUPABASE_URL")!;
      const supabaseKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
      const supabase = createClient(supabaseUrl, supabaseKey);

      const { data, error } = await supabase.functions.invoke('create-checkout', {
        body: {
          priceId: params.priceId,
          mode: params.mode || 'payment',
          successUrl: params.successUrl,
          cancelUrl: params.cancelUrl,
        },
      });

      if (error) throw error;
      return { success: true, data };
    } catch (error) {
      return { success: false, error: error instanceof Error ? error.message : "Checkout failed" };
    }
  },

  // List Stripe products
  list_products: async (): Promise<ToolResult> => {
    try {
      const stripeKey = Deno.env.get("STRIPE_SECRET_KEY");
      if (!stripeKey) return { success: false, error: "Stripe not configured" };

      const response = await fetch("https://api.stripe.com/v1/products?active=true&limit=100", {
        headers: { Authorization: `Bearer ${stripeKey}` },
      });

      if (!response.ok) throw new Error(`Stripe API failed: ${response.status}`);
      const data = await response.json();
      
      return {
        success: true,
        data: {
          products: data.data.map((p: any) => ({
            id: p.id,
            name: p.name,
            description: p.description,
            images: p.images,
          })),
        },
      };
    } catch (error) {
      return { success: false, error: error instanceof Error ? error.message : "Failed to list products" };
    }
  },

  // Verify payment status
  verify_payment: async (params: { sessionId: string }): Promise<ToolResult> => {
    try {
      const stripeKey = Deno.env.get("STRIPE_SECRET_KEY");
      if (!stripeKey) return { success: false, error: "Stripe not configured" };

      const response = await fetch(`https://api.stripe.com/v1/checkout/sessions/${params.sessionId}`, {
        headers: { Authorization: `Bearer ${stripeKey}` },
      });

      if (!response.ok) throw new Error(`Stripe API failed: ${response.status}`);
      const session = await response.json();
      
      return {
        success: true,
        data: {
          paymentStatus: session.payment_status,
          status: session.status,
          customerId: session.customer,
          amountTotal: session.amount_total,
          currency: session.currency,
        },
      };
    } catch (error) {
      return { success: false, error: error instanceof Error ? error.message : "Verification failed" };
    }
  },

  // ========== EMAIL SENDING (RESEND) ==========

  // Send an email
  send_email: async (params: { to: string; subject: string; html: string; from?: string }): Promise<ToolResult> => {
    try {
      const resendKey = Deno.env.get("RESEND_API_KEY");
      if (!resendKey) return { success: false, error: "Resend API key not configured" };

      const response = await fetch("https://api.resend.com/emails", {
        method: "POST",
        headers: {
          "Authorization": `Bearer ${resendKey}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          from: params.from || "VisionaryDev <noreply@visionarydev.io>",
          to: [params.to],
          subject: params.subject,
          html: params.html,
        }),
      });

      if (!response.ok) throw new Error(`Email failed: ${response.status}`);
      const data = await response.json();
      
      return { success: true, data: { emailId: data.id, to: params.to } };
    } catch (error) {
      return { success: false, error: error instanceof Error ? error.message : "Email failed" };
    }
  },

  // Send branded email via edge function
  send_branded_email: async (params: { type: string; to: string; data?: Record<string, any> }): Promise<ToolResult> => {
    try {
      const supabaseUrl = Deno.env.get("SUPABASE_URL")!;
      const supabaseKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
      const supabase = createClient(supabaseUrl, supabaseKey);

      const { data, error } = await supabase.functions.invoke('send-branded-email', {
        body: { type: params.type, to: params.to, data: params.data },
      });

      if (error) throw error;
      return { success: true, data };
    } catch (error) {
      return { success: false, error: error instanceof Error ? error.message : "Email failed" };
    }
  },

  // ========== DATABASE ACCESS ==========

  // Query database (read-only)
  query_database: async (params: { table: string; select?: string; filters?: Record<string, any>; limit?: number }): Promise<ToolResult> => {
    try {
      const supabaseUrl = Deno.env.get("SUPABASE_URL")!;
      const supabaseKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
      const supabase = createClient(supabaseUrl, supabaseKey);

      let query = supabase.from(params.table).select(params.select || '*');
      
      if (params.filters) {
        Object.entries(params.filters).forEach(([key, value]) => {
          query = query.eq(key, value);
        });
      }
      
      if (params.limit) query = query.limit(params.limit);

      const { data, error } = await query;
      if (error) throw error;

      return { success: true, data: { rows: data, count: data?.length || 0 } };
    } catch (error) {
      return { success: false, error: error instanceof Error ? error.message : "Query failed" };
    }
  },

  // Insert record
  insert_record: async (params: { table: string; data: Record<string, any> }): Promise<ToolResult> => {
    try {
      const supabaseUrl = Deno.env.get("SUPABASE_URL")!;
      const supabaseKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
      const supabase = createClient(supabaseUrl, supabaseKey);

      const { data, error } = await supabase.from(params.table).insert(params.data).select();
      if (error) throw error;

      return { success: true, data: { inserted: data } };
    } catch (error) {
      return { success: false, error: error instanceof Error ? error.message : "Insert failed" };
    }
  },

  // Update record
  update_record: async (params: { table: string; id: string; data: Record<string, any> }): Promise<ToolResult> => {
    try {
      const supabaseUrl = Deno.env.get("SUPABASE_URL")!;
      const supabaseKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
      const supabase = createClient(supabaseUrl, supabaseKey);

      const { data, error } = await supabase.from(params.table).update(params.data).eq('id', params.id).select();
      if (error) throw error;

      return { success: true, data: { updated: data } };
    } catch (error) {
      return { success: false, error: error instanceof Error ? error.message : "Update failed" };
    }
  },

  // Delete record
  delete_record: async (params: { table: string; id: string }): Promise<ToolResult> => {
    try {
      const supabaseUrl = Deno.env.get("SUPABASE_URL")!;
      const supabaseKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
      const supabase = createClient(supabaseUrl, supabaseKey);

      const { error } = await supabase.from(params.table).delete().eq('id', params.id);
      if (error) throw error;

      return { success: true, data: { deleted: params.id } };
    } catch (error) {
      return { success: false, error: error instanceof Error ? error.message : "Delete failed" };
    }
  },

  // ========== EXTERNAL API GATEWAY ==========

  // Call external API through gateway
  call_external_api: async (params: { service: string; endpoint: string; method?: string; body?: any }): Promise<ToolResult> => {
    try {
      const supabaseUrl = Deno.env.get("SUPABASE_URL")!;
      const supabaseKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
      const supabase = createClient(supabaseUrl, supabaseKey);

      const { data, error } = await supabase.functions.invoke('api-gateway', {
        body: {
          service: params.service,
          endpoint: params.endpoint,
          method: params.method || 'GET',
          body: params.body,
        },
      });

      if (error) throw error;
      return { success: true, data };
    } catch (error) {
      return { success: false, error: error instanceof Error ? error.message : "API call failed" };
    }
  },

  // ========== AURA VOICE INTEGRATION ==========

  // Text to speech
  speak_response: async (params: { text: string; voiceId?: string }): Promise<ToolResult> => {
    try {
      const supabaseUrl = Deno.env.get("SUPABASE_URL")!;
      const supabaseKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
      const supabase = createClient(supabaseUrl, supabaseKey);

      const { data, error } = await supabase.functions.invoke('aura-voice', {
        body: { text: params.text, voiceId: params.voiceId, action: 'synthesize' },
      });

      if (error) throw error;
      return { success: true, data };
    } catch (error) {
      return { success: false, error: error instanceof Error ? error.message : "Voice synthesis failed" };
    }
  },

  // Generate sound effect
  generate_sound_effect: async (params: { prompt: string; duration?: number }): Promise<ToolResult> => {
    try {
      const supabaseUrl = Deno.env.get("SUPABASE_URL")!;
      const supabaseKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
      const supabase = createClient(supabaseUrl, supabaseKey);

      const { data, error } = await supabase.functions.invoke('aura-sfx', {
        body: { prompt: params.prompt, duration: params.duration || 5 },
      });

      if (error) throw error;
      return { success: true, data };
    } catch (error) {
      return { success: false, error: error instanceof Error ? error.message : "SFX generation failed" };
    }
  },

  // Generate mood music
  generate_music: async (params: { mood: string; duration?: number }): Promise<ToolResult> => {
    try {
      const supabaseUrl = Deno.env.get("SUPABASE_URL")!;
      const supabaseKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
      const supabase = createClient(supabaseUrl, supabaseKey);

      const { data, error } = await supabase.functions.invoke('aura-music', {
        body: { mood: params.mood, duration: params.duration || 30 },
      });

      if (error) throw error;
      return { success: true, data };
    } catch (error) {
      return { success: false, error: error instanceof Error ? error.message : "Music generation failed" };
    }
  },

  // ========== ANALYSIS TOOLS ==========

  // Analyze competitor website
  analyze_competitor: async (params: { url: string }): Promise<ToolResult> => {
    try {
      const response = await fetch("https://ai.gateway.lovable.dev/v1/chat/completions", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "X-Lovable-Project-Id": Deno.env.get("PROJECT_ID") || "",
        },
        body: JSON.stringify({
          model: "google/gemini-2.5-flash",
          messages: [{
            role: "user",
            content: `Analyze this website URL as a competitive analysis: ${params.url}
            
Provide:
1. Design patterns they use
2. UX strengths and weaknesses
3. Technology stack (if detectable)
4. Conversion tactics
5. Things we can do better
6. Key differentiators to consider`,
          }],
          max_tokens: 3000,
        }),
      });

      if (!response.ok) {
        throw new Error(`Analysis failed: ${response.status}`);
      }

      const data = await response.json();
      return {
        success: true,
        data: {
          analysis: data.choices?.[0]?.message?.content || "Analysis unavailable",
          url: params.url,
        },
      };
    } catch (error) {
      return {
        success: false,
        error: error instanceof Error ? error.message : "Competitor analysis failed",
      };
    }
  },

  // Check accessibility
  check_accessibility: (params: { html: string }): ToolResult => {
    try {
      const issues: string[] = [];
      const html = params.html;

      const imgMatches = html.match(/<img[^>]*>/gi) || [];
      imgMatches.forEach((img) => {
        if (!img.includes('alt=') || img.includes('alt=""') || img.includes("alt=''")) {
          issues.push("Image missing alt text");
        }
      });

      if (!html.includes('lang=')) issues.push("Missing lang attribute on <html>");
      if (!html.includes('viewport')) issues.push("Missing viewport meta tag");

      const h1Count = (html.match(/<h1/gi) || []).length;
      if (h1Count === 0) issues.push("Missing <h1> heading");
      else if (h1Count > 1) issues.push("Multiple <h1> headings found");

      const inputs = html.match(/<input[^>]*>/gi) || [];
      const labels = html.match(/<label/gi) || [];
      if (inputs.length > labels.length) issues.push("Some form inputs may be missing labels");

      return {
        success: true,
        data: {
          passed: issues.length === 0,
          issueCount: issues.length,
          issues,
          score: Math.max(0, 100 - (issues.length * 10)),
          recommendations: issues.map(issue => ({ issue, fix: getA11yFix(issue) })),
        },
      };
    } catch (error) {
      return { success: false, error: error instanceof Error ? error.message : "Accessibility check failed" };
    }
  },

  // Validate HTML
  validate_html: (params: { html: string }): ToolResult => {
    try {
      const errors: string[] = [];
      const warnings: string[] = [];
      const html = params.html;

      if (!html.includes('<!DOCTYPE html>') && !html.includes('<!doctype html>')) {
        errors.push("Missing DOCTYPE declaration");
      }

      if (!html.includes('<html')) errors.push("Missing <html> tag");
      if (!html.includes('<head')) errors.push("Missing <head> tag");
      if (!html.includes('<body')) errors.push("Missing <body> tag");
      if (!html.includes('<title')) warnings.push("Missing <title> tag");
      if (!html.includes('charset=')) warnings.push("Missing charset meta tag");

      const deprecatedTags = ['font', 'center', 'marquee', 'blink'];
      deprecatedTags.forEach(tag => {
        if (html.toLowerCase().includes(`<${tag}`)) {
          warnings.push(`Deprecated <${tag}> tag found`);
        }
      });

      return {
        success: true,
        data: {
          valid: errors.length === 0,
          errorCount: errors.length,
          warningCount: warnings.length,
          errors,
          warnings,
          score: Math.max(0, 100 - (errors.length * 15) - (warnings.length * 5)),
        },
      };
    } catch (error) {
      return { success: false, error: error instanceof Error ? error.message : "HTML validation failed" };
    }
  },

  // Image optimization recommendations
  optimize_images: (params: { imageUrls: string[] }): ToolResult => {
    try {
      const recommendations = params.imageUrls.map(url => ({
        url,
        suggestions: [
          "Consider using WebP format for better compression",
          "Add width and height attributes to prevent layout shift",
          "Implement lazy loading with loading='lazy'",
          "Use srcset for responsive images",
        ],
      }));

      return {
        success: true,
        data: {
          analyzed: params.imageUrls.length,
          recommendations,
          generalTips: [
            "Use next-gen formats (WebP, AVIF) when possible",
            "Compress images to reduce file size",
            "Serve appropriately sized images for each device",
          ],
        },
      };
    } catch (error) {
      return { success: false, error: error instanceof Error ? error.message : "Image optimization failed" };
    }
  },

  // Search solution knowledge base
  search_solutions: async (params: { query: string }): Promise<ToolResult> => {
    try {
      const supabaseUrl = Deno.env.get("SUPABASE_URL")!;
      const supabaseKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
      const supabase = createClient(supabaseUrl, supabaseKey);

      const { data: solutions, error } = await supabase.rpc('search_solutions', {
        search_query: params.query,
        result_limit: 5,
      });

      if (error) throw error;

      return {
        success: true,
        data: {
          found: (solutions || []).length,
          solutions: (solutions || []).map((s: Record<string, unknown>) => ({
            id: s.id,
            problem: s.problem_description,
            solution: s.solution_explanation,
            code: s.solution_code,
            successRate: s.success_count && s.failure_count 
              ? Math.round((Number(s.success_count) / (Number(s.success_count) + Number(s.failure_count))) * 100) 
              : 100,
          })),
        },
      };
    } catch (error) {
      return { success: false, error: error instanceof Error ? error.message : "Solution search failed" };
    }
  },

  // Get list of available tools
  list_tools: (): ToolResult => {
    return {
      success: true,
      data: {
        tools: Object.keys(TOOLS).map(name => ({
          name,
          category: getToolCategory(name),
        })),
        categories: ['search', 'image', 'payment', 'email', 'database', 'api', 'voice', 'analysis'],
      },
    };
  },
};

// Helper functions
function getA11yFix(issue: string): string {
  const fixes: Record<string, string> = {
    "Image missing alt text": "Add descriptive alt text: <img alt='Description'>",
    "Missing lang attribute on <html>": "Add lang='en' to <html>",
    "Missing viewport meta tag": "Add <meta name='viewport' content='width=device-width, initial-scale=1.0'>",
    "Missing <h1> heading": "Add a single <h1> tag for the main heading",
    "Multiple <h1> headings found": "Keep only one <h1>, use <h2>-<h6> for subheadings",
    "Some form inputs may be missing labels": "Add <label for='inputId'> for each input",
  };
  return fixes[issue] || "Review and fix this accessibility issue";
}

function getToolCategory(name: string): string {
  if (name.includes('search') || name.includes('firecrawl') || name.includes('perplexity')) return 'search';
  if (name.includes('image') || name.includes('generate_image') || name.includes('edit_image')) return 'image';
  if (name.includes('checkout') || name.includes('payment') || name.includes('product')) return 'payment';
  if (name.includes('email')) return 'email';
  if (name.includes('database') || name.includes('record') || name.includes('query')) return 'database';
  if (name.includes('api') || name.includes('external')) return 'api';
  if (name.includes('voice') || name.includes('speak') || name.includes('sound') || name.includes('music')) return 'voice';
  return 'analysis';
}

Deno.serve(async (req: Request) => {
  if (req.method === 'OPTIONS') {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const { tool, params }: ToolRequest = await req.json();

    if (!tool || !TOOLS[tool]) {
      return new Response(
        JSON.stringify({ 
          error: `Unknown tool: ${tool}`,
          availableTools: Object.keys(TOOLS),
        }),
        { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    const toolFn = TOOLS[tool];
    const result = await toolFn(params);

    return new Response(
      JSON.stringify(result),
      { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );
  } catch (error) {
    console.error('Tool execution error:', error);
    return new Response(
      JSON.stringify({ 
        success: false, 
        error: error instanceof Error ? error.message : 'Tool execution failed' 
      }),
      { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );
  }
});
