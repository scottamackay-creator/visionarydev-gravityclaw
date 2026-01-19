import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

interface DeployRequest {
  projectId: string;
  html: string;
  css?: string;
  js?: string;
  title: string;
  customDomain?: string;
}

interface R2UploadResult {
  success: boolean;
  url?: string;
  error?: string;
}

// HMAC-SHA256 signing for AWS Signature V4
async function hmacSha256(key: Uint8Array, message: string): Promise<Uint8Array> {
  const keyBuffer = key.buffer.slice(key.byteOffset, key.byteOffset + key.byteLength) as ArrayBuffer;
  const cryptoKey = await crypto.subtle.importKey(
    "raw",
    keyBuffer,
    { name: "HMAC", hash: "SHA-256" },
    false,
    ["sign"]
  );
  const signature = await crypto.subtle.sign("HMAC", cryptoKey, new TextEncoder().encode(message));
  return new Uint8Array(signature);
}

async function sha256Hash(data: string): Promise<string> {
  const hashBuffer = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(data));
  return Array.from(new Uint8Array(hashBuffer))
    .map((b) => b.toString(16).padStart(2, "0"))
    .join("");
}

// AWS Signature V4 implementation for R2
async function signRequest(
  method: string,
  url: URL,
  body: string,
  accessKeyId: string,
  secretAccessKey: string,
  region: string = "auto"
): Promise<Record<string, string>> {
  const now = new Date();
  const amzDate = now.toISOString().replace(/[:-]|\.\d{3}/g, "").slice(0, 15) + "Z";
  const dateStamp = amzDate.slice(0, 8);
  const service = "s3";

  const host = url.host;
  const canonicalUri = url.pathname;
  const canonicalQuerystring = "";

  const payloadHash = await sha256Hash(body);

  const headers: Record<string, string> = {
    host,
    "x-amz-content-sha256": payloadHash,
    "x-amz-date": amzDate,
    "content-type": "text/html; charset=utf-8",
  };

  const signedHeaderKeys = Object.keys(headers).sort();
  const signedHeaders = signedHeaderKeys.join(";");
  const canonicalHeaders = signedHeaderKeys.map((k) => `${k}:${headers[k]}\n`).join("");

  const canonicalRequest = [
    method,
    canonicalUri,
    canonicalQuerystring,
    canonicalHeaders,
    signedHeaders,
    payloadHash,
  ].join("\n");

  const canonicalRequestHash = await sha256Hash(canonicalRequest);
  const credentialScope = `${dateStamp}/${region}/${service}/aws4_request`;
  const stringToSign = ["AWS4-HMAC-SHA256", amzDate, credentialScope, canonicalRequestHash].join("\n");

  // Calculate signature
  const kDate = await hmacSha256(new TextEncoder().encode(`AWS4${secretAccessKey}`), dateStamp);
  const kRegion = await hmacSha256(kDate, region);
  const kService = await hmacSha256(kRegion, service);
  const kSigning = await hmacSha256(kService, "aws4_request");
  const signature = await hmacSha256(kSigning, stringToSign);
  const signatureHex = Array.from(signature)
    .map((b) => b.toString(16).padStart(2, "0"))
    .join("");

  const authorization = `AWS4-HMAC-SHA256 Credential=${accessKeyId}/${credentialScope}, SignedHeaders=${signedHeaders}, Signature=${signatureHex}`;

  return {
    ...headers,
    Authorization: authorization,
  };
}

async function uploadToR2(
  accountId: string,
  bucketName: string,
  accessKeyId: string,
  secretAccessKey: string,
  key: string,
  content: string,
  customDomain?: string
): Promise<R2UploadResult> {
  const endpoint = `https://${accountId}.r2.cloudflarestorage.com`;
  const url = new URL(`/${bucketName}/${key}`, endpoint);

  try {
    const headers = await signRequest(
      "PUT",
      url,
      content,
      accessKeyId,
      secretAccessKey
    );

    const response = await fetch(url.toString(), {
      method: "PUT",
      headers,
      body: content,
    });

    if (!response.ok) {
      const errorText = await response.text();
      console.error("R2 upload failed:", response.status, errorText);
      return { success: false, error: `R2 upload failed: ${response.status} - ${errorText}` };
    }

    // Use custom domain if provided, otherwise fallback to R2 dev URL
    const publicUrl = customDomain 
      ? `https://${customDomain}/${key}`
      : `https://${bucketName}.${accountId}.r2.dev/${key}`;
    
    return { success: true, url: publicUrl };
  } catch (error: unknown) {
    console.error("R2 upload error:", error);
    const errorMessage = error instanceof Error ? error.message : String(error);
    return { success: false, error: `R2 upload error: ${errorMessage}` };
  }
}

function buildCompleteHtml(html: string, css: string, js: string, title: string): string {
  // Escape title for safety
  const safeTitle = title.replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");

  // Check if HTML is already a complete document
  const isComplete = html.toLowerCase().includes("<!doctype") || html.toLowerCase().includes("<html");

  if (isComplete) {
    let enhanced = html;

    // Inject CSS if needed
    if (css && !enhanced.includes(css)) {
      if (enhanced.includes("</head>")) {
        enhanced = enhanced.replace("</head>", `<style>${css}</style>\n</head>`);
      }
    }

    // Inject JS if needed
    if (js) {
      if (enhanced.includes("</body>")) {
        enhanced = enhanced.replace("</body>", `<script>${js}</script>\n</body>`);
      } else {
        enhanced += `\n<script>${js}</script>`;
      }
    }

    return enhanced;
  }

  // Build complete HTML document
  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>${safeTitle}</title>
  <style>
    * { margin: 0; padding: 0; box-sizing: border-box; }
    body { 
      font-family: system-ui, -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Oxygen, Ubuntu, sans-serif;
      line-height: 1.6;
      -webkit-font-smoothing: antialiased;
    }
    ${css || ""}
  </style>
</head>
<body>
  ${html}
  ${js ? `<script>${js}</script>` : ""}
</body>
</html>`;
}

serve(async (req) => {
  const startTime = Date.now();
  
  // Handle CORS preflight
  if (req.method === "OPTIONS") {
    return new Response(null, { headers: corsHeaders });
  }

  // Initialize Supabase client early for logging
  const supabaseUrl = Deno.env.get("SUPABASE_URL")!;
  const supabaseKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
  const supabase = createClient(supabaseUrl, supabaseKey);
  let userId: string | null = null;

  // Helper to log usage (non-blocking)
  const logUsage = async (statusCode: number) => {
    if (userId) {
      try {
        await supabase.from('edge_function_logs').insert({
          user_id: userId,
          function_name: 'r2-deploy',
          execution_time_ms: Date.now() - startTime,
          status_code: statusCode
        });
      } catch (_e) {
        // Ignore logging errors
      }
    }
  };

  try {
    // Verify authentication
    const authHeader = req.headers.get("authorization");
    if (!authHeader) {
      return new Response(JSON.stringify({ error: "Unauthorized" }), {
        status: 401,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    // Verify user
    const token = authHeader.replace("Bearer ", "");
    const { data: { user }, error: authError } = await supabase.auth.getUser(token);
    if (authError || !user) {
      return new Response(JSON.stringify({ error: "Invalid token" }), {
        status: 401,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }
    userId = user.id;

    // Parse request body
    const { projectId, html, css, js, title, customDomain }: DeployRequest = await req.json();

    if (!projectId || !html) {
      return new Response(JSON.stringify({ error: "Missing required fields: projectId and html" }), {
        status: 400,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    // Verify user owns the project
    const { data: project, error: projectError } = await supabase
      .from("projects")
      .select("id, user_id, title, site_name")
      .eq("id", projectId)
      .single();

    if (projectError || !project) {
      return new Response(JSON.stringify({ error: "Project not found" }), {
        status: 404,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    if (project.user_id !== user.id) {
      return new Response(JSON.stringify({ error: "Not authorized to publish this project" }), {
        status: 403,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    // Get R2 credentials and custom domain
    const accountId = Deno.env.get("CLOUDFLARE_ACCOUNT_ID");
    const bucketName = Deno.env.get("CLOUDFLARE_R2_BUCKET_NAME");
    const accessKeyId = Deno.env.get("CLOUDFLARE_R2_ACCESS_KEY_ID");
    const secretAccessKey = Deno.env.get("CLOUDFLARE_R2_SECRET_ACCESS_KEY");
    const r2CustomDomain = Deno.env.get("CLOUDFLARE_R2_CUSTOM_DOMAIN");
    const subdomainBaseDomain = Deno.env.get("SUBDOMAIN_BASE_DOMAIN") || "visionarydev.pro";

    if (!accountId || !bucketName || !accessKeyId || !secretAccessKey) {
      console.error("Missing R2 credentials");
      return new Response(JSON.stringify({ error: "R2 storage not configured" }), {
        status: 500,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    // Helper to generate site_name from title
    const generateSiteName = (projectTitle: string): string => {
      return projectTitle
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, '-')
        .replace(/^-|-$/g, '')
        .substring(0, 63); // DNS label max length
    };

    // Ensure project has a site_name for subdomain routing
    let siteName = project.site_name;
    if (!siteName) {
      siteName = generateSiteName(title || project.title || projectId);
      console.log(`Generating site_name "${siteName}" for project ${projectId}`);
      
      // Check if site_name is already taken
      const { data: existingSite } = await supabase
        .from("projects")
        .select("id")
        .eq("site_name", siteName)
        .neq("id", projectId)
        .maybeSingle();
      
      if (existingSite) {
        // Append a unique suffix if taken
        siteName = `${siteName}-${projectId.substring(0, 8)}`;
      }
      
      // Update project with generated site_name
      const { error: siteNameError } = await supabase
        .from("projects")
        .update({ site_name: siteName })
        .eq("id", projectId);
      
      if (siteNameError) {
        console.error("Failed to update site_name:", siteNameError);
      }
    }

    // Build complete HTML
    const completeHtml = buildCompleteHtml(html, css || "", js || "", title || project.title);

    // Use site_name for subdomain routing
    const key = `sites/${siteName}/index.html`;

    // Upload to R2 with custom domain
    console.log(`Uploading project ${projectId} to R2...`);
    const uploadResult = await uploadToR2(
      accountId,
      bucketName,
      accessKeyId,
      secretAccessKey,
      key,
      completeHtml,
      r2CustomDomain || customDomain
    );

    if (!uploadResult.success) {
      return new Response(JSON.stringify({ error: uploadResult.error }), {
        status: 500,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    // Determine published URL - always use subdomain for proper routing
    const subdomainUrl = `https://${siteName}.${subdomainBaseDomain}`;
    
    // Also store the direct R2 URL for fallback
    const r2DirectUrl = r2CustomDomain 
      ? `https://${r2CustomDomain}/${key}`
      : uploadResult.url!;

    const { error: updateError } = await supabase
      .from("projects")
      .update({
        is_published: true,
        published_url: subdomainUrl,
        r2_key: key,
        published_at: new Date().toISOString(),
      })
      .eq("id", projectId);

    if (updateError) {
      console.error("Failed to update project:", updateError);
      // Don't fail the request, file is already uploaded
    }

    console.log(`Project ${projectId} deployed successfully to ${subdomainUrl}`);

    // Log usage (non-blocking)
    logUsage(200);

    return new Response(
      JSON.stringify({
        success: true,
        url: subdomainUrl,
        subdomainUrl,
        r2Url: r2DirectUrl,
        key,
        siteName,
        deployedAt: new Date().toISOString(),
      }),
      {
        status: 200,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      }
    );
  } catch (error: unknown) {
    console.error("Deploy error:", error);
    const errorMessage = error instanceof Error ? error.message : String(error);
    return new Response(
      JSON.stringify({ error: `Deployment failed: ${errorMessage}` }),
      {
        status: 500,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      }
    );
  }
});
