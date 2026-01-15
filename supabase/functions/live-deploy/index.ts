import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type, x-live-edit-token",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};

interface DeployRequest {
  projectId: string;
  sessionId: string;
  html: string;
  css?: string;
  js?: string;
  changeType: string;
  grokPrompt?: string;
  grokResponse?: string;
}

// AWS Signature V4 signing for R2
async function hmacSha256(key: Uint8Array, message: string): Promise<Uint8Array> {
  const cryptoKey = await crypto.subtle.importKey(
    "raw", key.buffer as ArrayBuffer, { name: "HMAC", hash: "SHA-256" }, false, ["sign"]
  );
  const sig = await crypto.subtle.sign("HMAC", cryptoKey, new TextEncoder().encode(message));
  return new Uint8Array(sig);
}

async function sha256Hash(data: string): Promise<string> {
  const hashBuffer = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(data));
  return Array.from(new Uint8Array(hashBuffer)).map(b => b.toString(16).padStart(2, "0")).join("");
}

async function signRequest(
  method: string,
  url: string,
  headers: Record<string, string>,
  body: string,
  accessKeyId: string,
  secretAccessKey: string,
  region: string,
  service: string
): Promise<Record<string, string>> {
  const urlObj = new URL(url);
  const datetime = new Date().toISOString().replace(/[:-]|\.\d{3}/g, "");
  const date = datetime.slice(0, 8);
  
  const payloadHash = await sha256Hash(body);
  
  const signedHeaders = "content-type;host;x-amz-content-sha256;x-amz-date";
  const canonicalHeaders = 
    `content-type:${headers["Content-Type"]}\n` +
    `host:${urlObj.host}\n` +
    `x-amz-content-sha256:${payloadHash}\n` +
    `x-amz-date:${datetime}\n`;
  
  const canonicalRequest = [
    method,
    urlObj.pathname,
    "",
    canonicalHeaders,
    signedHeaders,
    payloadHash
  ].join("\n");
  
  const canonicalRequestHash = await sha256Hash(canonicalRequest);
  const credentialScope = `${date}/${region}/${service}/aws4_request`;
  const stringToSign = `AWS4-HMAC-SHA256\n${datetime}\n${credentialScope}\n${canonicalRequestHash}`;
  
  const kDate = await hmacSha256(new TextEncoder().encode(`AWS4${secretAccessKey}`), date);
  const kRegion = await hmacSha256(kDate, region);
  const kService = await hmacSha256(kRegion, service);
  const kSigning = await hmacSha256(kService, "aws4_request");
  const signature = Array.from(await hmacSha256(kSigning, stringToSign))
    .map(b => b.toString(16).padStart(2, "0")).join("");
  
  return {
    ...headers,
    "x-amz-date": datetime,
    "x-amz-content-sha256": payloadHash,
    "Authorization": `AWS4-HMAC-SHA256 Credential=${accessKeyId}/${credentialScope}, SignedHeaders=${signedHeaders}, Signature=${signature}`
  };
}

async function uploadToR2(
  content: string,
  key: string,
  accountId: string,
  bucketName: string,
  accessKeyId: string,
  secretAccessKey: string
): Promise<{ success: boolean; url?: string; error?: string }> {
  const url = `https://${accountId}.r2.cloudflarestorage.com/${bucketName}/${key}`;
  
  const headers = await signRequest(
    "PUT",
    url,
    { "Content-Type": "text/html; charset=utf-8" },
    content,
    accessKeyId,
    secretAccessKey,
    "auto",
    "s3"
  );

  const response = await fetch(url, {
    method: "PUT",
    headers,
    body: content,
  });

  if (!response.ok) {
    const errorText = await response.text();
    console.error("R2 upload error:", errorText);
    return { success: false, error: errorText };
  }

  return { success: true, url };
}

function buildCompleteHtml(html: string, css: string, js: string, title: string): string {
  const safeJs = js || "";
  const safeCss = css || "";
  
  if (html.includes("<!DOCTYPE") || html.includes("<html")) {
    let result = html;
    if (safeCss && !result.includes("<style>")) {
      result = result.replace("</head>", `<style>${safeCss}</style></head>`);
    }
    if (safeJs && !result.includes("<script>")) {
      result = result.replace("</body>", `<script>${safeJs}</script></body>`);
    }
    return result;
  }

  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>${title}</title>
  <style>${safeCss}</style>
</head>
<body>
${html}
<script>${safeJs}</script>
</body>
</html>`;
}

serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const supabaseUrl = Deno.env.get("SUPABASE_URL")!;
    const supabaseServiceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
    const supabase = createClient(supabaseUrl, supabaseServiceKey);

    // Get auth token
    const authHeader = req.headers.get("Authorization");
    const liveEditToken = req.headers.get("x-live-edit-token");
    
    if (!authHeader) {
      return new Response(JSON.stringify({ error: "No authorization header" }), {
        status: 401,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    // Verify user
    const token = authHeader.replace("Bearer ", "");
    const { data: { user }, error: userError } = await supabase.auth.getUser(token);
    
    if (userError || !user) {
      return new Response(JSON.stringify({ error: "Invalid user" }), {
        status: 401,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const body: DeployRequest = await req.json();
    const { projectId, sessionId, html, css, js, changeType, grokPrompt, grokResponse } = body;

    // Verify session is active
    const { data: session, error: sessionError } = await supabase
      .from("live_edit_sessions")
      .select("*")
      .eq("id", sessionId)
      .eq("project_id", projectId)
      .eq("is_active", true)
      .gt("expires_at", new Date().toISOString())
      .single();

    if (sessionError || !session) {
      return new Response(JSON.stringify({ error: "Invalid or expired session" }), {
        status: 401,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    // Get project details
    const { data: project, error: projectError } = await supabase
      .from("projects")
      .select("*")
      .eq("id", projectId)
      .single();

    if (projectError || !project) {
      return new Response(JSON.stringify({ error: "Project not found" }), {
        status: 404,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    // Store before content
    const beforeContent = {
      html: project.html_content,
      css: project.css_content,
      js: project.js_content,
    };

    // Create change record
    const { data: changeRecord, error: changeError } = await supabase
      .from("live_edit_changes")
      .insert({
        session_id: sessionId,
        project_id: projectId,
        user_id: user.id,
        change_type: changeType,
        before_content: beforeContent,
        after_content: { html, css, js },
        grok_prompt: grokPrompt,
        grok_response: grokResponse,
        status: "deploying",
      })
      .select()
      .single();

    if (changeError) {
      console.error("Change record error:", changeError);
    }

    // Get R2 credentials
    const r2AccountId = Deno.env.get("R2_ACCOUNT_ID");
    const r2AccessKeyId = Deno.env.get("R2_ACCESS_KEY_ID");
    const r2SecretAccessKey = Deno.env.get("R2_SECRET_ACCESS_KEY");
    const r2BucketName = Deno.env.get("R2_BUCKET_NAME") || "visionarydev-sites";

    if (!r2AccountId || !r2AccessKeyId || !r2SecretAccessKey) {
      // Fallback to Supabase storage
      console.log("R2 not configured, using Supabase storage");
      
      const completeHtml = buildCompleteHtml(html, css || "", js || "", project.title);
      const htmlBlob = new Blob([completeHtml], { type: "text/html" });
      const fileName = `${projectId}/index.html`;

      const { error: uploadError } = await supabase.storage
        .from("published-sites")
        .upload(fileName, htmlBlob, { upsert: true, contentType: "text/html" });

      if (uploadError) {
        await supabase
          .from("live_edit_changes")
          .update({ status: "failed", error_message: uploadError.message })
          .eq("id", changeRecord?.id);

        return new Response(JSON.stringify({ error: "Upload failed" }), {
          status: 500,
          headers: { ...corsHeaders, "Content-Type": "application/json" },
        });
      }

      const { data: { publicUrl } } = supabase.storage
        .from("published-sites")
        .getPublicUrl(fileName);

      // Update project
      await supabase
        .from("projects")
        .update({
          html_content: html,
          css_content: css,
          js_content: js,
          published_url: publicUrl,
          updated_at: new Date().toISOString(),
        })
        .eq("id", projectId);

      // Update change record
      await supabase
        .from("live_edit_changes")
        .update({ status: "deployed", deployed_at: new Date().toISOString() })
        .eq("id", changeRecord?.id);

      // Increment session changes count
      await supabase
        .from("live_edit_sessions")
        .update({ 
          changes_count: session.changes_count + 1,
          last_activity: new Date().toISOString(),
        })
        .eq("id", sessionId);

      return new Response(JSON.stringify({
        success: true,
        url: publicUrl,
        changeId: changeRecord?.id,
        deployedAt: new Date().toISOString(),
      }), {
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    // Deploy to R2
    const completeHtml = buildCompleteHtml(html, css || "", js || "", project.title);
    const siteName = project.site_name || projectId;
    const r2Key = `sites/${siteName}/index.html`;

    const r2Result = await uploadToR2(
      completeHtml,
      r2Key,
      r2AccountId,
      r2BucketName,
      r2AccessKeyId,
      r2SecretAccessKey
    );

    if (!r2Result.success) {
      await supabase
        .from("live_edit_changes")
        .update({ status: "failed", error_message: r2Result.error })
        .eq("id", changeRecord?.id);

      return new Response(JSON.stringify({ error: "R2 deployment failed" }), {
        status: 500,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const subdomainUrl = `https://${siteName}.visionarydev.pro`;

    // Update project
    await supabase
      .from("projects")
      .update({
        html_content: html,
        css_content: css,
        js_content: js,
        published_url: subdomainUrl,
        r2_key: r2Key,
        updated_at: new Date().toISOString(),
      })
      .eq("id", projectId);

    // Update change record
    await supabase
      .from("live_edit_changes")
      .update({ status: "deployed", deployed_at: new Date().toISOString() })
      .eq("id", changeRecord?.id);

    // Increment session changes count
    await supabase
      .from("live_edit_sessions")
      .update({ 
        changes_count: session.changes_count + 1,
        last_activity: new Date().toISOString(),
      })
      .eq("id", sessionId);

    // Log to audit
    await supabase.from("audit_logs").insert({
      action: "live_edit_deployed",
      actor_id: user.id,
      actor_ip: req.headers.get("x-forwarded-for") || "unknown",
      resource_type: "project",
      resource_id: projectId,
      metadata: { 
        session_id: sessionId, 
        change_id: changeRecord?.id,
        change_type: changeType,
      },
    });

    return new Response(JSON.stringify({
      success: true,
      url: subdomainUrl,
      r2Key,
      changeId: changeRecord?.id,
      deployedAt: new Date().toISOString(),
      changesCount: session.changes_count + 1,
    }), {
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });

  } catch (error: unknown) {
    console.error("Live deploy error:", error);
    return new Response(JSON.stringify({ error: error instanceof Error ? error.message : "Unknown error" }), {
      status: 500,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }
});
