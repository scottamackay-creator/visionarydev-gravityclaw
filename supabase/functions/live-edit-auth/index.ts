import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "GET, POST, OPTIONS",
};

interface AuthRequest {
  projectId: string;
  domain?: string;
  action: "create" | "validate" | "revoke";
  token?: string;
}

async function hashToken(token: string): Promise<string> {
  const encoder = new TextEncoder();
  const data = encoder.encode(token);
  const hashBuffer = await crypto.subtle.digest("SHA-256", data);
  const hashArray = Array.from(new Uint8Array(hashBuffer));
  return hashArray.map(b => b.toString(16).padStart(2, "0")).join("");
}

function generateToken(): string {
  const array = new Uint8Array(32);
  crypto.getRandomValues(array);
  return Array.from(array, b => b.toString(16).padStart(2, "0")).join("");
}

serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const supabaseUrl = Deno.env.get("SUPABASE_URL")!;
    const supabaseServiceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
    const supabase = createClient(supabaseUrl, supabaseServiceKey);

    // Get auth token
    const authHeader = req.headers.get("Authorization");
    if (!authHeader) {
      return new Response(JSON.stringify({ error: "No authorization header" }), {
        status: 401,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    // Verify user
    const token = authHeader.replace("Bearer ", "");
    const { data: { user }, error: userError } = await supabase.auth.getUser(token);
    
    if (userError || !user) {
      return new Response(JSON.stringify({ error: "Invalid user" }), {
        status: 401,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const body: AuthRequest = await req.json();
    const { projectId, domain, action } = body;

    // Verify user owns the project
    const { data: project, error: projectError } = await supabase
      .from("projects")
      .select("id, user_id, title")
      .eq("id", projectId)
      .single();

    if (projectError || !project) {
      return new Response(JSON.stringify({ error: "Project not found" }), {
        status: 404,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    // Check if user owns project or is admin
    const { data: profile } = await supabase
      .from("profiles")
      .select("role")
      .eq("id", user.id)
      .single();

    const isOwner = project.user_id === user.id;
    const isAdmin = profile?.role === "admin" || profile?.role === "super_admin";

    if (!isOwner && !isAdmin) {
      return new Response(JSON.stringify({ error: "Access denied" }), {
        status: 403,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const clientIP = req.headers.get("x-forwarded-for") || req.headers.get("cf-connecting-ip") || "unknown";
    const userAgent = req.headers.get("user-agent") || "unknown";

    if (action === "create") {
      // Rate limit: max 10 sessions per hour
      const oneHourAgo = new Date(Date.now() - 60 * 60 * 1000).toISOString();
      const { count } = await supabase
        .from("live_edit_sessions")
        .select("*", { count: "exact", head: true })
        .eq("user_id", user.id)
        .gte("started_at", oneHourAgo);

      if (count && count >= 10) {
        return new Response(JSON.stringify({ error: "Rate limit exceeded. Max 10 sessions per hour." }), {
          status: 429,
          headers: { ...corsHeaders, "Content-Type": "application/json" },
        });
      }

      // Generate new token
      const newToken = generateToken();
      const tokenHash = await hashToken(newToken);
      const expiresAt = new Date(Date.now() + 15 * 60 * 1000).toISOString(); // 15 minutes

      // Create session
      const { data: session, error: sessionError } = await supabase
        .from("live_edit_sessions")
        .insert({
          project_id: projectId,
          user_id: user.id,
          token_hash: tokenHash,
          ip_address: clientIP,
          user_agent: userAgent,
          domain: domain || null,
          expires_at: expiresAt,
        })
        .select()
        .single();

      if (sessionError) {
        console.error("Session creation error:", sessionError);
        return new Response(JSON.stringify({ error: "Failed to create session" }), {
          status: 500,
          headers: { ...corsHeaders, "Content-Type": "application/json" },
        });
      }

      // Log to audit
      await supabase.from("audit_logs").insert({
        action: "live_edit_started",
        actor_id: user.id,
        actor_ip: clientIP,
        resource_type: "project",
        resource_id: projectId,
        metadata: { session_id: session.id, domain },
      });

      return new Response(JSON.stringify({
        success: true,
        token: newToken,
        sessionId: session.id,
        expiresAt,
        projectTitle: project.title,
      }), {
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    if (action === "validate") {
      if (!body.token) {
        return new Response(JSON.stringify({ error: "Token required" }), {
          status: 400,
          headers: { ...corsHeaders, "Content-Type": "application/json" },
        });
      }

      const tokenHash = await hashToken(body.token);

      const { data: session, error: sessionError } = await supabase
        .from("live_edit_sessions")
        .select("*")
        .eq("project_id", projectId)
        .eq("token_hash", tokenHash)
        .eq("is_active", true)
        .gt("expires_at", new Date().toISOString())
        .single();

      if (sessionError || !session) {
        return new Response(JSON.stringify({ valid: false, error: "Invalid or expired token" }), {
          status: 401,
          headers: { ...corsHeaders, "Content-Type": "application/json" },
        });
      }

      // Update last activity
      await supabase
        .from("live_edit_sessions")
        .update({ last_activity: new Date().toISOString() })
        .eq("id", session.id);

      return new Response(JSON.stringify({
        valid: true,
        sessionId: session.id,
        expiresAt: session.expires_at,
        changesCount: session.changes_count,
      }), {
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    if (action === "revoke") {
      const { error: revokeError } = await supabase
        .from("live_edit_sessions")
        .update({ is_active: false })
        .eq("project_id", projectId)
        .eq("user_id", user.id);

      if (revokeError) {
        return new Response(JSON.stringify({ error: "Failed to revoke sessions" }), {
          status: 500,
          headers: { ...corsHeaders, "Content-Type": "application/json" },
        });
      }

      // Log to audit
      await supabase.from("audit_logs").insert({
        action: "live_edit_revoked",
        actor_id: user.id,
        actor_ip: clientIP,
        resource_type: "project",
        resource_id: projectId,
      });

      return new Response(JSON.stringify({ success: true }), {
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    return new Response(JSON.stringify({ error: "Invalid action" }), {
      status: 400,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });

  } catch (error: unknown) {
    console.error("Live edit auth error:", error);
    return new Response(JSON.stringify({ error: error instanceof Error ? error.message : "Unknown error" }), {
      status: 500,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }
});
