import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

interface Prediction {
  prediction_type: string;
  severity: string;
  title: string;
  description: string;
  predicted_at: string;
  confidence_score: number;
  ai_recommendation: string;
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
    const { action } = body;

    switch (action) {
      case "analyze": {
        return await analyzeAndPredict(supabase);
      }
      case "get_predictions": {
        return await getPredictions(supabase);
      }
      case "resolve_prediction": {
        return await resolvePrediction(supabase, body.prediction_id);
      }
      default:
        return new Response(
          JSON.stringify({ error: "Invalid action" }),
          { status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" } }
        );
    }
  } catch (error) {
    console.error("Health Predictor error:", error);
    return new Response(
      JSON.stringify({ error: "Prediction failed" }),
      { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  }
});

async function analyzeAndPredict(supabase: any) {
  const predictions: Prediction[] = [];
  const now = new Date();

  // 1. Analyze security event patterns
  const { data: securityEvents } = await supabase
    .from("security_events")
    .select("event_type, severity, created_at")
    .gte("created_at", new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000).toISOString());

  if (securityEvents && securityEvents.length > 0) {
    // Check for escalating patterns
    const recentEvents = securityEvents.filter(
      (e: any) => new Date(e.created_at) > new Date(now.getTime() - 24 * 60 * 60 * 1000)
    );
    const olderEvents = securityEvents.filter(
      (e: any) => new Date(e.created_at) <= new Date(now.getTime() - 24 * 60 * 60 * 1000)
    );

    const recentRate = recentEvents.length;
    const olderDailyRate = olderEvents.length / 6; // 6 days

    if (recentRate > olderDailyRate * 2) {
      predictions.push({
        prediction_type: "security",
        severity: "high",
        title: "Security Event Escalation Detected",
        description: `Security events have increased ${((recentRate / olderDailyRate) * 100 - 100).toFixed(0)}% in the last 24 hours compared to the weekly average.`,
        predicted_at: new Date(now.getTime() + 24 * 60 * 60 * 1000).toISOString(),
        confidence_score: 0.75,
        ai_recommendation: "Review recent security events and consider tightening access controls. Run a full security scan.",
      });
    }
  }

  // 2. Analyze healing action patterns
  const { data: healingActions } = await supabase
    .from("healing_actions")
    .select("action_type, target, status, created_at")
    .gte("created_at", new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000).toISOString());

  if (healingActions && healingActions.length > 10) {
    // Too many healing actions might indicate a systemic issue
    const failedActions = healingActions.filter((a: any) => a.status === "failed");
    if (failedActions.length > 3) {
      predictions.push({
        prediction_type: "reliability",
        severity: "medium",
        title: "Recurring System Issues Detected",
        description: `${failedActions.length} healing actions have failed in the past week, suggesting potential systemic problems.`,
        predicted_at: new Date(now.getTime() + 48 * 60 * 60 * 1000).toISOString(),
        confidence_score: 0.65,
        ai_recommendation: "Investigate the root cause of repeated failures. Consider manual intervention or code review.",
      });
    }
  }

  // 3. Analyze change velocity
  const { data: changes } = await supabase
    .from("control_room_changes")
    .select("status, created_at")
    .gte("created_at", new Date(now.getTime() - 24 * 60 * 60 * 1000).toISOString());

  if (changes && changes.length > 20) {
    predictions.push({
      prediction_type: "performance",
      severity: "low",
      title: "High Change Velocity",
      description: `${changes.length} changes in the last 24 hours. High change velocity may introduce instability.`,
      predicted_at: new Date(now.getTime() + 12 * 60 * 60 * 1000).toISOString(),
      confidence_score: 0.55,
      ai_recommendation: "Consider slowing down changes and running more thorough testing. Ensure backups are current.",
    });
  }

  // 4. Check for stale backups
  const { data: lastBackup } = await supabase
    .from("auto_backups")
    .select("created_at")
    .eq("status", "completed")
    .order("created_at", { ascending: false })
    .limit(1)
    .maybeSingle();

  if (!lastBackup || new Date(lastBackup.created_at) < new Date(now.getTime() - 24 * 60 * 60 * 1000)) {
    predictions.push({
      prediction_type: "reliability",
      severity: "medium",
      title: "Backup Outdated",
      description: lastBackup
        ? `Last backup is over 24 hours old (${new Date(lastBackup.created_at).toISOString()})`
        : "No backups found in the system",
      predicted_at: now.toISOString(),
      confidence_score: 0.95,
      ai_recommendation: "Create a manual backup immediately or ensure automatic backups are configured.",
    });
  }

  // 5. Analyze blocked entity patterns
  const { data: blockedEntities } = await supabase
    .from("blocked_entities")
    .select("entity_type, created_at")
    .gte("created_at", new Date(now.getTime() - 24 * 60 * 60 * 1000).toISOString());

  if (blockedEntities && blockedEntities.length > 5) {
    predictions.push({
      prediction_type: "security",
      severity: "medium",
      title: "Increased Blocking Activity",
      description: `${blockedEntities.length} entities blocked in the last 24 hours. This may indicate an ongoing attack.`,
      predicted_at: new Date(now.getTime() + 6 * 60 * 60 * 1000).toISOString(),
      confidence_score: 0.7,
      ai_recommendation: "Monitor traffic patterns closely. Consider enabling additional security measures or rate limiting.",
    });
  }

  // Store predictions
  for (const prediction of predictions) {
    // Check if similar prediction already exists
    const { data: existing } = await supabase
      .from("health_predictions")
      .select("id")
      .eq("prediction_type", prediction.prediction_type)
      .eq("title", prediction.title)
      .eq("resolved", false)
      .maybeSingle();

    if (!existing) {
      await supabase.from("health_predictions").insert(prediction);
    }
  }

  return new Response(
    JSON.stringify({
      success: true,
      predictions_created: predictions.length,
      predictions,
    }),
    { headers: { ...corsHeaders, "Content-Type": "application/json" } }
  );
}

async function getPredictions(supabase: any) {
  const { data, error } = await supabase
    .from("health_predictions")
    .select("*")
    .eq("resolved", false)
    .order("confidence_score", { ascending: false });

  if (error) throw error;

  return new Response(
    JSON.stringify({ predictions: data || [] }),
    { headers: { ...corsHeaders, "Content-Type": "application/json" } }
  );
}

async function resolvePrediction(supabase: any, predictionId: string) {
  if (!predictionId) {
    return new Response(
      JSON.stringify({ error: "prediction_id required" }),
      { status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  }

  const { error } = await supabase
    .from("health_predictions")
    .update({ resolved: true, resolved_at: new Date().toISOString() })
    .eq("id", predictionId);

  if (error) throw error;

  return new Response(
    JSON.stringify({ success: true }),
    { headers: { ...corsHeaders, "Content-Type": "application/json" } }
  );
}
