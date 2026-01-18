import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

/**
 * Daily cron job to log Cloudflare usage to the database
 * Scheduled to run at midnight UTC via pg_cron
 */

async function fetchCloudflareUsage() {
  const accountId = Deno.env.get("CLOUDFLARE_ACCOUNT_ID");
  const apiToken = Deno.env.get("CLOUDFLARE_API_TOKEN");
  const bucketName = Deno.env.get("CLOUDFLARE_R2_BUCKET_NAME");

  if (!accountId || !apiToken) {
    throw new Error("Cloudflare credentials not configured");
  }

  // Fetch R2 usage from Cloudflare API
  const r2Response = await fetch(
    `https://api.cloudflare.com/client/v4/accounts/${accountId}/r2/buckets/${bucketName}`,
    {
      headers: { "Authorization": `Bearer ${apiToken}` },
    }
  );

  let r2Data = { storageBytes: 0, objectCount: 0 };
  if (r2Response.ok) {
    const data = await r2Response.json();
    // Note: Cloudflare doesn't provide direct storage stats via this endpoint
    // We'd need to track this ourselves or use the GraphQL analytics API
  }

  // Fetch Images stats
  const imagesResponse = await fetch(
    `https://api.cloudflare.com/client/v4/accounts/${accountId}/images/v1/stats`,
    {
      headers: { "Authorization": `Bearer ${apiToken}` },
    }
  );

  let imagesData = { stored: 0, delivered: 0, transforms: 0 };
  if (imagesResponse.ok) {
    const data = await imagesResponse.json();
    imagesData = {
      stored: data?.result?.count?.current || 0,
      delivered: 0,
      transforms: 0,
    };
  }

  return { r2: r2Data, images: imagesData };
}

function calculateEstimatedCost(usage: { 
  r2: { storageBytes: number; objectCount: number };
  images: { stored: number; delivered: number; transforms: number };
}): number {
  const r2StorageGB = usage.r2.storageBytes / (1024 * 1024 * 1024);
  const r2Cost = r2StorageGB * 0.015; // $0.015/GB
  const imagesCost = (usage.images.stored / 100000) * 5; // $5 per 100K
  
  return Math.round((r2Cost + imagesCost) * 10000) / 10000;
}

serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const supabase = createClient(
      Deno.env.get("SUPABASE_URL") ?? "",
      Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") ?? ""
    );

    console.log("Fetching Cloudflare usage...");
    const usage = await fetchCloudflareUsage();
    const estimatedCost = calculateEstimatedCost(usage);

    const now = new Date();
    const periodStart = new Date(now.getFullYear(), now.getMonth(), 1);
    const periodEnd = new Date(now.getFullYear(), now.getMonth() + 1, 0);

    // Insert usage record
    const { error } = await supabase.from("cloudflare_usage_history").insert({
      period_start: periodStart.toISOString().split("T")[0],
      period_end: periodEnd.toISOString().split("T")[0],
      r2_storage_bytes: usage.r2.storageBytes,
      r2_object_count: usage.r2.objectCount,
      r2_bandwidth_bytes: 0, // R2 egress is free
      r2_operations_read: 0,
      r2_operations_write: 0,
      images_stored: usage.images.stored,
      images_delivered: usage.images.delivered,
      images_transforms: usage.images.transforms,
      estimated_cost_usd: estimatedCost,
    });

    if (error) {
      console.error("Failed to log usage:", error);
      throw error;
    }

    console.log("Cloudflare usage logged successfully");

    return new Response(
      JSON.stringify({ 
        success: true, 
        usage,
        estimatedCost,
        loggedAt: now.toISOString(),
      }),
      { headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  } catch (error) {
    console.error("Log cloudflare usage error:", error);
    return new Response(
      JSON.stringify({ error: error instanceof Error ? error.message : "Internal error" }),
      { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  }
});
