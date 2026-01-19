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

// Helper to get Supabase client
const getSupabase = () => {
  const supabaseUrl = Deno.env.get("SUPABASE_URL")!;
  const supabaseKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
  return createClient(supabaseUrl, supabaseKey);
};

// Tool definitions for Grok Ultra
const TOOLS: Record<string, (params: any) => Promise<ToolResult> | ToolResult> = {
  
  // ========== SEARCH & WEB ==========
  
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

      if (!response.ok) throw new Error(`Search failed: ${response.status}`);
      const data = await response.json();
      return {
        success: true,
        data: {
          answer: data.choices?.[0]?.message?.content || "No results found",
          sources: data.citations || [],
        },
      };
    } catch (error) {
      return { success: false, error: error instanceof Error ? error.message : "Search failed" };
    }
  },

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

  firecrawl_scrape: async (params: { url: string; format?: string }): Promise<ToolResult> => {
    try {
      const firecrawlKey = Deno.env.get("FIRECRAWL_API_KEY");
      if (!firecrawlKey) return { success: false, error: "Firecrawl API key not configured" };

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
          messages: [{ role: "user", content: `Generate an image: ${enhancedPrompt}` }],
          modalities: ["image", "text"],
        }),
      });

      if (!response.ok) throw new Error(`Image generation failed: ${response.status}`);
      const data = await response.json();
      const imageUrl = data.choices?.[0]?.message?.images?.[0]?.image_url?.url;
      
      return {
        success: true,
        data: { imageUrl: imageUrl || null, description: enhancedPrompt },
      };
    } catch (error) {
      return { success: false, error: error instanceof Error ? error.message : "Image generation failed" };
    }
  },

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
      
      return { success: true, data: { imageUrl: editedUrl, instruction: params.instruction } };
    } catch (error) {
      return { success: false, error: error instanceof Error ? error.message : "Edit failed" };
    }
  },

  // ========== PAYMENT PROCESSING (STRIPE) ==========

  create_checkout: async (params: { priceId: string; mode?: string; successUrl?: string; cancelUrl?: string }): Promise<ToolResult> => {
    try {
      const supabase = getSupabase();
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

  send_branded_email: async (params: { type: string; to: string; data?: Record<string, any> }): Promise<ToolResult> => {
    try {
      const supabase = getSupabase();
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

  query_database: async (params: { table: string; select?: string; filters?: Record<string, any>; limit?: number }): Promise<ToolResult> => {
    try {
      const supabase = getSupabase();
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

  insert_record: async (params: { table: string; data: Record<string, any> }): Promise<ToolResult> => {
    try {
      const supabase = getSupabase();
      const { data, error } = await supabase.from(params.table).insert(params.data).select();
      if (error) throw error;
      return { success: true, data: { inserted: data } };
    } catch (error) {
      return { success: false, error: error instanceof Error ? error.message : "Insert failed" };
    }
  },

  update_record: async (params: { table: string; id: string; data: Record<string, any> }): Promise<ToolResult> => {
    try {
      const supabase = getSupabase();
      const { data, error } = await supabase.from(params.table).update(params.data).eq('id', params.id).select();
      if (error) throw error;
      return { success: true, data: { updated: data } };
    } catch (error) {
      return { success: false, error: error instanceof Error ? error.message : "Update failed" };
    }
  },

  delete_record: async (params: { table: string; id: string }): Promise<ToolResult> => {
    try {
      const supabase = getSupabase();
      const { error } = await supabase.from(params.table).delete().eq('id', params.id);
      if (error) throw error;
      return { success: true, data: { deleted: params.id } };
    } catch (error) {
      return { success: false, error: error instanceof Error ? error.message : "Delete failed" };
    }
  },

  // ========== EXTERNAL API GATEWAY ==========

  call_external_api: async (params: { service: string; endpoint: string; method?: string; body?: any }): Promise<ToolResult> => {
    try {
      const supabase = getSupabase();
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

  speak_response: async (params: { text: string; voiceId?: string }): Promise<ToolResult> => {
    try {
      const supabase = getSupabase();
      const { data, error } = await supabase.functions.invoke('aura-voice', {
        body: { text: params.text, voiceId: params.voiceId, action: 'synthesize' },
      });

      if (error) throw error;
      return { success: true, data };
    } catch (error) {
      return { success: false, error: error instanceof Error ? error.message : "Voice synthesis failed" };
    }
  },

  generate_sound_effect: async (params: { prompt: string; duration?: number }): Promise<ToolResult> => {
    try {
      const supabase = getSupabase();
      const { data, error } = await supabase.functions.invoke('aura-sfx', {
        body: { prompt: params.prompt, duration: params.duration || 5 },
      });

      if (error) throw error;
      return { success: true, data };
    } catch (error) {
      return { success: false, error: error instanceof Error ? error.message : "SFX generation failed" };
    }
  },

  generate_music: async (params: { mood: string; duration?: number }): Promise<ToolResult> => {
    try {
      const supabase = getSupabase();
      const { data, error } = await supabase.functions.invoke('aura-music', {
        body: { mood: params.mood, duration: params.duration || 30 },
      });

      if (error) throw error;
      return { success: true, data };
    } catch (error) {
      return { success: false, error: error instanceof Error ? error.message : "Music generation failed" };
    }
  },

  // ========== SEO TOOLKIT ==========

  analyze_seo: async (params: { html: string }): Promise<ToolResult> => {
    try {
      const supabase = getSupabase();
      const { data, error } = await supabase.functions.invoke('seo-analyzer', {
        body: { action: 'analyze', html: params.html },
      });

      if (error) throw error;
      return { success: true, data };
    } catch (error) {
      return { success: false, error: error instanceof Error ? error.message : "SEO analysis failed" };
    }
  },

  generate_sitemap: async (params: { pages: { slug: string; title: string }[]; baseUrl: string }): Promise<ToolResult> => {
    try {
      const supabase = getSupabase();
      const { data, error } = await supabase.functions.invoke('seo-analyzer', {
        body: { action: 'sitemap', pages: params.pages, baseUrl: params.baseUrl },
      });

      if (error) throw error;
      return { success: true, data };
    } catch (error) {
      return { success: false, error: error instanceof Error ? error.message : "Sitemap generation failed" };
    }
  },

  generate_robots_txt: async (params: { baseUrl: string; disallowPaths?: string[] }): Promise<ToolResult> => {
    try {
      const supabase = getSupabase();
      const { data, error } = await supabase.functions.invoke('seo-analyzer', {
        body: { action: 'robots', baseUrl: params.baseUrl, disallowPaths: params.disallowPaths },
      });

      if (error) throw error;
      return { success: true, data };
    } catch (error) {
      return { success: false, error: error instanceof Error ? error.message : "Robots.txt generation failed" };
    }
  },

  generate_schema_markup: async (params: { type: string; data: Record<string, any> }): Promise<ToolResult> => {
    try {
      const schemaTypes: Record<string, (data: any) => object> = {
        product: (d) => ({
          "@context": "https://schema.org",
          "@type": "Product",
          name: d.name,
          description: d.description,
          image: d.image,
          offers: {
            "@type": "Offer",
            price: d.price,
            priceCurrency: d.currency || "USD",
            availability: d.inStock ? "https://schema.org/InStock" : "https://schema.org/OutOfStock",
          },
        }),
        article: (d) => ({
          "@context": "https://schema.org",
          "@type": "Article",
          headline: d.headline,
          author: { "@type": "Person", name: d.author },
          datePublished: d.publishedDate,
          image: d.image,
        }),
        faq: (d) => ({
          "@context": "https://schema.org",
          "@type": "FAQPage",
          mainEntity: (d.questions || []).map((q: any) => ({
            "@type": "Question",
            name: q.question,
            acceptedAnswer: { "@type": "Answer", text: q.answer },
          })),
        }),
        organization: (d) => ({
          "@context": "https://schema.org",
          "@type": "Organization",
          name: d.name,
          url: d.url,
          logo: d.logo,
          contactPoint: d.phone ? { "@type": "ContactPoint", telephone: d.phone } : undefined,
        }),
        localBusiness: (d) => ({
          "@context": "https://schema.org",
          "@type": "LocalBusiness",
          name: d.name,
          address: {
            "@type": "PostalAddress",
            streetAddress: d.street,
            addressLocality: d.city,
            addressRegion: d.state,
            postalCode: d.zip,
          },
          telephone: d.phone,
          openingHours: d.hours,
        }),
      };

      const generator = schemaTypes[params.type];
      if (!generator) {
        return { success: false, error: `Unknown schema type: ${params.type}. Available: ${Object.keys(schemaTypes).join(', ')}` };
      }

      const schema = generator(params.data);
      const scriptTag = `<script type="application/ld+json">\n${JSON.stringify(schema, null, 2)}\n</script>`;

      return { success: true, data: { schema, scriptTag, type: params.type } };
    } catch (error) {
      return { success: false, error: error instanceof Error ? error.message : "Schema generation failed" };
    }
  },

  // ========== ACCESSIBILITY (WCAG) ==========

  full_accessibility_audit: async (params: { html: string; css?: string; autoFix?: boolean }): Promise<ToolResult> => {
    try {
      const supabase = getSupabase();
      const { data, error } = await supabase.functions.invoke('wcag-analyzer', {
        body: { html: params.html, css: params.css, action: params.autoFix ? 'fix' : 'check' },
      });

      if (error) throw error;
      return { success: true, data };
    } catch (error) {
      return { success: false, error: error instanceof Error ? error.message : "Accessibility audit failed" };
    }
  },

  check_color_contrast: async (params: { foreground: string; background: string }): Promise<ToolResult> => {
    try {
      const hexToRgb = (hex: string) => {
        const result = /^#?([a-f\d]{2})([a-f\d]{2})([a-f\d]{2})$/i.exec(hex);
        return result ? {
          r: parseInt(result[1], 16),
          g: parseInt(result[2], 16),
          b: parseInt(result[3], 16),
        } : null;
      };

      const getLuminance = (r: number, g: number, b: number) => {
        const [rs, gs, bs] = [r, g, b].map(c => {
          c /= 255;
          return c <= 0.03928 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4);
        });
        return 0.2126 * rs + 0.7152 * gs + 0.0722 * bs;
      };

      const fg = hexToRgb(params.foreground);
      const bg = hexToRgb(params.background);

      if (!fg || !bg) {
        return { success: false, error: "Invalid hex color format" };
      }

      const fgLum = getLuminance(fg.r, fg.g, fg.b);
      const bgLum = getLuminance(bg.r, bg.g, bg.b);
      const ratio = (Math.max(fgLum, bgLum) + 0.05) / (Math.min(fgLum, bgLum) + 0.05);

      return {
        success: true,
        data: {
          ratio: Math.round(ratio * 100) / 100,
          wcagAA: ratio >= 4.5,
          wcagAALarge: ratio >= 3,
          wcagAAA: ratio >= 7,
          wcagAAALarge: ratio >= 4.5,
          recommendation: ratio < 4.5 ? "Increase contrast for WCAG AA compliance" : "Passes WCAG AA",
        },
      };
    } catch (error) {
      return { success: false, error: error instanceof Error ? error.message : "Contrast check failed" };
    }
  },

  generate_aria_labels: async (params: { html: string }): Promise<ToolResult> => {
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
            content: `Analyze this HTML and add appropriate ARIA labels for accessibility. Return the enhanced HTML with proper aria-label, aria-labelledby, aria-describedby, and role attributes where needed.

HTML:
${params.html.slice(0, 10000)}

Return JSON: { "enhancedHtml": "<html with ARIA>", "changes": [{"element": "selector", "added": "aria-label='...'"}, ...] }`
          }],
          temperature: 0.2,
          max_tokens: 8000,
        }),
      });

      if (!response.ok) throw new Error(`ARIA generation failed: ${response.status}`);
      const data = await response.json();
      const content = data.choices?.[0]?.message?.content || '';
      const jsonMatch = content.match(/\{[\s\S]*\}/);
      
      if (!jsonMatch) throw new Error('Failed to parse ARIA response');
      
      return { success: true, data: JSON.parse(jsonMatch[0]) };
    } catch (error) {
      return { success: false, error: error instanceof Error ? error.message : "ARIA generation failed" };
    }
  },

  // ========== PERFORMANCE ANALYSIS ==========

  analyze_performance: async (params: { html: string; css?: string; js?: string }): Promise<ToolResult> => {
    try {
      const supabase = getSupabase();
      const { data, error } = await supabase.functions.invoke('perf-analyzer', {
        body: { action: 'analyze', html: params.html, css: params.css, js: params.js },
      });

      if (error) throw error;
      return { success: true, data };
    } catch (error) {
      return { success: false, error: error instanceof Error ? error.message : "Performance analysis failed" };
    }
  },

  analyze_bundle: async (params: { dependencies: string[] }): Promise<ToolResult> => {
    try {
      const knownSizes: Record<string, number> = {
        'react': 6.4,
        'react-dom': 42,
        'lodash': 71,
        'moment': 67,
        'axios': 13,
        'framer-motion': 45,
        '@supabase/supabase-js': 28,
        'recharts': 156,
        '@radix-ui/react-dialog': 12,
        'tailwind-merge': 3.5,
        'date-fns': 25,
        'zod': 12,
      };

      const analysis = params.dependencies.map(dep => {
        const baseName = dep.split('@')[0];
        const size = knownSizes[baseName] || 10;
        return {
          package: dep,
          estimatedSize: `${size}KB`,
          gzipped: `${Math.round(size * 0.3)}KB`,
          treeshakeable: !['moment', 'lodash'].includes(baseName),
          alternative: baseName === 'moment' ? 'date-fns' : baseName === 'lodash' ? 'lodash-es' : null,
        };
      });

      const totalSize = analysis.reduce((sum, a) => sum + parseFloat(a.estimatedSize), 0);

      return {
        success: true,
        data: {
          packages: analysis,
          totalEstimatedSize: `${Math.round(totalSize)}KB`,
          recommendations: totalSize > 500 ? ['Consider code splitting', 'Use dynamic imports for large packages'] : [],
        },
      };
    } catch (error) {
      return { success: false, error: error instanceof Error ? error.message : "Bundle analysis failed" };
    }
  },

  // ========== A/B TESTING ==========

  create_ab_variant: async (params: { html: string; variantType: string }): Promise<ToolResult> => {
    try {
      const supabase = getSupabase();
      const { data, error } = await supabase.functions.invoke('ab-variants', {
        body: { html: params.html, variantType: params.variantType },
      });

      if (error) throw error;
      return { success: true, data };
    } catch (error) {
      return { success: false, error: error instanceof Error ? error.message : "A/B variant creation failed" };
    }
  },

  // ========== LEGAL & COMPLIANCE ==========

  generate_legal_docs: async (params: { type: string; companyName?: string; websiteUrl?: string; email?: string }): Promise<ToolResult> => {
    try {
      const supabase = getSupabase();
      const { data, error } = await supabase.functions.invoke('legal-generator', {
        body: params,
      });

      if (error) throw error;
      return { success: true, data };
    } catch (error) {
      return { success: false, error: error instanceof Error ? error.message : "Legal doc generation failed" };
    }
  },

  generate_privacy_policy: async (params: { features: string[]; companyName?: string }): Promise<ToolResult> => {
    return TOOLS.generate_legal_docs({ type: 'privacy', companyName: params.companyName });
  },

  generate_cookie_banner: async (params: { companyName?: string }): Promise<ToolResult> => {
    return TOOLS.generate_legal_docs({ type: 'cookies', companyName: params.companyName });
  },

  // ========== SCAFFOLDING & TEMPLATES ==========

  scaffold_feature: async (params: { featureType: string; name: string; options?: Record<string, any> }): Promise<ToolResult> => {
    try {
      const supabase = getSupabase();
      const { data, error } = await supabase.functions.invoke('grok-scaffold', {
        body: { featureType: params.featureType, name: params.name, options: params.options },
      });

      if (error) throw error;
      return { success: true, data };
    } catch (error) {
      return { success: false, error: error instanceof Error ? error.message : "Scaffolding failed" };
    }
  },

  apply_template: async (params: { template: string; config?: Record<string, any> }): Promise<ToolResult> => {
    try {
      const templates: Record<string, string[]> = {
        'saas-starter': ['AuthPages', 'Dashboard', 'PricingTable', 'StripeCheckout', 'UserSettings'],
        'ecommerce': ['ProductGrid', 'ProductDetails', 'Cart', 'Checkout', 'OrderHistory'],
        'blog': ['BlogList', 'BlogPost', 'Categories', 'AuthorBio', 'Newsletter'],
        'landing': ['Hero', 'Features', 'Testimonials', 'Pricing', 'FAQ', 'CTA'],
        'dashboard': ['Sidebar', 'TopNav', 'StatsCards', 'Charts', 'DataTable'],
      };

      const components = templates[params.template];
      if (!components) {
        return { success: false, error: `Unknown template: ${params.template}. Available: ${Object.keys(templates).join(', ')}` };
      }

      return {
        success: true,
        data: {
          template: params.template,
          components: components.map(c => ({
            name: c,
            path: `src/components/${params.template}/${c}.tsx`,
            status: 'ready_to_scaffold',
          })),
          config: params.config,
        },
      };
    } catch (error) {
      return { success: false, error: error instanceof Error ? error.message : "Template application failed" };
    }
  },

  // ========== DEPLOYMENT PIPELINE ==========

  deploy_preview: async (): Promise<ToolResult> => {
    try {
      const supabase = getSupabase();
      const { data, error } = await supabase.functions.invoke('site-deploy', {
        body: { target: 'preview' },
      });

      if (error) throw error;
      return { success: true, data };
    } catch (error) {
      return { success: false, error: error instanceof Error ? error.message : "Preview deployment failed" };
    }
  },

  deploy_production: async (): Promise<ToolResult> => {
    try {
      const supabase = getSupabase();
      const { data, error } = await supabase.functions.invoke('site-deploy', {
        body: { target: 'production' },
      });

      if (error) throw error;
      return { success: true, data };
    } catch (error) {
      return { success: false, error: error instanceof Error ? error.message : "Production deployment failed" };
    }
  },

  // ========== MULTI-AGENT ORCHESTRATION ==========

  delegate_to_agent: async (params: { agent: string; task: string; context?: Record<string, any> }): Promise<ToolResult> => {
    try {
      const agentMap: Record<string, string> = {
        jade: 'jade-evaluator',
        phoenix: 'phoenix-content',
        sterling: 'sterling-revenue',
        aura: 'aura-creative-agent',
        atlas: 'atlas-architect',
        lumen: 'lumen-accessibility',
        catalyst: 'catalyst-growth',
        commander: 'commander-agent',
      };

      const functionName = agentMap[params.agent.toLowerCase()];
      if (!functionName) {
        return { success: false, error: `Unknown agent: ${params.agent}. Available: ${Object.keys(agentMap).join(', ')}` };
      }

      const supabase = getSupabase();
      const { data, error } = await supabase.functions.invoke(functionName, {
        body: { task: params.task, context: params.context },
      });

      if (error) throw error;
      return { success: true, data: { agent: params.agent, result: data } };
    } catch (error) {
      return { success: false, error: error instanceof Error ? error.message : "Agent delegation failed" };
    }
  },

  run_quality_pipeline: async (params: { html: string; css?: string; js?: string; checks?: string[] }): Promise<ToolResult> => {
    try {
      const checks = params.checks || ['seo', 'accessibility', 'performance'];
      const results: Record<string, any> = {};
      const supabase = getSupabase();

      // Run checks in parallel
      const promises = checks.map(async (check) => {
        switch (check) {
          case 'seo':
            const seo = await supabase.functions.invoke('seo-analyzer', { body: { action: 'analyze', html: params.html } });
            return { check: 'seo', result: seo.data };
          case 'accessibility':
            const a11y = await supabase.functions.invoke('wcag-analyzer', { body: { html: params.html, action: 'check' } });
            return { check: 'accessibility', result: a11y.data };
          case 'performance':
            const perf = await supabase.functions.invoke('perf-analyzer', { body: { action: 'analyze', html: params.html, css: params.css, js: params.js } });
            return { check: 'performance', result: perf.data };
          default:
            return { check, result: null };
        }
      });

      const resolved = await Promise.all(promises);
      resolved.forEach(r => { results[r.check] = r.result; });

      // Calculate overall score
      const scores = resolved.filter(r => r.result?.score).map(r => r.result.score);
      const overallScore = scores.length > 0 ? Math.round(scores.reduce((a, b) => a + b, 0) / scores.length) : 0;

      return {
        success: true,
        data: {
          overallScore,
          results,
          passed: overallScore >= 80,
          recommendations: overallScore < 80 
            ? ['Review individual check results for improvement areas'] 
            : ['Quality checks passed!'],
        },
      };
    } catch (error) {
      return { success: false, error: error instanceof Error ? error.message : "Quality pipeline failed" };
    }
  },

  // ========== DESIGN SYSTEM ==========

  validate_design_tokens: async (params: { css: string }): Promise<ToolResult> => {
    try {
      const hardcodedColors = (params.css.match(/#[0-9a-fA-F]{3,6}/g) || []).length;
      const hardcodedPx = (params.css.match(/\d+px/g) || []).length;
      const cssVariables = (params.css.match(/var\(--[^)]+\)/g) || []).length;
      const tailwindClasses = (params.css.match(/\.(text|bg|border|p|m|w|h)-/g) || []).length;

      const score = Math.max(0, 100 - (hardcodedColors * 2) - (hardcodedPx * 0.5));
      const issues = [];

      if (hardcodedColors > 5) {
        issues.push({ type: 'warning', message: `${hardcodedColors} hardcoded colors found`, fix: 'Use CSS variables or Tailwind classes' });
      }
      if (cssVariables < 3) {
        issues.push({ type: 'info', message: 'Few CSS variables in use', fix: 'Define reusable design tokens' });
      }

      return {
        success: true,
        data: {
          score: Math.round(score),
          metrics: { hardcodedColors, hardcodedPx, cssVariables, tailwindClasses },
          issues,
          consistent: score >= 80,
        },
      };
    } catch (error) {
      return { success: false, error: error instanceof Error ? error.message : "Design validation failed" };
    }
  },

  // ========== GIT & VERSIONING ==========

  suggest_version_bump: async (params: { changes: string[] }): Promise<ToolResult> => {
    try {
      const hasBreaking = params.changes.some(c => c.toLowerCase().includes('breaking') || c.includes('BREAKING'));
      const hasFeature = params.changes.some(c => c.toLowerCase().includes('feat') || c.toLowerCase().includes('add'));
      
      let bump = 'patch';
      if (hasBreaking) bump = 'major';
      else if (hasFeature) bump = 'minor';

      return {
        success: true,
        data: {
          recommendedBump: bump,
          reason: hasBreaking ? 'Breaking changes detected' : hasFeature ? 'New features added' : 'Bug fixes and improvements',
          changes: params.changes,
        },
      };
    } catch (error) {
      return { success: false, error: error instanceof Error ? error.message : "Version bump suggestion failed" };
    }
  },

  create_changelog: async (params: { changes: { type: string; message: string }[]; version: string }): Promise<ToolResult> => {
    try {
      const grouped: Record<string, string[]> = {};
      params.changes.forEach(c => {
        if (!grouped[c.type]) grouped[c.type] = [];
        grouped[c.type].push(c.message);
      });

      const typeLabels: Record<string, string> = {
        feat: '✨ Features',
        fix: '🐛 Bug Fixes',
        docs: '📚 Documentation',
        style: '💄 Styling',
        refactor: '♻️ Refactoring',
        perf: '⚡ Performance',
        test: '✅ Tests',
        chore: '🔧 Chores',
      };

      let markdown = `# ${params.version}\n\n_Released: ${new Date().toISOString().split('T')[0]}_\n\n`;
      
      Object.entries(grouped).forEach(([type, messages]) => {
        markdown += `## ${typeLabels[type] || type}\n\n`;
        messages.forEach(m => { markdown += `- ${m}\n`; });
        markdown += '\n';
      });

      return { success: true, data: { changelog: markdown, version: params.version } };
    } catch (error) {
      return { success: false, error: error instanceof Error ? error.message : "Changelog creation failed" };
    }
  },

  // ========== EXISTING ANALYSIS TOOLS ==========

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

      if (!response.ok) throw new Error(`Analysis failed: ${response.status}`);
      const data = await response.json();
      return {
        success: true,
        data: { analysis: data.choices?.[0]?.message?.content || "Analysis unavailable", url: params.url },
      };
    } catch (error) {
      return { success: false, error: error instanceof Error ? error.message : "Competitor analysis failed" };
    }
  },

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

  search_solutions: async (params: { query: string }): Promise<ToolResult> => {
    try {
      const supabase = getSupabase();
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

  list_tools: (): ToolResult => {
    return {
      success: true,
      data: {
        tools: Object.keys(TOOLS).map(name => ({
          name,
          category: getToolCategory(name),
        })),
        categories: ['search', 'image', 'payment', 'email', 'database', 'api', 'voice', 'analysis', 'seo', 'accessibility', 'performance', 'legal', 'deployment', 'orchestration', 'intelligence', 'learning'],
      },
    };
  },

  // ========== INTELLIGENCE & INSTRUCTION READING ==========

  read_project_instructions: async (params: { projectId: string }): Promise<ToolResult> => {
    try {
      const supabase = getSupabase();
      
      // Get project details
      const { data: project } = await supabase
        .from('projects')
        .select('id, title, project_context, description, initial_context, html_content')
        .eq('id', params.projectId)
        .maybeSingle();
      
      if (!project) {
        return { success: false, error: "Project not found. Ask the user for the project ID or context." };
      }
      
      // Get project memory (vision, decisions, styles)
      const { data: memory } = await supabase
        .from('grok_project_memory')
        .select('*')
        .eq('project_id', params.projectId)
        .maybeSingle();
      
      // Get important memory entries
      const { data: entries } = await supabase
        .from('grok_memory_entries')
        .select('entry_type, content, importance, created_at')
        .eq('project_id', params.projectId)
        .gte('importance', 5)
        .order('created_at', { ascending: false })
        .limit(20);
      
      return {
        success: true,
        data: {
          projectName: project.title,
          instructions: project.project_context,
          description: project.description,
          initialContext: project.initial_context,
          hasExistingCode: !!project.html_content,
          vision: memory?.project_vision,
          currentPhase: memory?.current_phase,
          establishedStyles: memory?.established_styles,
          keyDecisions: memory?.key_decisions,
          rejectedApproaches: memory?.rejected_approaches,
          nextSteps: memory?.next_steps,
          importantNotes: entries?.map((e: Record<string, unknown>) => ({
            type: e.entry_type,
            content: e.content,
            importance: e.importance
          })) || []
        }
      };
    } catch (error) {
      return { success: false, error: error instanceof Error ? error.message : "Failed to read instructions" };
    }
  },

  search_knowledge: async (params: { query: string; category?: string }): Promise<ToolResult> => {
    try {
      const supabase = getSupabase();
      const searchTerm = `%${params.query}%`;
      
      // Search solution knowledge
      const { data: solutions } = await supabase
        .from('solution_knowledge')
        .select('problem_description, solution_explanation, solution_code, success_count')
        .or(`problem_description.ilike.${searchTerm},solution_explanation.ilike.${searchTerm}`)
        .order('success_count', { ascending: false })
        .limit(5);
      
      // Search tutorials
      const { data: tutorials } = await supabase
        .from('tutorials')
        .select('title, description, category, difficulty, steps')
        .ilike('title', searchTerm)
        .limit(5);
      
      // Search promoted patterns
      const { data: patterns } = await supabase
        .from('grok_pattern_success')
        .select('pattern_name, pattern_category, pattern_code_template, success_rate')
        .eq('is_promoted', true)
        .ilike('pattern_category', searchTerm)
        .order('success_rate', { ascending: false })
        .limit(5);
      
      return {
        success: true,
        data: {
          solutions: solutions || [],
          tutorials: tutorials || [],
          promotedPatterns: patterns || [],
          totalResults: (solutions?.length || 0) + (tutorials?.length || 0) + (patterns?.length || 0)
        }
      };
    } catch (error) {
      return { success: false, error: error instanceof Error ? error.message : "Knowledge search failed" };
    }
  },

  read_current_code: async (params: { projectId: string }): Promise<ToolResult> => {
    try {
      const supabase = getSupabase();
      
      const { data: project } = await supabase
        .from('projects')
        .select('html_content, css_content, js_content')
        .eq('id', params.projectId)
        .maybeSingle();
      
      if (!project) {
        return { success: false, error: "Project not found" };
      }
      
      // Analyze the code for patterns
      const analysis = {
        hasHtml: !!project.html_content,
        hasCss: !!project.css_content,
        hasJs: !!project.js_content,
        htmlLength: project.html_content?.length || 0,
        estimatedSections: (project.html_content?.match(/<section/gi) || []).length,
        hasDarkMode: project.html_content?.toLowerCase().includes('dark') || false,
        hasAnimations: (project.html_content?.includes('animation') || project.css_content?.includes('animation')) || false,
        hasGlassmorphism: project.css_content?.includes('backdrop-filter') || false,
        hasGradients: project.css_content?.includes('linear-gradient') || false,
      };
      
      return {
        success: true,
        data: {
          html: project.html_content?.slice(0, 8000), // First 8000 chars
          css: project.css_content?.slice(0, 4000),
          js: project.js_content?.slice(0, 4000),
          analysis
        }
      };
    } catch (error) {
      return { success: false, error: error instanceof Error ? error.message : "Failed to read code" };
    }
  },

  record_learning_signal: async (params: {
    userId?: string;
    projectId?: string;
    signalType: 'acceptance' | 'rejection' | 'modification';
    promptCategory?: string;
    outcomePositive: boolean;
    codeGenerated?: string;
  }): Promise<ToolResult> => {
    try {
      const supabase = getSupabase();
      
      await supabase.from('grok_learning_signals').insert({
        source_user_id: params.userId,
        source_project_id: params.projectId,
        signal_type: params.signalType,
        prompt_category: params.promptCategory || 'general',
        outcome_positive: params.outcomePositive,
      });
      
      return { success: true, data: { recorded: true, signalType: params.signalType } };
    } catch (error) {
      return { success: false, error: error instanceof Error ? error.message : "Failed to record signal" };
    }
  },

  get_project_health: async (params: { projectId: string }): Promise<ToolResult> => {
    try {
      const supabase = getSupabase();
      
      const { data: health } = await supabase
        .from('project_health_reports')
        .select('*')
        .eq('project_id', params.projectId)
        .order('created_at', { ascending: false })
        .limit(1)
        .maybeSingle();
      
      const { data: issues } = await supabase
        .from('project_health_issues')
        .select('*')
        .eq('project_id', params.projectId)
        .limit(10);
      
      return {
        success: true,
        data: {
          overallScore: health?.overall_score,
          seoScore: health?.seo_score,
          accessibilityScore: health?.accessibility_score,
          performanceScore: health?.performance_score,
          securityScore: health?.security_score,
          issues: issues || [],
          lastChecked: health?.created_at
        }
      };
    } catch (error) {
      return { success: false, error: error instanceof Error ? error.message : "Health check failed" };
    }
  },

  get_user_preferences: async (params: { userId: string }): Promise<ToolResult> => {
    try {
      const supabase = getSupabase();
      
      const { data: profile } = await supabase
        .from('user_grok_profiles')
        .select('*')
        .eq('user_id', params.userId)
        .maybeSingle();
      
      return {
        success: true,
        data: {
          skillLevel: profile?.skill_level,
          preferredStyles: profile?.preferred_styles,
          likedColors: profile?.liked_colors,
          dislikedPatterns: profile?.disliked_patterns,
          communicationStyle: profile?.communication_style,
          successfulInteractions: profile?.successful_interaction_count,
          lastFrustration: profile?.last_frustration_detected_at,
        }
      };
    } catch (error) {
      return { success: false, error: error instanceof Error ? error.message : "Failed to get preferences" };
    }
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
  if (name.includes('seo') || name.includes('sitemap') || name.includes('robots') || name.includes('schema')) return 'seo';
  if (name.includes('accessibility') || name.includes('wcag') || name.includes('aria') || name.includes('contrast')) return 'accessibility';
  if (name.includes('performance') || name.includes('bundle')) return 'performance';
  if (name.includes('legal') || name.includes('privacy') || name.includes('cookie') || name.includes('gdpr')) return 'legal';
  if (name.includes('deploy') || name.includes('production') || name.includes('preview')) return 'deployment';
  if (name.includes('agent') || name.includes('delegate') || name.includes('pipeline') || name.includes('orchestrat')) return 'orchestration';
  if (name.includes('scaffold') || name.includes('template')) return 'scaffolding';
  if (name.includes('version') || name.includes('changelog')) return 'versioning';
  if (name.includes('design') || name.includes('token')) return 'design-system';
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

    console.log(`[grok-tools] Executing tool: ${tool}`);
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
