import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

/**
 * Lookup site by subdomain name
 * Used by Cloudflare Worker to resolve subdomains to project content
 */
serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const url = new URL(req.url);
    const siteName = url.searchParams.get("name");

    if (!siteName) {
      return new Response(
        JSON.stringify({ error: "Missing site name parameter" }),
        { status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    // Initialize Supabase client with service role for public access
    const supabaseUrl = Deno.env.get("SUPABASE_URL")!;
    const supabaseKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
    const supabase = createClient(supabaseUrl, supabaseKey);

    // Look up project by site_name
    const { data: project, error } = await supabase
      .from("projects")
      .select("id, site_name, title, is_published, published_url, html_content, css_content, js_content")
      .eq("site_name", siteName.toLowerCase())
      .eq("is_published", true)
      .single();

    if (error || !project) {
      return new Response(
        JSON.stringify({ error: "Site not found", code: "NOT_FOUND" }),
        { status: 404, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    // Return project info for Cloudflare Worker to fetch from R2
    return new Response(
      JSON.stringify({
        success: true,
        project: {
          id: project.id,
          siteName: project.site_name,
          title: project.title,
          // R2 key path
          r2Key: `sites/${project.site_name}/index.html`,
          // Fallback: direct content if R2 fails
          hasContent: !!(project.html_content || project.css_content || project.js_content),
        },
      }),
      { headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  } catch (error) {
    console.error("Lookup error:", error);
    return new Response(
      JSON.stringify({ error: "Internal server error" }),
      { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  }
});
