import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

interface BehaviorPattern {
  user_id?: string;
  ip_address?: string;
  pattern_type: string;
  pattern_data: Record<string, unknown>;
  anomaly_score: number;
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
    const { action, data } = body;

    switch (action) {
      case "analyze_behavior": {
        return await analyzeBehavior(supabase, data);
      }
      case "get_threat_stream": {
        return await getThreatStream(supabase);
      }
      case "auto_respond": {
        return await autoRespond(supabase, data);
      }
      default:
        return new Response(
          JSON.stringify({ error: "Invalid action" }),
          { status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" } }
        );
    }
  } catch (error) {
    console.error("Neo Realtime error:", error);
    return new Response(
      JSON.stringify({ error: "Internal error" }),
      { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  }
});

async function analyzeBehavior(supabase: any, data: BehaviorPattern) {
  const { user_id, ip_address, pattern_type, pattern_data } = data;

  // Calculate anomaly score based on pattern
  let anomalyScore = 0;

  // Check login velocity
  if (pattern_type === "login") {
    const oneHourAgo = new Date(Date.now() - 60 * 60 * 1000).toISOString();
    
    const { count: recentAttempts } = await supabase
      .from("user_behavior_patterns")
      .select("*", { count: "exact", head: true })
      .eq("pattern_type", "login")
      .or(`user_id.eq.${user_id},ip_address.eq.${ip_address}`)
      .gte("created_at", oneHourAgo);

    // High velocity = suspicious
    if ((recentAttempts || 0) > 10) {
      anomalyScore = 0.8;
    } else if ((recentAttempts || 0) > 5) {
      anomalyScore = 0.5;
    }
  }

  // Check for impossible travel
  if (pattern_type === "location" && pattern_data.previous_location) {
    const prev = pattern_data.previous_location as { lat: number; lon: number; time: string };
    const curr = pattern_data.current_location as { lat: number; lon: number };
    
    // Simple distance calculation
    const distance = Math.sqrt(
      Math.pow(curr.lat - prev.lat, 2) + Math.pow(curr.lon - prev.lon, 2)
    ) * 111; // Rough km per degree
    
    const timeDiff = (Date.now() - new Date(prev.time).getTime()) / (1000 * 60 * 60); // hours
    const maxPossibleDistance = timeDiff * 900; // Max 900 km/h (airplane speed)
    
    if (distance > maxPossibleDistance) {
      anomalyScore = 0.9; // Impossible travel detected
    }
  }

  // Check action velocity (bot detection)
  if (pattern_type === "velocity") {
    const actionsPerMinute = (pattern_data.actions_count as number) || 0;
    if (actionsPerMinute > 100) {
      anomalyScore = 0.95; // Likely bot
    } else if (actionsPerMinute > 50) {
      anomalyScore = 0.6;
    }
  }

  // Store the pattern
  const { data: inserted, error } = await supabase
    .from("user_behavior_patterns")
    .insert({
      user_id,
      ip_address,
      pattern_type,
      pattern_data,
      anomaly_score: anomalyScore,
      flagged: anomalyScore > 0.7,
    })
    .select()
    .single();

  if (error) throw error;

  // If high anomaly score, create security event
  if (anomalyScore > 0.7) {
    await supabase.from("security_events").insert({
      event_type: "anomaly",
      severity: anomalyScore > 0.9 ? "critical" : "high",
      user_id,
      source_ip: ip_address,
      details: {
        pattern_type,
        anomaly_score: anomalyScore,
        pattern_data,
      },
      grok_analysis: `Anomaly detected: ${pattern_type} with score ${anomalyScore.toFixed(2)}`,
    });

    // Auto-block if critical
    if (anomalyScore > 0.9 && ip_address) {
      await supabase.from("blocked_entities").upsert({
        entity_type: "ip",
        entity_value: ip_address,
        reason: `Auto-blocked: High anomaly score (${anomalyScore.toFixed(2)}) for ${pattern_type}`,
        blocked_by: "neo_realtime",
        expires_at: new Date(Date.now() + 24 * 60 * 60 * 1000).toISOString(), // 24h block
      });
    }
  }

  return new Response(
    JSON.stringify({
      success: true,
      pattern: inserted,
      anomalyScore,
      flagged: anomalyScore > 0.7,
      action: anomalyScore > 0.9 ? "blocked" : anomalyScore > 0.7 ? "flagged" : "none",
    }),
    { headers: { ...corsHeaders, "Content-Type": "application/json" } }
  );
}

async function getThreatStream(supabase: any) {
  const oneHourAgo = new Date(Date.now() - 60 * 60 * 1000).toISOString();

  // Get recent security events
  const { data: events } = await supabase
    .from("security_events")
    .select("*")
    .gte("created_at", oneHourAgo)
    .order("created_at", { ascending: false })
    .limit(20);

  // Get flagged behavior patterns
  const { data: flaggedPatterns } = await supabase
    .from("user_behavior_patterns")
    .select("*")
    .eq("flagged", true)
    .gte("created_at", oneHourAgo)
    .order("anomaly_score", { ascending: false })
    .limit(10);

  // Get blocked entities
  const { data: blocked } = await supabase
    .from("blocked_entities")
    .select("*")
    .or(`expires_at.is.null,expires_at.gt.${new Date().toISOString()}`);

  // Calculate threat level
  const criticalCount = (events || []).filter((e: any) => e.severity === "critical").length;
  const highCount = (events || []).filter((e: any) => e.severity === "high").length;
  
  let threatLevel: "low" | "medium" | "high" | "critical" = "low";
  if (criticalCount > 0) threatLevel = "critical";
  else if (highCount > 2) threatLevel = "high";
  else if (highCount > 0 || (flaggedPatterns || []).length > 3) threatLevel = "medium";

  return new Response(
    JSON.stringify({
      threatLevel,
      stats: {
        eventsLastHour: (events || []).length,
        flaggedPatterns: (flaggedPatterns || []).length,
        activeBlocks: (blocked || []).length,
        criticalEvents: criticalCount,
        highEvents: highCount,
      },
      recentEvents: events || [],
      flaggedPatterns: flaggedPatterns || [],
      blockedEntities: blocked || [],
    }),
    { headers: { ...corsHeaders, "Content-Type": "application/json" } }
  );
}

async function autoRespond(supabase: any, data: { event_id: string; action: "block" | "flag" | "dismiss" }) {
  const { event_id, action } = data;

  // Get the event
  const { data: event, error } = await supabase
    .from("security_events")
    .select("*")
    .eq("id", event_id)
    .single();

  if (error || !event) {
    return new Response(
      JSON.stringify({ error: "Event not found" }),
      { status: 404, headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  }

  if (action === "block" && event.source_ip) {
    // Block the IP
    await supabase.from("blocked_entities").upsert({
      entity_type: "ip",
      entity_value: event.source_ip,
      reason: `Blocked in response to event: ${event.event_type}`,
      blocked_by: "neo_auto_response",
      expires_at: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString(), // 7 day block
    });
  }

  if (action === "block" && event.user_id) {
    // Block the user
    await supabase.from("blocked_entities").upsert({
      entity_type: "user",
      entity_value: event.user_id,
      reason: `Blocked in response to event: ${event.event_type}`,
      blocked_by: "neo_auto_response",
    });
  }

  // Mark event as resolved
  await supabase
    .from("security_events")
    .update({
      resolved: true,
      resolved_at: new Date().toISOString(),
      resolved_by: "neo_auto_response",
    })
    .eq("id", event_id);

  return new Response(
    JSON.stringify({
      success: true,
      action,
      event_id,
    }),
    { headers: { ...corsHeaders, "Content-Type": "application/json" } }
  );
}
