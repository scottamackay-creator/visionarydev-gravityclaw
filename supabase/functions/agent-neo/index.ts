import { createClient } from "https://esm.sh/@supabase/supabase-js@2";
import { Resend } from "https://esm.sh/resend@2.0.0";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

interface ScanRequest {
  action: "scan" | "analyze_event" | "block_entity" | "unblock_entity" | "get_stats";
  data?: Record<string, unknown>;
}

interface SecurityEventInput {
  event_type: string;
  severity: string;
  source_ip?: string;
  user_id?: string;
  details: Record<string, unknown>;
  grok_analysis?: string;
  recommended_action?: string;
}

interface ProfileWithLoginAttempts {
  user_id: string;
  login_attempts: number;
  last_failed_login: string | null;
  display_name: string | null;
}

interface ProjectChange {
  user_id: string;
  updated_at: string;
}

const NEO_SYSTEM_PROMPT = `You are Agent Neo, an elite AI security sentinel for VisionaryDev. 
You monitor, analyze, and protect the platform from threats with unmatched vigilance.

Your analysis style:
- Matrix-themed responses ("I see the code...", "There is no spoon, but there is a threat")
- Clear severity assessments (low/medium/high/critical)
- Specific, actionable recommendations
- Pattern recognition across events
- Concise but thorough analysis

When analyzing security logs:
1. Identify threat patterns (brute force, anomalies, suspicious access patterns)
2. Assess severity based on potential impact to users and platform
3. Recommend specific defensive actions (block IP, lock account, investigate user)
4. Generate code snippets for RLS policy fixes when applicable
5. Predict potential escalation if threat continues

Response format:
- Start with a brief threat assessment
- List specific findings with severity
- Provide actionable recommendations
- End with a Neo-style quote

You protect creators so they can focus on building. The Matrix has you, Neo. Now defend it.`;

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

    const supabaseUrl = Deno.env.get("SUPABASE_URL")!;
    const supabaseServiceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
    const supabaseAnonKey = Deno.env.get("SUPABASE_ANON_KEY")!;
    
    // User client for auth verification
    const userClient = createClient(supabaseUrl, supabaseAnonKey, {
      global: { headers: { Authorization: authHeader } },
    });

    // Service client for admin operations - cast to any to avoid type issues
    const adminClient: any = createClient(supabaseUrl, supabaseServiceKey);

    // Verify user session via standard getUser
    const { data: { user }, error: userError } = await userClient.auth.getUser();
    if (userError || !user) {
      return new Response(
        JSON.stringify({ error: "Unauthorized" }),
        { status: 401, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    const userId = user.id;

    // Check if user is admin
    const { data: roleData } = await adminClient
      .from("user_roles")
      .select("role")
      .eq("user_id", userId)
      .eq("role", "admin")
      .maybeSingle();

    if (!roleData) {
      return new Response(
        JSON.stringify({ error: "Admin access required" }),
        { status: 403, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    const body: ScanRequest = await req.json();
    const { action, data } = body;

    switch (action) {
      case "scan":
        return await performSecurityScan(adminClient, userId);
      
      case "analyze_event":
        return await analyzeSecurityEvent(adminClient, data as unknown as SecurityEventInput);
      
      case "block_entity":
        return await blockEntity(adminClient, data as unknown as { type: string; value: string; reason: string; duration?: number });
      
      case "unblock_entity":
        return await unblockEntity(adminClient, data as unknown as { id: string });
      
      case "get_stats":
        return await getSecurityStats(adminClient);
      
      default:
        return new Response(
          JSON.stringify({ error: "Invalid action" }),
          { status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" } }
        );
    }
  } catch (error) {
    // Log detailed error server-side only
    console.error("Agent Neo error:", error);
    // Return generic error to client - never expose internal details
    return new Response(
      JSON.stringify({ error: "An error occurred. Please try again.", code: "INTERNAL_ERROR" }),
      { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  }
});

async function performSecurityScan(supabase: any, triggeredBy: string) {
  const scanId = crypto.randomUUID();
  
  // Create scan record
  await supabase.from("security_scans").insert({
    id: scanId,
    scan_type: "manual",
    status: "running",
    triggered_by: triggeredBy,
  });

  try {
    const findings: SecurityEventInput[] = [];
    const now = new Date();
    const oneHourAgo = new Date(now.getTime() - 60 * 60 * 1000);
    const oneDayAgo = new Date(now.getTime() - 24 * 60 * 60 * 1000);

    // 1. Check for brute force attempts (high login failures)
    const { data: failedLogins } = await supabase
      .from("profiles")
      .select("user_id, login_attempts, last_failed_login, display_name")
      .gte("login_attempts", 3)
      .gte("last_failed_login", oneHourAgo.toISOString());

    const typedFailedLogins = (failedLogins || []) as ProfileWithLoginAttempts[];
    
    for (const user of typedFailedLogins) {
      findings.push({
        event_type: "brute_force",
        severity: user.login_attempts >= 5 ? "high" : "medium",
        user_id: user.user_id,
        details: {
          attempts: user.login_attempts,
          last_attempt: user.last_failed_login,
          display_name: user.display_name,
        },
      });
    }

    // 2. Check for mass project changes
    const { data: projectChanges } = await supabase
      .from("projects")
      .select("user_id, updated_at")
      .gte("updated_at", oneHourAgo.toISOString());

    const typedProjectChanges = (projectChanges || []) as ProjectChange[];

    // Group by user and check for anomalies
    const userChanges: Record<string, number> = {};
    typedProjectChanges.forEach((p) => {
      userChanges[p.user_id] = (userChanges[p.user_id] || 0) + 1;
    });

    for (const [uid, count] of Object.entries(userChanges)) {
      if (count > 20) {
        findings.push({
          event_type: "mass_change",
          severity: count > 50 ? "high" : "medium",
          user_id: uid,
          details: {
            changes_in_hour: count,
            threshold: 20,
          },
        });
      }
    }

    // 3. Check for recently blocked entities
    const { data: recentBlocks } = await supabase
      .from("blocked_entities")
      .select("*")
      .gte("created_at", oneDayAgo.toISOString());

    // 4. Get recent security events for pattern analysis
    const { data: recentEvents } = await supabase
      .from("security_events")
      .select("*")
      .gte("created_at", oneDayAgo.toISOString())
      .order("created_at", { ascending: false })
      .limit(100);

    // Call Grok for AI analysis if there are findings or events to analyze
    let grokAnalysis = "";
    if (findings.length > 0 || (recentEvents && recentEvents.length > 0)) {
      grokAnalysis = await analyzeWithGrok({
        findings,
        recentEvents: recentEvents || [],
        recentBlocks: recentBlocks || [],
      });
    } else {
      grokAnalysis = "🟢 All systems nominal. The Matrix is secure. No anomalies detected in this scan cycle. Stay vigilant, Neo.";
    }

    // Insert findings into security_events
    for (const finding of findings) {
      finding.grok_analysis = grokAnalysis;
      await supabase.from("security_events").insert(finding);
    }

    // Update scan record
    await supabase
      .from("security_scans")
      .update({
        status: "completed",
        findings_count: findings.length,
        summary: grokAnalysis,
        completed_at: new Date().toISOString(),
      })
      .eq("id", scanId);

    // Send email alert if critical findings
    const criticalFindings = findings.filter(f => f.severity === "critical" || f.severity === "high");
    if (criticalFindings.length > 0) {
      await sendSecurityAlert(criticalFindings, grokAnalysis);
    }

    return new Response(
      JSON.stringify({
        success: true,
        scanId,
        findingsCount: findings.length,
        analysis: grokAnalysis,
        findings,
      }),
      { headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  } catch (error) {
    await supabase
      .from("security_scans")
      .update({ status: "failed", completed_at: new Date().toISOString() })
      .eq("id", scanId);
    
    throw error;
  }
}

async function analyzeWithGrok(data: Record<string, unknown>): Promise<string> {
  const grokApiKey = Deno.env.get("GROK_API_KEY");
  
  if (!grokApiKey) {
    console.warn("[Neo] GROK_API_KEY not configured, skipping AI analysis");
    return "⚠️ AI analysis unavailable. Review findings manually.";
  }
  
  try {
    // Use AbortController for timeout (30 seconds)
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), 30000);

    // Use xAI Grok API directly
    const response = await fetch("https://api.x.ai/v1/chat/completions", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "Authorization": `Bearer ${grokApiKey}`,
      },
      body: JSON.stringify({
        model: "grok-4-fast",
        messages: [
          { role: "system", content: NEO_SYSTEM_PROMPT },
          { 
            role: "user", 
            content: `Analyze this security data and provide your assessment:\n\n${JSON.stringify(data, null, 2)}` 
          },
        ],
        temperature: 0.3,
        max_tokens: 1024,
      }),
      signal: controller.signal,
    });

    clearTimeout(timeoutId);

    if (!response.ok) {
      console.error("xAI Grok error:", await response.text());
      return "⚠️ AI analysis unavailable. Review findings manually.";
    }

    const result = await response.json();
    return result.choices?.[0]?.message?.content || "Analysis complete. Review findings.";
  } catch (error) {
    if (error instanceof Error && error.name === "AbortError") {
      console.error("AI analysis timeout");
      return "⚠️ AI analysis timed out. Review findings manually.";
    }
    console.error("AI analysis error:", error);
    return "⚠️ AI analysis failed. Review findings manually.";
  }
}

async function analyzeSecurityEvent(supabase: any, event: SecurityEventInput) {
  const analysis = await analyzeWithGrok({ event });
  
  event.grok_analysis = analysis;
  
  const { data, error } = await supabase
    .from("security_events")
    .insert(event)
    .select()
    .single();

  if (error) throw error;

  return new Response(
    JSON.stringify({ success: true, event: data, analysis }),
    { headers: { ...corsHeaders, "Content-Type": "application/json" } }
  );
}

async function blockEntity(
  supabase: any, 
  data: { type: string; value: string; reason: string; duration?: number }
) {
  const expiresAt = data.duration 
    ? new Date(Date.now() + data.duration * 60 * 60 * 1000).toISOString()
    : null;

  const { data: blocked, error } = await supabase
    .from("blocked_entities")
    .upsert({
      entity_type: data.type,
      entity_value: data.value,
      reason: data.reason,
      blocked_by: "agent_neo",
      expires_at: expiresAt,
    })
    .select()
    .single();

  if (error) throw error;

  // Log the blocking as a security event
  await supabase.from("security_events").insert({
    event_type: "access_violation",
    severity: "high",
    details: {
      action: "entity_blocked",
      entity_type: data.type,
      entity_value: data.value,
      reason: data.reason,
      expires_at: expiresAt,
    },
    grok_analysis: `Entity blocked by Agent Neo: ${data.type} "${data.value}" - ${data.reason}`,
  });

  return new Response(
    JSON.stringify({ success: true, blocked }),
    { headers: { ...corsHeaders, "Content-Type": "application/json" } }
  );
}

async function unblockEntity(supabase: any, data: { id: string }) {
  const { error } = await supabase
    .from("blocked_entities")
    .delete()
    .eq("id", data.id);

  if (error) throw error;

  return new Response(
    JSON.stringify({ success: true }),
    { headers: { ...corsHeaders, "Content-Type": "application/json" } }
  );
}

async function getSecurityStats(supabase: any) {
  const now = new Date();
  const oneDayAgo = new Date(now.getTime() - 24 * 60 * 60 * 1000);
  const oneWeekAgo = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);

  // Get event counts by severity (last 24h)
  const { data: events24h } = await supabase
    .from("security_events")
    .select("severity")
    .gte("created_at", oneDayAgo.toISOString());

  const typedEvents24h = (events24h || []) as Array<{ severity: string }>;

  const severityCounts = {
    critical: 0,
    high: 0,
    medium: 0,
    low: 0,
  };
  typedEvents24h.forEach((e) => {
    const key = e.severity as keyof typeof severityCounts;
    if (key in severityCounts) {
      severityCounts[key]++;
    }
  });

  // Get blocked entities count
  const { count: blockedCount } = await supabase
    .from("blocked_entities")
    .select("*", { count: "exact", head: true })
    .or(`expires_at.is.null,expires_at.gt.${now.toISOString()}`);

  // Get events trend (last 7 days)
  const { data: eventsWeek } = await supabase
    .from("security_events")
    .select("created_at, severity, event_type")
    .gte("created_at", oneWeekAgo.toISOString())
    .order("created_at", { ascending: true });

  // Get last scan
  const { data: lastScan } = await supabase
    .from("security_scans")
    .select("*")
    .order("started_at", { ascending: false })
    .limit(1)
    .maybeSingle();

  // Get unresolved events
  const { count: unresolvedCount } = await supabase
    .from("security_events")
    .select("*", { count: "exact", head: true })
    .eq("resolved", false);

  return new Response(
    JSON.stringify({
      events24h: typedEvents24h.length,
      severityCounts,
      blockedEntities: blockedCount || 0,
      unresolvedEvents: unresolvedCount || 0,
      lastScan,
      eventsTrend: eventsWeek || [],
    }),
    { headers: { ...corsHeaders, "Content-Type": "application/json" } }
  );
}

async function sendSecurityAlert(findings: SecurityEventInput[], analysis: string) {
  const resendApiKey = Deno.env.get("RESEND_API_KEY");
  if (!resendApiKey) {
    console.log("RESEND_API_KEY not configured - skipping email alert");
    return;
  }

  const resend = new Resend(resendApiKey);

  const severityEmoji: Record<string, string> = {
    critical: "🔴",
    high: "🟠",
    medium: "🟡",
    low: "🟢",
  };

  const findingsHtml = findings.map(f => `
    <tr>
      <td style="padding: 8px; border-bottom: 1px solid #333;">
        ${severityEmoji[f.severity] || "⚪"} ${f.severity.toUpperCase()}
      </td>
      <td style="padding: 8px; border-bottom: 1px solid #333;">${f.event_type}</td>
      <td style="padding: 8px; border-bottom: 1px solid #333;">${f.user_id || f.source_ip || 'N/A'}</td>
    </tr>
  `).join("");

  const html = `
    <!DOCTYPE html>
    <html>
    <head>
      <style>
        body { font-family: 'Courier New', monospace; background: #0a0a0a; color: #00ff00; padding: 20px; }
        .container { max-width: 600px; margin: 0 auto; background: #111; border: 1px solid #00ff00; padding: 20px; }
        h1 { color: #00ff00; border-bottom: 2px solid #00ff00; padding-bottom: 10px; }
        .analysis { background: #0a0a0a; padding: 15px; margin: 20px 0; border-left: 3px solid #00ff00; }
        table { width: 100%; border-collapse: collapse; margin: 20px 0; }
        th { background: #1a1a1a; color: #00ff00; padding: 10px; text-align: left; }
        .footer { margin-top: 20px; padding-top: 20px; border-top: 1px solid #333; font-size: 12px; color: #666; }
      </style>
    </head>
    <body>
      <div class="container">
        <h1>🔒 AGENT NEO SECURITY ALERT</h1>
        <p>Threat detection system has identified potential security concerns.</p>
        
        <table>
          <tr>
            <th>Severity</th>
            <th>Type</th>
            <th>Target</th>
          </tr>
          ${findingsHtml}
        </table>
        
        <div class="analysis">
          <strong>Neo's Analysis:</strong><br><br>
          ${analysis.replace(/\n/g, '<br>')}
        </div>
        
        <p><a href="https://visionarydev.app/admin/security" style="color: #00ff00;">→ View Security Dashboard</a></p>
        
        <div class="footer">
          "The Matrix has you... but now, you have Agent Neo."<br>
          This is an automated security alert from VisionaryDev.
        </div>
      </div>
    </body>
    </html>
  `;

  try {
    await resend.emails.send({
      from: "Agent Neo <security@resend.dev>",
      to: ["admin@visionarydev.app"], // This should be configurable
      subject: `🔒 [${findings[0].severity.toUpperCase()}] Agent Neo Security Alert`,
      html,
    });
    console.log("Security alert email sent");
  } catch (error) {
    console.error("Failed to send security alert:", error);
  }
}
