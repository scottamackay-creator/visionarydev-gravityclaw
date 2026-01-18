import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";
import { sanitizeJavaScript, generateCSP, escapeHtml } from "./jsSanitizer.ts";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

serve(async (req) => {
  const startTime = Date.now();
  
  // Handle CORS preflight
  if (req.method === "OPTIONS") {
    return new Response(null, { headers: corsHeaders });
  }

  // Create Supabase client early
  const supabaseUrl = Deno.env.get("SUPABASE_URL")!;
  const supabaseServiceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
  const supabase = createClient(supabaseUrl, supabaseServiceKey);
  let userId: string | null = null;

  // Helper to log usage (non-blocking)
  const logUsage = async (statusCode: number) => {
    if (userId) {
      try {
        await supabase.from('edge_function_logs').insert({
          user_id: userId,
          function_name: 'publish-project',
          execution_time_ms: Date.now() - startTime,
          status_code: statusCode
        });
      } catch (_e) {
        // Ignore logging errors
      }
    }
  };

  try {
    // Get auth header
    const authHeader = req.headers.get("Authorization");
    if (!authHeader) {
      return new Response(
        JSON.stringify({ error: "Missing authorization header" }),
        { status: 401, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    // Verify user token
    const token = authHeader.replace("Bearer ", "");
    const { data: { user }, error: userError } = await supabase.auth.getUser(token);
    
    if (userError || !user) {
      return new Response(
        JSON.stringify({ error: "Invalid token" }),
        { status: 401, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }
    userId = user.id;

    // Parse request body
    const { projectId, htmlContent, cssContent, jsContent, action } = await req.json();

    if (!projectId) {
      return new Response(
        JSON.stringify({ error: "Project ID is required" }),
        { status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    // Verify project ownership
    const { data: project, error: projectError } = await supabase
      .from("projects")
      .select("*")
      .eq("id", projectId)
      .eq("user_id", user.id)
      .single();

    if (projectError || !project) {
      return new Response(
        JSON.stringify({ error: "Project not found or access denied" }),
        { status: 404, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    // Handle unpublish action
    if (action === "unpublish") {
      // Delete published files
      const { error: deleteError } = await supabase.storage
        .from("published-projects")
        .remove([`${user.id}/${projectId}/index.html`]);

      if (deleteError) {
        console.error("Delete error:", deleteError);
      }

      // Update project
      await supabase
        .from("projects")
        .update({
          is_published: false,
          published_url: null,
          published_at: null,
        })
        .eq("id", projectId);

      return new Response(
        JSON.stringify({ success: true, message: "Project unpublished" }),
        { headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    // Sanitize JavaScript content before building HTML
    const jsToUse = jsContent || project.js_content || "";
    const sanitizeResult = sanitizeJavaScript(jsToUse);
    
    // Log security findings for monitoring
    if (sanitizeResult.findings.length > 0) {
      console.log(`[Security] Project ${projectId} had ${sanitizeResult.findings.length} security findings:`, 
        sanitizeResult.findings.map(f => f.name).join(', '));
    }
    
    if (sanitizeResult.blocked) {
      console.warn(`[Security] Project ${projectId} had code BLOCKED:`, sanitizeResult.message);
    }

    // Build full HTML document with CSP and sanitized JS
    const fullHtml = buildSafeHtml(
      htmlContent || project.html_content || "",
      cssContent || project.css_content || "",
      sanitizeResult.sanitized,
      project.title
    );

    // Upload to storage
    const filePath = `${user.id}/${projectId}/index.html`;
    const { error: uploadError } = await supabase.storage
      .from("published-projects")
      .upload(filePath, new Blob([fullHtml], { type: "text/html" }), {
        upsert: true,
        contentType: "text/html",
      });

    if (uploadError) {
      console.error("Upload error:", uploadError);
      return new Response(
        JSON.stringify({ error: "Failed to publish project" }),
        { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    // Get public URL
    const { data: publicUrlData } = supabase.storage
      .from("published-projects")
      .getPublicUrl(filePath);

    const publishedUrl = publicUrlData.publicUrl;

    // Update project with published info
    const { error: updateError } = await supabase
      .from("projects")
      .update({
        is_published: true,
        published_url: publishedUrl,
        published_at: new Date().toISOString(),
        html_content: htmlContent || project.html_content,
        css_content: cssContent || project.css_content,
        js_content: jsContent || project.js_content,
      })
      .eq("id", projectId);

    if (updateError) {
      console.error("Update error:", updateError);
    }

    // Log usage (non-blocking)
    logUsage(200);

    return new Response(
      JSON.stringify({ 
        success: true, 
        publishedUrl,
        message: "Project published successfully",
        securityFindings: sanitizeResult.findings.length,
        blocked: sanitizeResult.blocked,
      }),
      { headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );

  } catch (error) {
    console.error("Publish error:", error);
    const errorMessage = error instanceof Error ? error.message : "Internal server error";
    return new Response(
      JSON.stringify({ error: errorMessage }),
      { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  }
});

/**
 * Build safe HTML with CSP meta tag and sanitized JavaScript
 */
function buildSafeHtml(html: string, css: string, js: string, title: string): string {
  const csp = generateCSP();
  const safeTitle = escapeHtml(title || 'Published Project');
  
  // Check if HTML is already a complete document
  const isComplete = html.toLowerCase().includes('<!doctype') || html.toLowerCase().includes('<html');
  
  if (isComplete) {
    let enhanced = html;
    
    // Inject CSP meta tag after <head>
    if (enhanced.includes('<head>')) {
      enhanced = enhanced.replace('<head>', `<head>\n  <meta http-equiv="Content-Security-Policy" content="${csp}">`);
    } else if (enhanced.includes('<head ')) {
      enhanced = enhanced.replace(/<head[^>]*>/, (match) => `${match}\n  <meta http-equiv="Content-Security-Policy" content="${csp}">`);
    }
    
    // Inject CSS if not already present
    if (css && !enhanced.includes(css)) {
      if (enhanced.includes('</head>')) {
        enhanced = enhanced.replace('</head>', `<style>${css}</style>\n</head>`);
      }
    }
    
    // Inject sanitized JS
    if (js) {
      if (enhanced.includes('</body>')) {
        enhanced = enhanced.replace('</body>', `<script>${js}</script>\n</body>`);
      } else {
        enhanced += `\n<script>${js}</script>`;
      }
    }
    
    return enhanced;
  }
  
  // Build complete HTML document with CSP
  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <meta http-equiv="Content-Security-Policy" content="${csp}">
  <title>${safeTitle}</title>
  <style>
    * { margin: 0; padding: 0; box-sizing: border-box; }
    body { 
      font-family: system-ui, -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Oxygen, Ubuntu, sans-serif;
      line-height: 1.6;
      -webkit-font-smoothing: antialiased;
    }
    ${css}
  </style>
</head>
<body>
  ${html}
  ${js ? `<script>${js}</script>` : ''}
</body>
</html>`;
}
