import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";
import { uploadToR2, generateStorageKey } from "../_shared/r2-storage.ts";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

interface ImageUploadRequest {
  imageData: string; // Base64 encoded image
  filename: string;
  projectId?: string;
  category?: string;
  generateVariants?: boolean;
}

interface CloudflareImageResponse {
  result: {
    id: string;
    filename: string;
    uploaded: string;
    requireSignedURLs: boolean;
    variants: string[];
  };
  success: boolean;
  errors: string[];
  messages: string[];
}

/**
 * Upload image to Cloudflare Images for automatic optimization
 */
async function uploadToCloudflareImages(
  imageBuffer: Uint8Array,
  filename: string,
  metadata?: Record<string, string>
): Promise<{ success: boolean; imageId?: string; variants?: string[]; error?: string }> {
  const accountId = Deno.env.get("CLOUDFLARE_ACCOUNT_ID");
  const apiToken = Deno.env.get("CLOUDFLARE_API_TOKEN");

  if (!accountId || !apiToken) {
    return { success: false, error: "Cloudflare Images not configured" };
  }

  try {
    const formData = new FormData();
    formData.append("file", new Blob([imageBuffer as unknown as BlobPart]), filename);
    
    if (metadata) {
      formData.append("metadata", JSON.stringify(metadata));
    }

    const response = await fetch(
      `https://api.cloudflare.com/client/v4/accounts/${accountId}/images/v1`,
      {
        method: "POST",
        headers: {
          "Authorization": `Bearer ${apiToken}`,
        },
        body: formData,
      }
    );

    const data: CloudflareImageResponse = await response.json();

    if (!data.success) {
      return { success: false, error: data.errors.join(", ") };
    }

    return {
      success: true,
      imageId: data.result.id,
      variants: data.result.variants,
    };
  } catch (error) {
    console.error("Cloudflare Images upload error:", error);
    return { success: false, error: error instanceof Error ? error.message : "Upload failed" };
  }
}

/**
 * Get optimized image URL with variant
 */
function getOptimizedUrl(imageId: string, variant: string = "public"): string {
  const accountHash = Deno.env.get("CLOUDFLARE_IMAGES_ACCOUNT_HASH");
  return `https://imagedelivery.net/${accountHash}/${imageId}/${variant}`;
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

    const body: ImageUploadRequest = await req.json();
    const { imageData, filename, projectId, category = "general", generateVariants = true } = body;

    if (!imageData || !filename) {
      return new Response(
        JSON.stringify({ error: "imageData and filename are required" }),
        { status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    // Decode base64 image
    const base64Data = imageData.replace(/^data:image\/\w+;base64,/, "");
    const imageBuffer = Uint8Array.from(atob(base64Data), c => c.charCodeAt(0));

    const hasCloudflareImages = Deno.env.get("CLOUDFLARE_API_TOKEN") && 
                                 Deno.env.get("CLOUDFLARE_IMAGES_ACCOUNT_HASH");

    let cloudflareImageId: string | undefined;
    let optimizedVariants: Record<string, string> = {};

    // Try Cloudflare Images first for automatic optimization
    if (hasCloudflareImages && generateVariants) {
      const cfResult = await uploadToCloudflareImages(
        imageBuffer,
        filename,
        { userId: user.id, projectId: projectId || "", category }
      );

      if (cfResult.success && cfResult.imageId) {
        cloudflareImageId = cfResult.imageId;
        optimizedVariants = {
          thumbnail: getOptimizedUrl(cfResult.imageId, "thumbnail"),
          medium: getOptimizedUrl(cfResult.imageId, "medium"),
          large: getOptimizedUrl(cfResult.imageId, "large"),
          public: getOptimizedUrl(cfResult.imageId, "public"),
        };
      }
    }

    // Always store original in R2 as backup
    const r2Key = generateStorageKey("images", user.id, filename, projectId || category);
    const r2Result = await uploadToR2(r2Key, imageBuffer);

    if (!r2Result.success) {
      return new Response(
        JSON.stringify({ error: r2Result.error || "Failed to upload to R2" }),
        { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    // Log the upload
    const supabaseAdmin = createClient(
      Deno.env.get("SUPABASE_URL") ?? "",
      Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") ?? ""
    );

    await supabaseAdmin.from("project_assets").insert({
      project_id: projectId,
      file_name: filename,
      file_type: "image",
      file_url: cloudflareImageId ? optimizedVariants.public : r2Result.url,
      file_size: imageBuffer.length,
      metadata: {
        r2Key,
        r2Url: r2Result.url,
        cloudflareImageId,
        optimizedVariants,
        category,
      }
    }).then(() => {}, () => {}); // Non-blocking

    return new Response(
      JSON.stringify({
        success: true,
        imageId: cloudflareImageId,
        url: cloudflareImageId ? optimizedVariants.public : r2Result.url,
        r2Url: r2Result.url,
        r2Key,
        variants: optimizedVariants,
        size: imageBuffer.length,
        optimized: !!cloudflareImageId,
      }),
      { headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  } catch (error) {
    console.error("Cloudflare Images error:", error);
    return new Response(
      JSON.stringify({ error: error instanceof Error ? error.message : "Internal error" }),
      { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  }
});
