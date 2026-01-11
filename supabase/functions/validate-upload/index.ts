import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers":
    "authorization, x-client-info, apikey, content-type",
};

// Allowed MIME types - whitelist approach
const ALLOWED_MIME_TYPES: Record<string, string[]> = {
  // Images
  'image/jpeg': ['jpg', 'jpeg'],
  'image/png': ['png'],
  'image/gif': ['gif'],
  'image/webp': ['webp'],
  'image/svg+xml': ['svg'],
  // Documents
  'application/pdf': ['pdf'],
  'text/plain': ['txt'],
  'text/markdown': ['md'],
  'application/msword': ['doc'],
  'application/vnd.openxmlformats-officedocument.wordprocessingml.document': ['docx'],
};

// Maximum file size: 10MB
const MAX_FILE_SIZE = 10 * 1024 * 1024;

// Blocked extensions (executable/dangerous)
const BLOCKED_EXTENSIONS = [
  'exe', 'bat', 'cmd', 'com', 'msi', 'scr', 'pif',
  'js', 'jse', 'vbs', 'vbe', 'wsf', 'wsh', 'ps1',
  'sh', 'bash', 'zsh', 'php', 'asp', 'aspx', 'jsp',
  'html', 'htm', 'xhtml', 'hta', 'jar', 'class'
];

// Magic numbers for file type verification
const MAGIC_NUMBERS: Record<string, number[]> = {
  'image/jpeg': [0xFF, 0xD8, 0xFF],
  'image/png': [0x89, 0x50, 0x4E, 0x47],
  'image/gif': [0x47, 0x49, 0x46, 0x38],
  'image/webp': [0x52, 0x49, 0x46, 0x46], // RIFF
  'application/pdf': [0x25, 0x50, 0x44, 0x46], // %PDF
};

function getFileExtension(filename: string): string {
  const parts = filename.toLowerCase().split('.');
  return parts.length > 1 ? parts[parts.length - 1] : '';
}

function sanitizeFilename(filename: string): string {
  // Remove path traversal attempts
  let sanitized = filename.replace(/\.\./g, '');
  // Remove leading/trailing dots and spaces
  sanitized = sanitized.replace(/^[.\s]+|[.\s]+$/g, '');
  // Replace problematic characters
  sanitized = sanitized.replace(/[<>:"/\\|?*\x00-\x1f]/g, '_');
  // Limit length
  if (sanitized.length > 200) {
    const ext = getFileExtension(sanitized);
    const name = sanitized.slice(0, 195 - ext.length);
    sanitized = `${name}.${ext}`;
  }
  return sanitized || 'unnamed_file';
}

async function verifyMagicNumber(
  file: ArrayBuffer,
  declaredMimeType: string
): Promise<boolean> {
  const magic = MAGIC_NUMBERS[declaredMimeType];
  if (!magic) {
    // No magic number check available for this type
    return true;
  }
  
  const bytes = new Uint8Array(file.slice(0, magic.length));
  return magic.every((byte, index) => bytes[index] === byte);
}

serve(async (req) => {
  // Handle CORS preflight
  if (req.method === "OPTIONS") {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    // Verify authorization
    const authHeader = req.headers.get("authorization");
    if (!authHeader) {
      return new Response(
        JSON.stringify({ error: "Missing authorization header" }),
        { status: 401, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    const supabaseClient = createClient(
      Deno.env.get("SUPABASE_URL") ?? "",
      Deno.env.get("SUPABASE_ANON_KEY") ?? "",
      {
        global: {
          headers: { Authorization: authHeader },
        },
      }
    );

    // Verify the user
    const { data: { user }, error: authError } = await supabaseClient.auth.getUser();
    if (authError || !user) {
      return new Response(
        JSON.stringify({ error: "Unauthorized" }),
        { status: 401, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    // Parse the multipart form data
    const formData = await req.formData();
    const file = formData.get("file") as File | null;
    const filename = formData.get("filename") as string | null;
    const projectId = formData.get("projectId") as string | null;
    const bucket = formData.get("bucket") as string || "project-assets";

    if (!file) {
      return new Response(
        JSON.stringify({ error: "No file provided" }),
        { status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    if (!projectId) {
      return new Response(
        JSON.stringify({ error: "No projectId provided" }),
        { status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    // Verify user owns the project
    const { data: project, error: projectError } = await supabaseClient
      .from("projects")
      .select("id, user_id")
      .eq("id", projectId)
      .single();

    if (projectError || !project || project.user_id !== user.id) {
      return new Response(
        JSON.stringify({ error: "Project not found or access denied" }),
        { status: 403, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    const originalFilename = filename || file.name;
    const sanitizedFilename = sanitizeFilename(originalFilename);
    const extension = getFileExtension(sanitizedFilename);
    const mimeType = file.type;
    const fileSize = file.size;

    // Validation checks
    const errors: string[] = [];

    // 1. Check file size
    if (fileSize > MAX_FILE_SIZE) {
      errors.push(`File too large. Maximum size is ${MAX_FILE_SIZE / (1024 * 1024)}MB`);
    }

    // 2. Check for blocked extensions
    if (BLOCKED_EXTENSIONS.includes(extension)) {
      errors.push(`File extension .${extension} is not allowed for security reasons`);
    }

    // 3. Check MIME type is in whitelist
    if (!ALLOWED_MIME_TYPES[mimeType]) {
      errors.push(`File type ${mimeType} is not allowed`);
    }

    // 4. Check extension matches declared MIME type
    if (ALLOWED_MIME_TYPES[mimeType]) {
      const allowedExtensions = ALLOWED_MIME_TYPES[mimeType];
      if (!allowedExtensions.includes(extension)) {
        errors.push(`File extension .${extension} doesn't match file type ${mimeType}`);
      }
    }

    // 5. Check for double extensions (e.g., .pdf.exe)
    const parts = sanitizedFilename.split('.');
    if (parts.length > 2) {
      const secondToLast = parts[parts.length - 2];
      if (BLOCKED_EXTENSIONS.includes(secondToLast)) {
        errors.push("Suspicious double extension detected");
      }
    }

    // 6. Verify magic number for binary files
    const arrayBuffer = await file.arrayBuffer();
    if (mimeType.startsWith('image/') || mimeType === 'application/pdf') {
      const magicValid = await verifyMagicNumber(arrayBuffer, mimeType);
      if (!magicValid) {
        errors.push("File content doesn't match declared file type");
      }
    }

    // Return validation errors if any
    if (errors.length > 0) {
      return new Response(
        JSON.stringify({ 
          valid: false, 
          errors,
          sanitizedFilename 
        }),
        { 
          status: 400, 
          headers: { ...corsHeaders, "Content-Type": "application/json" } 
        }
      );
    }

    // Generate unique file path
    const uniqueId = crypto.randomUUID().slice(0, 8);
    const finalFilename = `${Date.now()}-${uniqueId}-${sanitizedFilename}`;
    const filePath = `${user.id}/${projectId}/${finalFilename}`;

    // Upload the file using service role for storage
    const supabaseAdmin = createClient(
      Deno.env.get("SUPABASE_URL") ?? "",
      Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") ?? ""
    );

    const { data: uploadData, error: uploadError } = await supabaseAdmin.storage
      .from(bucket)
      .upload(filePath, arrayBuffer, {
        contentType: mimeType,
        upsert: false,
      });

    if (uploadError) {
      console.error("Upload error:", uploadError);
      return new Response(
        JSON.stringify({ error: "Failed to upload file", details: uploadError.message }),
        { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    // Create signed URL for the uploaded file
    const { data: signedData } = await supabaseAdmin.storage
      .from(bucket)
      .createSignedUrl(filePath, 3600); // 1 hour

    // Insert into project_assets table
    await supabaseClient.from("project_assets").insert({
      project_id: projectId,
      file_name: finalFilename,
      file_type: mimeType,
      file_url: signedData?.signedUrl || filePath,
      file_size: fileSize,
    });

    return new Response(
      JSON.stringify({
        valid: true,
        uploaded: true,
        path: filePath,
        filename: finalFilename,
        signedUrl: signedData?.signedUrl,
        size: fileSize,
        mimeType,
      }),
      { 
        status: 200, 
        headers: { ...corsHeaders, "Content-Type": "application/json" } 
      }
    );

  } catch (error) {
    console.error("Validation error:", error);
    return new Response(
      JSON.stringify({ error: "Internal server error" }),
      { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  }
});
