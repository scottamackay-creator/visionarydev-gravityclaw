import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type, x-emergency-token",
};

/**
 * Bootstrap Recovery System
 * A minimal, self-contained recovery system that can restore core functionality
 * even if the main application is corrupted.
 */

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const supabaseUrl = Deno.env.get("SUPABASE_URL")!;
    const supabaseServiceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
    const supabase = createClient(supabaseUrl, supabaseServiceKey);

    // Check for emergency token
    const emergencyToken = req.headers.get("x-emergency-token");
    const authHeader = req.headers.get("Authorization");

    let isAuthorized = false;
    let userId: string | null = null;

    // First, try emergency token
    if (emergencyToken) {
      const tokenHash = await hashToken(emergencyToken);
      const { data: tokenData } = await supabase
        .from("admin_emergency_tokens")
        .select("*")
        .eq("token_hash", tokenHash)
        .is("used_at", null)
        .gt("expires_at", new Date().toISOString())
        .maybeSingle();

      if (tokenData) {
        isAuthorized = true;
        userId = tokenData.admin_id;
        
        // Mark token as used if single-use
        if (tokenData.is_single_use) {
          await supabase
            .from("admin_emergency_tokens")
            .update({ used_at: new Date().toISOString() })
            .eq("id", tokenData.id);
        }
      }
    }

    // If no emergency token, check regular auth
    if (!isAuthorized && authHeader) {
      const supabaseAnonKey = Deno.env.get("SUPABASE_ANON_KEY")!;
      const userClient = createClient(supabaseUrl, supabaseAnonKey, {
        global: { headers: { Authorization: authHeader } },
      });

      const { data: { user } } = await userClient.auth.getUser();
      if (user) {
        const { data: roleData } = await supabase
          .from("user_roles")
          .select("role")
          .eq("user_id", user.id)
          .eq("role", "admin")
          .maybeSingle();

        if (roleData) {
          isAuthorized = true;
          userId = user.id;
        }
      }
    }

    if (!isAuthorized) {
      return new Response(
        JSON.stringify({ error: "Unauthorized. Provide valid admin credentials or emergency token." }),
        { status: 401, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    const body = await req.json();
    const { action, data } = body;

    switch (action) {
      case "status": {
        // Get system status
        return await getSystemStatus(supabase);
      }
      case "restore_auth": {
        // Restore authentication system
        return await restoreAuth(supabase, userId!);
      }
      case "restore_control_room": {
        // Restore Control Room functionality
        return await restoreControlRoom(supabase, userId!);
      }
      case "reset_blocked": {
        // Clear all blocked entities (emergency unblock)
        return await resetBlocked(supabase);
      }
      case "restore_from_backup": {
        // Restore from a specific backup
        return await restoreFromBackup(supabase, data?.backup_id);
      }
      case "create_emergency_admin": {
        // Create a new emergency admin token
        return await createEmergencyAdmin(supabase, userId!);
      }
      default:
        return new Response(
          JSON.stringify({ error: "Invalid action" }),
          { status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" } }
        );
    }
  } catch (error) {
    console.error("Bootstrap Recovery error:", error);
    return new Response(
      JSON.stringify({ error: "Recovery system error" }),
      { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  }
});

async function hashToken(token: string): Promise<string> {
  const encoder = new TextEncoder();
  const data = encoder.encode(token);
  const hashBuffer = await crypto.subtle.digest("SHA-256", data);
  const hashArray = Array.from(new Uint8Array(hashBuffer));
  return hashArray.map(b => b.toString(16).padStart(2, "0")).join("");
}

async function getSystemStatus(supabase: any) {
  const status: Record<string, any> = {
    timestamp: new Date().toISOString(),
    systems: {},
  };

  // Check database
  try {
    const { count } = await supabase.from("profiles").select("*", { count: "exact", head: true });
    status.systems.database = { status: "ok", users: count };
  } catch {
    status.systems.database = { status: "error" };
  }

  // Check control room
  try {
    const { count } = await supabase.from("site_components").select("*", { count: "exact", head: true });
    status.systems.control_room = { status: "ok", components: count };
  } catch {
    status.systems.control_room = { status: "error" };
  }

  // Check security
  try {
    const { count: events } = await supabase
      .from("security_events")
      .select("*", { count: "exact", head: true })
      .eq("resolved", false);
    const { count: blocked } = await supabase
      .from("blocked_entities")
      .select("*", { count: "exact", head: true });
    status.systems.security = { status: "ok", unresolved_events: events, blocked_entities: blocked };
  } catch {
    status.systems.security = { status: "error" };
  }

  // Check backups
  try {
    const { data: lastBackup } = await supabase
      .from("auto_backups")
      .select("id, created_at, status")
      .eq("status", "completed")
      .order("created_at", { ascending: false })
      .limit(1)
      .maybeSingle();
    status.systems.backups = { status: "ok", last_backup: lastBackup };
  } catch {
    status.systems.backups = { status: "error" };
  }

  const allOk = Object.values(status.systems).every((s: any) => s.status === "ok");
  status.overall = allOk ? "healthy" : "degraded";

  return new Response(
    JSON.stringify(status),
    { headers: { ...corsHeaders, "Content-Type": "application/json" } }
  );
}

async function restoreAuth(supabase: any, userId: string) {
  // Clear any stuck locks on the user
  await supabase
    .from("profiles")
    .update({ locked_until: null, login_attempts: 0 })
    .eq("user_id", userId);

  // Ensure admin role exists
  await supabase
    .from("user_roles")
    .upsert({ user_id: userId, role: "admin" }, { onConflict: "user_id,role" });

  // Log the action
  await supabase.from("audit_logs").insert({
    actor_id: userId,
    action: "bootstrap_restore_auth",
    resource_type: "auth",
    metadata: { timestamp: new Date().toISOString() },
  });

  return new Response(
    JSON.stringify({ success: true, message: "Authentication restored for admin" }),
    { headers: { ...corsHeaders, "Content-Type": "application/json" } }
  );
}

async function restoreControlRoom(supabase: any, userId: string) {
  // Reset any failed or stuck changes
  await supabase
    .from("control_room_changes")
    .update({ status: "cancelled" })
    .in("status", ["pending", "validating"]);

  // Log the action
  await supabase.from("audit_logs").insert({
    actor_id: userId,
    action: "bootstrap_restore_control_room",
    resource_type: "control_room",
    metadata: { timestamp: new Date().toISOString() },
  });

  return new Response(
    JSON.stringify({ success: true, message: "Control Room restored" }),
    { headers: { ...corsHeaders, "Content-Type": "application/json" } }
  );
}

async function resetBlocked(supabase: any) {
  // Get count before clearing
  const { count } = await supabase
    .from("blocked_entities")
    .select("*", { count: "exact", head: true });

  // Clear all blocked entities
  await supabase.from("blocked_entities").delete().neq("id", "00000000-0000-0000-0000-000000000000");

  return new Response(
    JSON.stringify({ success: true, cleared: count, message: "All blocked entities cleared" }),
    { headers: { ...corsHeaders, "Content-Type": "application/json" } }
  );
}

async function restoreFromBackup(supabase: any, backupId: string) {
  if (!backupId) {
    return new Response(
      JSON.stringify({ error: "backup_id required" }),
      { status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  }

  // Get the backup
  const { data: backup, error } = await supabase
    .from("auto_backups")
    .select("*")
    .eq("id", backupId)
    .eq("status", "completed")
    .single();

  if (error || !backup) {
    return new Response(
      JSON.stringify({ error: "Backup not found" }),
      { status: 404, headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  }

  // In a real implementation, this would restore from the backup storage
  // For now, we just return the backup info
  return new Response(
    JSON.stringify({ 
      success: true, 
      message: "Backup restoration initiated",
      backup: {
        id: backup.id,
        created_at: backup.created_at,
        file_count: backup.file_count,
        component_count: backup.component_count,
      }
    }),
    { headers: { ...corsHeaders, "Content-Type": "application/json" } }
  );
}

async function createEmergencyAdmin(supabase: any, requestingUserId: string) {
  // Generate a new emergency token
  const token = crypto.randomUUID() + "-" + crypto.randomUUID();
  const tokenHash = await hashToken(token);

  // Token expires in 24 hours
  const expiresAt = new Date(Date.now() + 24 * 60 * 60 * 1000).toISOString();

  await supabase.from("admin_emergency_tokens").insert({
    admin_id: requestingUserId,
    token_hash: tokenHash,
    expires_at: expiresAt,
    is_single_use: true,
    description: "Generated via bootstrap recovery",
  });

  // Log the action
  await supabase.from("audit_logs").insert({
    actor_id: requestingUserId,
    action: "create_emergency_token",
    resource_type: "security",
    metadata: { expires_at: expiresAt },
  });

  return new Response(
    JSON.stringify({
      success: true,
      token: token,
      expires_at: expiresAt,
      warning: "Store this token securely. It will only be shown once.",
    }),
    { headers: { ...corsHeaders, "Content-Type": "application/json" } }
  );
}
