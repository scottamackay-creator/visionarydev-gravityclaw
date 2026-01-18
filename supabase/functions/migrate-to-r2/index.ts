import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";
import { uploadToR2, generateStorageKey } from "../_shared/r2-storage.ts";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

interface MigrationRequest {
  bucket: string;
  dryRun?: boolean;
  limit?: number;
}

interface MigrationResult {
  success: boolean;
  totalFiles: number;
  migrated: number;
  failed: number;
  skipped: number;
  errors: string[];
  dryRun: boolean;
}

/**
 * One-time migration script to move files from Supabase Storage to R2
 * Run with dryRun=true first to preview changes
 */
serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    // Verify admin authentication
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

    // Verify admin role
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

    const body: MigrationRequest = await req.json();
    const { bucket, dryRun = true, limit = 100 } = body;

    if (!bucket) {
      return new Response(
        JSON.stringify({ error: "bucket is required" }),
        { status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    const supabaseAdmin = createClient(
      Deno.env.get("SUPABASE_URL") ?? "",
      Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") ?? ""
    );

    // List files in the bucket
    const { data: files, error: listError } = await supabaseAdmin.storage
      .from(bucket)
      .list("", { limit, offset: 0 });

    if (listError) {
      throw new Error(`Failed to list files: ${listError.message}`);
    }

    const result: MigrationResult = {
      success: true,
      totalFiles: files?.length || 0,
      migrated: 0,
      failed: 0,
      skipped: 0,
      errors: [],
      dryRun,
    };

    console.log(`Found ${result.totalFiles} files in ${bucket}. Dry run: ${dryRun}`);

    // Process each file
    for (const file of files || []) {
      if (file.id === null) {
        // This is a folder, skip
        result.skipped++;
        continue;
      }

      try {
        // Download file from Supabase Storage
        const { data: fileData, error: downloadError } = await supabaseAdmin.storage
          .from(bucket)
          .download(file.name);

        if (downloadError || !fileData) {
          result.failed++;
          result.errors.push(`Failed to download ${file.name}: ${downloadError?.message}`);
          continue;
        }

        // Determine R2 key based on bucket type
        let r2Key: string;
        if (bucket === "generated-audio") {
          r2Key = `audio/${file.name}`;
        } else if (bucket === "project-assets") {
          r2Key = `assets/${file.name}`;
        } else if (bucket === "admin-assets") {
          r2Key = `admin/${file.name}`;
        } else {
          r2Key = `${bucket}/${file.name}`;
        }

        if (dryRun) {
          console.log(`[DRY RUN] Would migrate: ${file.name} -> ${r2Key}`);
          result.migrated++;
          continue;
        }

        // Upload to R2
        const arrayBuffer = await fileData.arrayBuffer();
        const uploadResult = await uploadToR2(r2Key, new Uint8Array(arrayBuffer));

        if (!uploadResult.success) {
          result.failed++;
          result.errors.push(`Failed to upload ${file.name} to R2: ${uploadResult.error}`);
          continue;
        }

        // Update database references if this is project-assets
        if (bucket === "project-assets") {
          await supabaseAdmin
            .from("project_assets")
            .update({ 
              file_url: uploadResult.url,
              metadata: { r2Key, migratedAt: new Date().toISOString() }
            })
            .ilike("file_url", `%${file.name}%`);
        }

        // Update generated_media table if this is audio
        if (bucket === "generated-audio") {
          await supabaseAdmin
            .from("generated_media")
            .update({ url: uploadResult.url })
            .ilike("url", `%${file.name}%`);
        }

        result.migrated++;
        console.log(`Migrated: ${file.name} -> ${r2Key}`);
      } catch (error) {
        result.failed++;
        result.errors.push(`Error processing ${file.name}: ${error instanceof Error ? error.message : String(error)}`);
      }
    }

    result.success = result.failed === 0;

    return new Response(
      JSON.stringify(result),
      { headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  } catch (error) {
    console.error("Migration error:", error);
    return new Response(
      JSON.stringify({ error: error instanceof Error ? error.message : "Internal error" }),
      { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  }
});
