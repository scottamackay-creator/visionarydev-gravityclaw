import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

interface CloudflareR2Analytics {
  storageBytes: number;
  objectCount: number;
  operationsRead: number;
  operationsWrite: number;
  operationsDelete: number;
  bandwidthBytes: number;
}

interface CloudflareImagesStats {
  stored: number;
  uniqueTransforms: number;
  delivered: number;
}

interface CloudflareUsageResponse {
  r2: CloudflareR2Analytics;
  images: CloudflareImagesStats;
  costs: {
    r2StorageCost: number;
    r2OperationsCost: number;
    imagesCost: number;
    totalMonthly: number;
    currency: string;
  };
  periodStart: string;
  periodEnd: string;
  lastUpdated: string;
}

// Cloudflare pricing (as of 2024)
const PRICING = {
  r2: {
    storagePerGB: 0.015, // $0.015/GB/month
    classAOperations: 4.50 / 1000000, // $4.50 per million Class A (writes)
    classBOperations: 0.36 / 1000000, // $0.36 per million Class B (reads)
    egress: 0, // Free!
  },
  images: {
    stored: 5.00 / 100000, // $5 per 100K stored
    delivered: 1.00 / 100000, // $1 per 100K delivered
    uniqueTransforms: 0, // Included in stored
  },
};

async function fetchR2Analytics(accountId: string, apiToken: string, bucketName: string): Promise<CloudflareR2Analytics> {
  try {
    // Get bucket usage via GraphQL API
    const query = `
      query GetR2Analytics($accountTag: string!, $bucketName: string!, $date: string!) {
        viewer {
          accounts(filter: { accountTag: $accountTag }) {
            r2OperationsAdaptiveGroups(
              limit: 1
              filter: { date_geq: $date, bucketName: $bucketName }
            ) {
              sum {
                objectCount
                payloadSize
                requests
              }
              dimensions {
                actionType
              }
            }
          }
        }
      }
    `;

    const now = new Date();
    const startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1);

    const response = await fetch("https://api.cloudflare.com/client/v4/graphql", {
      method: "POST",
      headers: {
        "Authorization": `Bearer ${apiToken}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        query,
        variables: {
          accountTag: accountId,
          bucketName,
          date: startOfMonth.toISOString().split("T")[0],
        },
      }),
    });

    if (!response.ok) {
      console.error("R2 analytics fetch failed:", await response.text());
      return {
        storageBytes: 0,
        objectCount: 0,
        operationsRead: 0,
        operationsWrite: 0,
        operationsDelete: 0,
        bandwidthBytes: 0,
      };
    }

    const data = await response.json();
    
    // Parse the GraphQL response
    const groups = data?.data?.viewer?.accounts?.[0]?.r2OperationsAdaptiveGroups || [];
    
    let storageBytes = 0;
    let objectCount = 0;
    let operationsRead = 0;
    let operationsWrite = 0;
    let operationsDelete = 0;

    for (const group of groups) {
      const action = group.dimensions?.actionType;
      const requests = group.sum?.requests || 0;
      const payloadSize = group.sum?.payloadSize || 0;

      if (action === "GetObject" || action === "ListObjects" || action === "HeadObject") {
        operationsRead += requests;
      } else if (action === "PutObject" || action === "CopyObject") {
        operationsWrite += requests;
        storageBytes += payloadSize;
      } else if (action === "DeleteObject") {
        operationsDelete += requests;
      }
      
      objectCount += group.sum?.objectCount || 0;
    }

    return {
      storageBytes,
      objectCount,
      operationsRead,
      operationsWrite,
      operationsDelete,
      bandwidthBytes: 0, // R2 egress is free
    };
  } catch (error) {
    console.error("R2 analytics error:", error);
    return {
      storageBytes: 0,
      objectCount: 0,
      operationsRead: 0,
      operationsWrite: 0,
      operationsDelete: 0,
      bandwidthBytes: 0,
    };
  }
}

async function fetchImagesStats(accountId: string, apiToken: string): Promise<CloudflareImagesStats> {
  try {
    const response = await fetch(
      `https://api.cloudflare.com/client/v4/accounts/${accountId}/images/v1/stats`,
      {
        headers: {
          "Authorization": `Bearer ${apiToken}`,
        },
      }
    );

    if (!response.ok) {
      console.error("Images stats fetch failed:", await response.text());
      return { stored: 0, uniqueTransforms: 0, delivered: 0 };
    }

    const data = await response.json();
    const count = data?.result?.count || {};

    return {
      stored: count.current || 0,
      uniqueTransforms: count.allowed || 0,
      delivered: 0, // Would need analytics API for delivery stats
    };
  } catch (error) {
    console.error("Images stats error:", error);
    return { stored: 0, uniqueTransforms: 0, delivered: 0 };
  }
}

function calculateCosts(r2: CloudflareR2Analytics, images: CloudflareImagesStats) {
  const storageGB = r2.storageBytes / (1024 * 1024 * 1024);
  const r2StorageCost = storageGB * PRICING.r2.storagePerGB;
  const r2OperationsCost = 
    (r2.operationsWrite * PRICING.r2.classAOperations) +
    (r2.operationsRead * PRICING.r2.classBOperations);
  
  const imagesCost = (images.stored / 100000) * 5; // $5 per 100K

  return {
    r2StorageCost: Math.round(r2StorageCost * 100) / 100,
    r2OperationsCost: Math.round(r2OperationsCost * 100) / 100,
    imagesCost: Math.round(imagesCost * 100) / 100,
    totalMonthly: Math.round((r2StorageCost + r2OperationsCost + imagesCost) * 100) / 100,
    currency: "USD",
  };
}

serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    // Verify authentication
    const authHeader = req.headers.get("authorization");
    if (!authHeader) {
      return new Response(
        JSON.stringify({ error: "Unauthorized" }),
        { status: 401, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    const supabase = createClient(
      Deno.env.get("SUPABASE_URL") ?? "",
      Deno.env.get("SUPABASE_ANON_KEY") ?? "",
      { global: { headers: { Authorization: authHeader } } }
    );

    const { data: { user }, error: authError } = await supabase.auth.getUser();
    if (authError || !user) {
      return new Response(
        JSON.stringify({ error: "Invalid token" }),
        { status: 401, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    // Verify admin
    const { data: profile } = await supabase
      .from("profiles")
      .select("role")
      .eq("id", user.id)
      .single();

    if (profile?.role !== "admin") {
      return new Response(
        JSON.stringify({ error: "Admin access required" }),
        { status: 403, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    const accountId = Deno.env.get("CLOUDFLARE_ACCOUNT_ID");
    const apiToken = Deno.env.get("CLOUDFLARE_API_TOKEN");
    const bucketName = Deno.env.get("CLOUDFLARE_R2_BUCKET_NAME");

    if (!accountId || !apiToken) {
      return new Response(
        JSON.stringify({ 
          error: "Cloudflare not configured",
          needsSetup: true 
        }),
        { status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    // Fetch analytics in parallel
    const [r2Analytics, imagesStats] = await Promise.all([
      fetchR2Analytics(accountId, apiToken, bucketName || ""),
      fetchImagesStats(accountId, apiToken),
    ]);

    const costs = calculateCosts(r2Analytics, imagesStats);

    const now = new Date();
    const periodStart = new Date(now.getFullYear(), now.getMonth(), 1);
    const periodEnd = new Date(now.getFullYear(), now.getMonth() + 1, 0);

    const response: CloudflareUsageResponse = {
      r2: r2Analytics,
      images: imagesStats,
      costs,
      periodStart: periodStart.toISOString(),
      periodEnd: periodEnd.toISOString(),
      lastUpdated: now.toISOString(),
    };

    return new Response(
      JSON.stringify(response),
      { headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  } catch (error) {
    console.error("Cloudflare analytics error:", error);
    return new Response(
      JSON.stringify({ error: error instanceof Error ? error.message : "Internal error" }),
      { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  }
});
