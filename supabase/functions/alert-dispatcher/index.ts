import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

interface AlertPayload {
  type: "security" | "deployment" | "backup" | "health" | "prediction";
  severity: "info" | "warning" | "error" | "critical";
  title: string;
  message: string;
  data?: Record<string, unknown>;
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const supabaseUrl = Deno.env.get("SUPABASE_URL")!;
    const supabaseServiceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
    const supabase = createClient(supabaseUrl, supabaseServiceKey);

    const body = await req.json();
    const { action, alert, webhook_id } = body;

    switch (action) {
      case "send": {
        return await sendAlert(supabase, alert as AlertPayload);
      }
      case "configure_webhook": {
        return await configureWebhook(supabase, body.config);
      }
      case "list_webhooks": {
        return await listWebhooks(supabase);
      }
      case "test_webhook": {
        return await testWebhook(supabase, webhook_id);
      }
      case "delete_webhook": {
        return await deleteWebhook(supabase, webhook_id);
      }
      default:
        return new Response(
          JSON.stringify({ error: "Invalid action" }),
          { status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" } }
        );
    }
  } catch (error) {
    console.error("Alert Dispatcher error:", error);
    return new Response(
      JSON.stringify({ error: "Dispatch failed" }),
      { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  }
});

async function sendAlert(supabase: any, alert: AlertPayload) {
  // Get all active webhooks for this event type
  const { data: webhooks } = await supabase
    .from("webhook_configs")
    .select("*")
    .eq("is_active", true)
    .contains("events", [alert.type]);

  const results: Array<{ webhook: string; success: boolean; error?: string }> = [];

  for (const webhook of webhooks || []) {
    try {
      const payload = {
        type: alert.type,
        severity: alert.severity,
        title: alert.title,
        message: alert.message,
        data: alert.data,
        timestamp: new Date().toISOString(),
        source: "VisionaryDev",
      };

      // Determine the format based on webhook URL
      let body: string;
      const headers: Record<string, string> = { "Content-Type": "application/json" };

      if (webhook.url.includes("discord.com")) {
        // Discord webhook format
        body = JSON.stringify({
          embeds: [{
            title: `${getSeverityEmoji(alert.severity)} ${alert.title}`,
            description: alert.message,
            color: getSeverityColor(alert.severity),
            fields: alert.data ? Object.entries(alert.data).map(([k, v]) => ({
              name: k,
              value: String(v),
              inline: true,
            })) : [],
            timestamp: new Date().toISOString(),
            footer: { text: "VisionaryDev Alert System" },
          }],
        });
      } else if (webhook.url.includes("slack.com")) {
        // Slack webhook format
        body = JSON.stringify({
          blocks: [
            {
              type: "header",
              text: { type: "plain_text", text: `${getSeverityEmoji(alert.severity)} ${alert.title}` },
            },
            {
              type: "section",
              text: { type: "mrkdwn", text: alert.message },
            },
            ...(alert.data ? [{
              type: "section",
              fields: Object.entries(alert.data).map(([k, v]) => ({
                type: "mrkdwn",
                text: `*${k}:*\n${String(v)}`,
              })),
            }] : []),
            {
              type: "context",
              elements: [{ type: "mrkdwn", text: `Severity: ${alert.severity} | Type: ${alert.type}` }],
            },
          ],
        });
      } else {
        // Generic webhook format
        body = JSON.stringify(payload);
        
        // Add secret if configured
        if (webhook.secret_hash) {
          const signature = await signPayload(body, webhook.secret_hash);
          headers["X-Webhook-Signature"] = signature;
        }
      }

      const response = await fetch(webhook.url, {
        method: "POST",
        headers,
        body,
      });

      if (!response.ok) {
        throw new Error(`HTTP ${response.status}: ${await response.text()}`);
      }

      // Update last triggered
      await supabase
        .from("webhook_configs")
        .update({ last_triggered_at: new Date().toISOString(), failure_count: 0 })
        .eq("id", webhook.id);

      results.push({ webhook: webhook.name, success: true });
    } catch (err) {
      // Increment failure count
      await supabase
        .from("webhook_configs")
        .update({ failure_count: (webhook.failure_count || 0) + 1 })
        .eq("id", webhook.id);

      results.push({ 
        webhook: webhook.name, 
        success: false, 
        error: err instanceof Error ? err.message : "Unknown error" 
      });
    }
  }

  return new Response(
    JSON.stringify({ 
      success: true, 
      dispatched: results.filter(r => r.success).length,
      failed: results.filter(r => !r.success).length,
      results,
    }),
    { headers: { ...corsHeaders, "Content-Type": "application/json" } }
  );
}

async function configureWebhook(supabase: any, config: {
  name: string;
  url: string;
  events: string[];
  secret?: string;
}) {
  const { name, url, events, secret } = config;

  if (!name || !url || !events?.length) {
    return new Response(
      JSON.stringify({ error: "name, url, and events are required" }),
      { status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  }

  let secretHash = null;
  if (secret) {
    const encoder = new TextEncoder();
    const data = encoder.encode(secret);
    const hashBuffer = await crypto.subtle.digest("SHA-256", data);
    const hashArray = Array.from(new Uint8Array(hashBuffer));
    secretHash = hashArray.map(b => b.toString(16).padStart(2, "0")).join("");
  }

  const { data, error } = await supabase
    .from("webhook_configs")
    .insert({
      name,
      url,
      events,
      secret_hash: secretHash,
      is_active: true,
    })
    .select()
    .single();

  if (error) throw error;

  return new Response(
    JSON.stringify({ success: true, webhook: data }),
    { headers: { ...corsHeaders, "Content-Type": "application/json" } }
  );
}

async function listWebhooks(supabase: any) {
  const { data, error } = await supabase
    .from("webhook_configs")
    .select("id, name, url, events, is_active, last_triggered_at, failure_count")
    .order("created_at", { ascending: false });

  if (error) throw error;

  return new Response(
    JSON.stringify({ webhooks: data || [] }),
    { headers: { ...corsHeaders, "Content-Type": "application/json" } }
  );
}

async function testWebhook(supabase: any, webhookId: string) {
  const { data: webhook, error } = await supabase
    .from("webhook_configs")
    .select("*")
    .eq("id", webhookId)
    .single();

  if (error || !webhook) {
    return new Response(
      JSON.stringify({ error: "Webhook not found" }),
      { status: 404, headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  }

  // Send test alert
  const testAlert: AlertPayload = {
    type: "health",
    severity: "info",
    title: "Test Alert",
    message: "This is a test alert from VisionaryDev to verify webhook configuration.",
    data: { webhook_id: webhookId, test: true },
  };

  return await sendAlert(supabase, testAlert);
}

async function deleteWebhook(supabase: any, webhookId: string) {
  const { error } = await supabase
    .from("webhook_configs")
    .delete()
    .eq("id", webhookId);

  if (error) throw error;

  return new Response(
    JSON.stringify({ success: true }),
    { headers: { ...corsHeaders, "Content-Type": "application/json" } }
  );
}

function getSeverityEmoji(severity: string): string {
  switch (severity) {
    case "critical": return "🔴";
    case "error": return "🟠";
    case "warning": return "🟡";
    default: return "🟢";
  }
}

function getSeverityColor(severity: string): number {
  switch (severity) {
    case "critical": return 0xFF0000;
    case "error": return 0xFF6600;
    case "warning": return 0xFFCC00;
    default: return 0x00FF00;
  }
}

async function signPayload(payload: string, secretHash: string): Promise<string> {
  const encoder = new TextEncoder();
  const key = await crypto.subtle.importKey(
    "raw",
    encoder.encode(secretHash),
    { name: "HMAC", hash: "SHA-256" },
    false,
    ["sign"]
  );
  const signature = await crypto.subtle.sign("HMAC", key, encoder.encode(payload));
  const hashArray = Array.from(new Uint8Array(signature));
  return hashArray.map(b => b.toString(16).padStart(2, "0")).join("");
}
