import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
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
const TOOLS = {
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
      return {
        success: true,
        data: {
          imageUrl: data.choices?.[0]?.message?.content || null,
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

  // Analyze competitor website
  analyze_competitor: async (params: { url: string }): Promise<ToolResult> => {
    try {
      // Use Firecrawl-style analysis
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
  check_accessibility: async (params: { html: string }): Promise<ToolResult> => {
    try {
      const issues: string[] = [];
      const html = params.html;

      // Check for alt text on images
      const imgMatches = html.match(/<img[^>]*>/gi) || [];
      imgMatches.forEach((img) => {
        if (!img.includes('alt=') || img.includes('alt=""') || img.includes("alt=''")) {
          issues.push("Image missing alt text");
        }
      });

      // Check for lang attribute
      if (!html.includes('lang=')) {
        issues.push("Missing lang attribute on <html>");
      }

      // Check for viewport meta
      if (!html.includes('viewport')) {
        issues.push("Missing viewport meta tag");
      }

      // Check for heading hierarchy
      const h1Count = (html.match(/<h1/gi) || []).length;
      if (h1Count === 0) {
        issues.push("Missing <h1> heading");
      } else if (h1Count > 1) {
        issues.push("Multiple <h1> headings found - should only have one");
      }

      // Check for form labels
      const inputs = html.match(/<input[^>]*>/gi) || [];
      const labels = html.match(/<label/gi) || [];
      if (inputs.length > labels.length) {
        issues.push("Some form inputs may be missing labels");
      }

      // Check for color contrast indicators
      if (html.includes('color: #fff') && html.includes('background: #fff')) {
        issues.push("Potential color contrast issue detected");
      }

      // Check for keyboard accessibility
      if (html.includes('tabindex="-1"')) {
        issues.push("Elements with negative tabindex may not be keyboard accessible");
      }

      // Check for ARIA usage
      const hasAriaLabels = html.includes('aria-label') || html.includes('aria-labelledby');
      const hasButtons = html.includes('<button') || html.includes('role="button"');
      
      if (hasButtons && !hasAriaLabels) {
        issues.push("Consider adding aria-labels to interactive elements");
      }

      return {
        success: true,
        data: {
          passed: issues.length === 0,
          issueCount: issues.length,
          issues,
          score: Math.max(0, 100 - (issues.length * 10)),
          recommendations: issues.map(issue => ({
            issue,
            fix: getA11yFix(issue),
          })),
        },
      };
    } catch (error) {
      return {
        success: false,
        error: error instanceof Error ? error.message : "Accessibility check failed",
      };
    }
  },

  // Validate HTML
  validate_html: async (params: { html: string }): Promise<ToolResult> => {
    try {
      const errors: string[] = [];
      const warnings: string[] = [];
      const html = params.html;

      // Check for doctype
      if (!html.includes('<!DOCTYPE html>') && !html.includes('<!doctype html>')) {
        errors.push("Missing DOCTYPE declaration");
      }

      // Check for html, head, body structure
      if (!html.includes('<html')) errors.push("Missing <html> tag");
      if (!html.includes('<head')) errors.push("Missing <head> tag");
      if (!html.includes('<body')) errors.push("Missing <body> tag");
      if (!html.includes('<title')) warnings.push("Missing <title> tag");

      // Check for charset
      if (!html.includes('charset=')) {
        warnings.push("Missing charset meta tag");
      }

      // Check for unclosed tags (basic check)
      const selfClosingTags = ['img', 'br', 'hr', 'input', 'meta', 'link', 'area', 'base', 'col', 'embed', 'param', 'source', 'track', 'wbr'];
      const openTags = html.match(/<([a-z0-9]+)[^>]*>/gi) || [];
      const closeTags = html.match(/<\/([a-z0-9]+)>/gi) || [];

      const openCount: Record<string, number> = {};
      const closeCount: Record<string, number> = {};

      openTags.forEach(tag => {
        const tagName = tag.match(/<([a-z0-9]+)/i)?.[1]?.toLowerCase();
        if (tagName && !selfClosingTags.includes(tagName)) {
          openCount[tagName] = (openCount[tagName] || 0) + 1;
        }
      });

      closeTags.forEach(tag => {
        const tagName = tag.match(/<\/([a-z0-9]+)/i)?.[1]?.toLowerCase();
        if (tagName) {
          closeCount[tagName] = (closeCount[tagName] || 0) + 1;
        }
      });

      Object.keys(openCount).forEach(tag => {
        const open = openCount[tag] || 0;
        const close = closeCount[tag] || 0;
        if (open > close) {
          errors.push(`Unclosed <${tag}> tag (${open - close} unclosed)`);
        }
      });

      // Check for deprecated tags
      const deprecatedTags = ['font', 'center', 'marquee', 'blink', 'strike', 'big', 'tt'];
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
      return {
        success: false,
        error: error instanceof Error ? error.message : "HTML validation failed",
      };
    }
  },

  // Optimize images (placeholder - would need actual image processing)
  optimize_images: async (params: { imageUrls: string[] }): Promise<ToolResult> => {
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
            "Consider using a CDN for image delivery",
          ],
        },
      };
    } catch (error) {
      return {
        success: false,
        error: error instanceof Error ? error.message : "Image optimization failed",
      };
    }
  },

  // Search solution knowledge base
  search_solutions: async (params: { query: string; projectId?: string }): Promise<ToolResult> => {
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
      return {
        success: false,
        error: error instanceof Error ? error.message : "Solution search failed",
      };
    }
  },
};

// Helper function for accessibility fixes
function getA11yFix(issue: string): string {
  const fixes: Record<string, string> = {
    "Image missing alt text": "Add descriptive alt text: <img alt='Description of image'>",
    "Missing lang attribute on <html>": "Add lang='en' to the <html> tag",
    "Missing viewport meta tag": "Add <meta name='viewport' content='width=device-width, initial-scale=1.0'>",
    "Missing <h1> heading": "Add a single <h1> tag for the main page heading",
    "Multiple <h1> headings found - should only have one": "Keep only one <h1> and use <h2>-<h6> for subheadings",
    "Some form inputs may be missing labels": "Add <label for='inputId'> for each input",
    "Potential color contrast issue detected": "Ensure text has at least 4.5:1 contrast ratio with background",
    "Elements with negative tabindex may not be keyboard accessible": "Use tabindex='0' for focusable elements",
    "Consider adding aria-labels to interactive elements": "Add aria-label='description' to buttons and links",
  };
  return fixes[issue] || "Review and fix this accessibility issue";
}

serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const { tool, params }: ToolRequest = await req.json();

    if (!tool || !TOOLS[tool as keyof typeof TOOLS]) {
      return new Response(
        JSON.stringify({ 
          error: `Unknown tool: ${tool}`,
          availableTools: Object.keys(TOOLS),
        }),
        { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    const toolFn = TOOLS[tool as keyof typeof TOOLS];
    const result = await toolFn(params as never);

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
