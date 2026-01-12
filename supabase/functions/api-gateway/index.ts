import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type, x-api-key",
};

/**
 * Public API Gateway
 * Exposes platform capabilities via authenticated API endpoints
 */

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const supabaseUrl = Deno.env.get("SUPABASE_URL")!;
    const supabaseServiceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
    const supabase = createClient(supabaseUrl, supabaseServiceKey);

    // Parse the URL to get the endpoint
    const url = new URL(req.url);
    const pathParts = url.pathname.split("/").filter(Boolean);
    const endpoint = pathParts[pathParts.length - 1] || "status";

    // For public endpoints, no auth required
    const publicEndpoints = ["status", "health"];
    if (!publicEndpoints.includes(endpoint)) {
      // Validate API key for non-public endpoints
      const apiKey = req.headers.get("x-api-key");
      if (!apiKey) {
        return new Response(
          JSON.stringify({ error: "API key required", code: "MISSING_API_KEY" }),
          { status: 401, headers: { ...corsHeaders, "Content-Type": "application/json" } }
        );
      }

      // Validate the API key (in production, check against stored keys)
      // For now, we just check if it's a valid format
      if (apiKey.length < 32) {
        return new Response(
          JSON.stringify({ error: "Invalid API key", code: "INVALID_API_KEY" }),
          { status: 401, headers: { ...corsHeaders, "Content-Type": "application/json" } }
        );
      }
    }

    // Route to appropriate handler
    switch (endpoint) {
      case "status":
        return await getStatus();
      
      case "health":
        return await getHealth(supabase);
      
      case "templates":
        return await getTemplates(supabase, req);
      
      case "components":
        return await getComponents(supabase);
      
      case "analytics":
        return await getAnalytics(supabase, req);
      
      case "deploy":
        return await triggerDeploy(supabase, req);
      
      default:
        return new Response(
          JSON.stringify({ error: "Endpoint not found", code: "NOT_FOUND" }),
          { status: 404, headers: { ...corsHeaders, "Content-Type": "application/json" } }
        );
    }
  } catch (error) {
    console.error("API Gateway error:", error);
    return new Response(
      JSON.stringify({ error: "Internal server error", code: "INTERNAL_ERROR" }),
      { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  }
});

async function getStatus() {
  return new Response(
    JSON.stringify({
      status: "operational",
      version: "1.0.0",
      timestamp: new Date().toISOString(),
      endpoints: [
        { path: "/status", method: "GET", auth: false },
        { path: "/health", method: "GET", auth: false },
        { path: "/templates", method: "GET", auth: true },
        { path: "/components", method: "GET", auth: true },
        { path: "/analytics", method: "GET", auth: true },
        { path: "/deploy", method: "POST", auth: true },
      ],
    }),
    { headers: { ...corsHeaders, "Content-Type": "application/json" } }
  );
}

async function getHealth(supabase: any) {
  const checks: Record<string, { status: string; latency?: number }> = {};

  // Check database
  const dbStart = Date.now();
  try {
    await supabase.from("profiles").select("id").limit(1);
    checks.database = { status: "ok", latency: Date.now() - dbStart };
  } catch {
    checks.database = { status: "error" };
  }

  // Check storage
  const storageStart = Date.now();
  try {
    await supabase.storage.listBuckets();
    checks.storage = { status: "ok", latency: Date.now() - storageStart };
  } catch {
    checks.storage = { status: "error" };
  }

  const allOk = Object.values(checks).every(c => c.status === "ok");

  return new Response(
    JSON.stringify({
      status: allOk ? "healthy" : "degraded",
      checks,
      timestamp: new Date().toISOString(),
    }),
    { headers: { ...corsHeaders, "Content-Type": "application/json" } }
  );
}

async function getTemplates(supabase: any, req: Request) {
  const url = new URL(req.url);
  const category = url.searchParams.get("category");
  const limit = parseInt(url.searchParams.get("limit") || "20");
  const offset = parseInt(url.searchParams.get("offset") || "0");

  let query = supabase
    .from("marketplace_listings")
    .select("id, name, description, category, thumbnail_url, downloads_count, rating, is_free, price_cents")
    .eq("is_approved", true)
    .order("downloads_count", { ascending: false })
    .range(offset, offset + limit - 1);

  if (category) {
    query = query.eq("category", category);
  }

  const { data, error, count } = await query;

  if (error) throw error;

  return new Response(
    JSON.stringify({
      templates: data || [],
      pagination: { limit, offset, total: count },
    }),
    { headers: { ...corsHeaders, "Content-Type": "application/json" } }
  );
}

async function getComponents(supabase: any) {
  const { data, error } = await supabase
    .from("site_components")
    .select("component_name, component_type, component_path, is_critical")
    .order("component_name");

  if (error) throw error;

  return new Response(
    JSON.stringify({ components: data || [] }),
    { headers: { ...corsHeaders, "Content-Type": "application/json" } }
  );
}

async function getAnalytics(supabase: any, req: Request) {
  const url = new URL(req.url);
  const days = parseInt(url.searchParams.get("days") || "7");
  
  const startDate = new Date();
  startDate.setDate(startDate.getDate() - days);

  // Get project analytics
  const { data: analytics } = await supabase
    .from("project_analytics")
    .select("date, views, unique_visitors, avg_time_on_page")
    .gte("date", startDate.toISOString().split("T")[0])
    .order("date", { ascending: true });

  // Get security events count
  const { count: securityEvents } = await supabase
    .from("security_events")
    .select("*", { count: "exact", head: true })
    .gte("created_at", startDate.toISOString());

  // Get changes count
  const { count: changes } = await supabase
    .from("control_room_changes")
    .select("*", { count: "exact", head: true })
    .gte("created_at", startDate.toISOString());

  return new Response(
    JSON.stringify({
      period: { days, start: startDate.toISOString(), end: new Date().toISOString() },
      traffic: analytics || [],
      summary: {
        total_views: (analytics || []).reduce((sum: number, a: any) => sum + (a.views || 0), 0),
        unique_visitors: (analytics || []).reduce((sum: number, a: any) => sum + (a.unique_visitors || 0), 0),
        security_events: securityEvents || 0,
        changes_made: changes || 0,
      },
    }),
    { headers: { ...corsHeaders, "Content-Type": "application/json" } }
  );
}

async function triggerDeploy(supabase: any, req: Request) {
  if (req.method !== "POST") {
    return new Response(
      JSON.stringify({ error: "Method not allowed" }),
      { status: 405, headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  }

  const body = await req.json();
  const { component_path, change_type, reason } = body;

  if (!component_path) {
    return new Response(
      JSON.stringify({ error: "component_path required" }),
      { status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  }

  // Create a deployment request (would be processed by Control Room)
  const { data, error } = await supabase
    .from("control_room_changes")
    .insert({
      admin_id: "00000000-0000-0000-0000-000000000000", // API user
      component_path,
      change_type: change_type || "api_deploy",
      status: "pending",
      grok_prompt: reason || "Triggered via API",
    })
    .select()
    .single();

  if (error) throw error;

  return new Response(
    JSON.stringify({
      success: true,
      deployment: {
        id: data.id,
        status: data.status,
        created_at: data.created_at,
      },
      message: "Deployment request created. Will be processed by Control Room.",
    }),
    { headers: { ...corsHeaders, "Content-Type": "application/json" } }
  );
}
