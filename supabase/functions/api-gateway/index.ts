import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type, x-api-key",
};

/**
 * Public API Gateway
 * Exposes platform capabilities via authenticated API endpoints
 */

// Hash function for API key validation
async function hashApiKey(key: string): Promise<string> {
  const encoder = new TextEncoder();
  const data = encoder.encode(key);
  const hashBuffer = await crypto.subtle.digest('SHA-256', data);
  const hashArray = Array.from(new Uint8Array(hashBuffer));
  return hashArray.map(b => b.toString(16).padStart(2, '0')).join('');
}

// Simple in-memory rate limiter for API key validation attempts
const rateLimitStore = new Map<string, { count: number; resetTime: number }>();
const RATE_LIMIT_WINDOW_MS = 60000; // 1 minute
const MAX_ATTEMPTS_PER_WINDOW = 10; // 10 attempts per minute per IP

function checkRateLimit(ip: string): { allowed: boolean; remaining: number } {
  const now = Date.now();
  const record = rateLimitStore.get(ip);
  
  // Cleanup old entries periodically
  if (rateLimitStore.size > 10000) {
    for (const [key, val] of rateLimitStore.entries()) {
      if (val.resetTime < now) rateLimitStore.delete(key);
    }
  }
  
  if (!record || record.resetTime < now) {
    rateLimitStore.set(ip, { count: 1, resetTime: now + RATE_LIMIT_WINDOW_MS });
    return { allowed: true, remaining: MAX_ATTEMPTS_PER_WINDOW - 1 };
  }
  
  if (record.count >= MAX_ATTEMPTS_PER_WINDOW) {
    return { allowed: false, remaining: 0 };
  }
  
  record.count++;
  return { allowed: true, remaining: MAX_ATTEMPTS_PER_WINDOW - record.count };
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const supabaseUrl = Deno.env.get("SUPABASE_URL")!;
    const supabaseServiceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
    const supabase = createClient(supabaseUrl, supabaseServiceKey);
    
    // Get client IP for rate limiting
    const clientIp = req.headers.get('x-forwarded-for')?.split(',')[0]?.trim() || 
                     req.headers.get('cf-connecting-ip') || 
                     'unknown';

    // Parse the URL to get the endpoint
    const url = new URL(req.url);
    const pathParts = url.pathname.split("/").filter(Boolean);
    const endpoint = pathParts[pathParts.length - 1] || "status";

    // For public endpoints, no auth required
    const publicEndpoints = ["status", "health"];
    let apiKeyUserId: string | null = null;
    let apiKeyPermissions: string[] = [];

    if (!publicEndpoints.includes(endpoint)) {
      // Check rate limit BEFORE processing API key
      const rateLimit = checkRateLimit(clientIp);
      if (!rateLimit.allowed) {
        console.warn(`Rate limit exceeded for IP: ${clientIp}`);
        await supabase.from('audit_logs').insert({
          action: 'api_rate_limit_exceeded',
          actor_ip: clientIp,
          resource_type: 'api_gateway',
          resource_id: endpoint,
          metadata: { reason: 'too_many_validation_attempts' }
        });
        return new Response(
          JSON.stringify({ 
            error: "Rate limit exceeded. Please try again later.", 
            code: "RATE_LIMIT_EXCEEDED",
            retry_after_seconds: 60
          }),
          { 
            status: 429, 
            headers: { 
              ...corsHeaders, 
              "Content-Type": "application/json",
              "Retry-After": "60"
            } 
          }
        );
      }

      // Validate API key for non-public endpoints
      const apiKey = req.headers.get("x-api-key");
      if (!apiKey) {
        return new Response(
          JSON.stringify({ error: "API key required", code: "MISSING_API_KEY" }),
          { status: 401, headers: { ...corsHeaders, "Content-Type": "application/json" } }
        );
      }

      // Validate minimum length
      if (apiKey.length < 32) {
        return new Response(
          JSON.stringify({ error: "Invalid API key format", code: "INVALID_API_KEY" }),
          { status: 401, headers: { ...corsHeaders, "Content-Type": "application/json" } }
        );
      }

      // Hash the API key and validate against database
      const keyHash = await hashApiKey(apiKey);
      
      const { data: keyData, error: keyError } = await supabase
        .rpc('validate_api_key', { p_key_hash: keyHash });

      if (keyError || !keyData || keyData.length === 0) {
        // Log failed authentication attempt
        await supabase.from('audit_logs').insert({
          action: 'api_key_auth_failed',
          actor_ip: req.headers.get('x-forwarded-for') || 'unknown',
          resource_type: 'api_gateway',
          resource_id: endpoint,
          metadata: { key_prefix: apiKey.substring(0, 8) }
        });

        return new Response(
          JSON.stringify({ error: "Invalid or expired API key", code: "INVALID_API_KEY" }),
          { status: 401, headers: { ...corsHeaders, "Content-Type": "application/json" } }
        );
      }

      // Store user info for authorization checks
      apiKeyUserId = keyData[0].user_id;
      apiKeyPermissions = keyData[0].permissions || ['read'];

      // Update last used timestamp (non-blocking)
      supabase.rpc('update_api_key_usage', { p_key_hash: keyHash });

      // Log successful API access
      await supabase.from('audit_logs').insert({
        action: 'api_access',
        actor_id: apiKeyUserId,
        resource_type: 'api_gateway',
        resource_id: endpoint,
        metadata: { 
          key_name: keyData[0].key_name,
          permissions: apiKeyPermissions
        }
      });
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
        // Check for write permission
        if (!apiKeyPermissions.includes('write') && !apiKeyPermissions.includes('admin')) {
          return new Response(
            JSON.stringify({ error: "Insufficient permissions. 'write' permission required.", code: "FORBIDDEN" }),
            { status: 403, headers: { ...corsHeaders, "Content-Type": "application/json" } }
          );
        }
        return await triggerDeploy(supabase, req, apiKeyUserId);
      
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
        { path: "/templates", method: "GET", auth: true, permission: "read" },
        { path: "/components", method: "GET", auth: true, permission: "read" },
        { path: "/analytics", method: "GET", auth: true, permission: "read" },
        { path: "/deploy", method: "POST", auth: true, permission: "write" },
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
  const limit = Math.min(100, Math.max(1, parseInt(url.searchParams.get("limit") || "20")));
  const offset = Math.max(0, parseInt(url.searchParams.get("offset") || "0"));

  // Use public view to avoid exposing creator_id
  let query = supabase
    .from("marketplace_listings_public")
    .select("id, name, description, category, thumbnail_url, downloads_count, rating, is_free, price_cents")
    .order("downloads_count", { ascending: false })
    .range(offset, offset + limit - 1);

  if (category && /^[a-zA-Z0-9_-]+$/.test(category)) {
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
  const days = Math.min(90, Math.max(1, parseInt(url.searchParams.get("days") || "7")));
  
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

async function triggerDeploy(supabase: any, req: Request, userId: string | null) {
  if (req.method !== "POST") {
    return new Response(
      JSON.stringify({ error: "Method not allowed" }),
      { status: 405, headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  }

  const body = await req.json();
  const { component_path, change_type, reason } = body;

  // Validate component_path
  if (!component_path || typeof component_path !== 'string') {
    return new Response(
      JSON.stringify({ error: "component_path required and must be a string" }),
      { status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  }

  // Sanitize and validate component_path format
  const sanitizedPath = component_path.replace(/[^a-zA-Z0-9/_.-]/g, '');
  if (sanitizedPath.length > 500 || sanitizedPath !== component_path) {
    return new Response(
      JSON.stringify({ error: "Invalid component_path format" }),
      { status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  }

  // Validate change_type if provided
  const allowedChangeTypes = ['api_deploy', 'update', 'create', 'delete'];
  const validChangeType = change_type && allowedChangeTypes.includes(change_type) 
    ? change_type 
    : 'api_deploy';

  // Sanitize reason
  const sanitizedReason = reason 
    ? String(reason).substring(0, 1000).replace(/<[^>]*>/g, '') 
    : 'Triggered via API';

  // Create a deployment request (would be processed by Control Room)
  const { data, error } = await supabase
    .from("control_room_changes")
    .insert({
      admin_id: userId || "00000000-0000-0000-0000-000000000000",
      component_path: sanitizedPath,
      change_type: validChangeType,
      status: "pending",
      grok_prompt: sanitizedReason,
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
