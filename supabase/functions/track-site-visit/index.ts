import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

serve(async (req) => {
  // Handle CORS preflight
  if (req.method === "OPTIONS") {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const supabase = createClient(
      Deno.env.get("SUPABASE_URL") ?? "",
      Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") ?? ""
    );

    const { siteName, bytesServed, country, userAgent, timestamp } = await req.json();

    console.log(`Tracking visit: ${siteName}, ${bytesServed} bytes, ${country}`);

    // Look up the site to get user_id
    const { data: project, error: lookupError } = await supabase
      .from("projects")
      .select("id, user_id, site_name")
      .eq("site_name", siteName)
      .single();

    if (lookupError || !project) {
      console.log(`Site not found: ${siteName}`);
      return new Response(JSON.stringify({ success: false, error: "Site not found" }), {
        status: 404,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    // Get current period (month start/end)
    const now = new Date();
    const periodStart = new Date(now.getFullYear(), now.getMonth(), 1).toISOString().split("T")[0];
    const periodEnd = new Date(now.getFullYear(), now.getMonth() + 1, 0).toISOString().split("T")[0];

    // Upsert cloud usage
    const { error: usageError } = await supabase.rpc("upsert_cloud_usage", {
      p_user_id: project.user_id,
      p_period_start: periodStart,
      p_period_end: periodEnd,
      p_bandwidth_bytes: bytesServed || 0,
    });

    if (usageError) {
      console.error("Failed to update cloud usage:", usageError);
      // Try direct upsert as fallback
      const { data: existing } = await supabase
        .from("cloud_usage")
        .select("id, bandwidth_bytes")
        .eq("user_id", project.user_id)
        .eq("period_start", periodStart)
        .single();

      if (existing) {
        await supabase
          .from("cloud_usage")
          .update({ bandwidth_bytes: (existing.bandwidth_bytes || 0) + (bytesServed || 0) })
          .eq("id", existing.id);
      } else {
        await supabase.from("cloud_usage").insert({
          user_id: project.user_id,
          period_start: periodStart,
          period_end: periodEnd,
          bandwidth_bytes: bytesServed || 0,
        });
      }
    }

    // Track individual visit in project_analytics
    await supabase.from("project_analytics").insert({
      project_id: project.id,
      visitor_country: country,
      user_agent: userAgent,
      visited_at: timestamp || new Date().toISOString(),
    });

    return new Response(JSON.stringify({ success: true }), {
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  } catch (error) {
    console.error("Track site visit error:", error);
    const message = error instanceof Error ? error.message : "Unknown error";
    return new Response(JSON.stringify({ error: message }), {
      status: 500,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }
});
