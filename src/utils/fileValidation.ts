import { supabase } from "@/integrations/supabase/client";

// Client-side allowed MIME types (should match server)
export const ALLOWED_MIME_TYPES = [
  'image/jpeg',
  'image/png',
  'image/gif',
  'image/webp',
  'image/svg+xml',
  'application/pdf',
  'text/plain',
  'text/markdown',
  'application/msword',
  'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
];

// Maximum file size: 10MB
export const MAX_FILE_SIZE = 10 * 1024 * 1024;

// Blocked extensions
export const BLOCKED_EXTENSIONS = [
  'exe', 'bat', 'cmd', 'com', 'msi', 'scr', 'pif',
  'js', 'jse', 'vbs', 'vbe', 'wsf', 'wsh', 'ps1',
  'sh', 'bash', 'zsh', 'php', 'asp', 'aspx', 'jsp',
  'html', 'htm', 'xhtml', 'hta', 'jar', 'class'
];

interface ClientValidationResult {
  valid: boolean;
  errors: string[];
}

/**
 * Client-side pre-validation before sending to server
 * This provides immediate feedback and reduces unnecessary server calls
 */
export function validateFileClient(file: File): ClientValidationResult {
  const errors: string[] = [];
  const extension = file.name.split('.').pop()?.toLowerCase() || '';

  // Check file size
  if (file.size > MAX_FILE_SIZE) {
    errors.push(`File too large. Maximum size is ${MAX_FILE_SIZE / (1024 * 1024)}MB`);
  }

  // Check MIME type
  if (!ALLOWED_MIME_TYPES.includes(file.type)) {
    errors.push(`File type ${file.type || 'unknown'} is not allowed`);
  }

  // Check blocked extensions
  if (BLOCKED_EXTENSIONS.includes(extension)) {
    errors.push(`File extension .${extension} is not allowed for security reasons`);
  }

  // Check for double extensions
  const parts = file.name.split('.');
  if (parts.length > 2) {
    const secondToLast = parts[parts.length - 2].toLowerCase();
    if (BLOCKED_EXTENSIONS.includes(secondToLast)) {
      errors.push("Suspicious double extension detected");
    }
  }

  return {
    valid: errors.length === 0,
    errors,
  };
}

interface UploadResult {
  success: boolean;
  path?: string;
  filename?: string;
  signedUrl?: string;
  error?: string;
  errors?: string[];
}

/**
 * Upload a file through the secure validation edge function
 */
export async function uploadFileSecurely(
  file: File, 
  projectId: string,
  bucket: string = "project-assets"
): Promise<UploadResult> {
  // Client-side pre-validation
  const clientValidation = validateFileClient(file);
  if (!clientValidation.valid) {
    return {
      success: false,
      errors: clientValidation.errors,
      error: clientValidation.errors[0],
    };
  }

  try {
    // Get current session for auth header
    const { data: { session } } = await supabase.auth.getSession();
    if (!session) {
      return {
        success: false,
        error: "Not authenticated",
      };
    }

    // Prepare form data
    const formData = new FormData();
    formData.append("file", file);
    formData.append("filename", file.name);
    formData.append("projectId", projectId);
    formData.append("bucket", bucket);

    // Call the validation edge function
    const response = await fetch(
      `${import.meta.env.VITE_SUPABASE_URL}/functions/v1/validate-upload`,
      {
        method: "POST",
        headers: {
          Authorization: `Bearer ${session.access_token}`,
        },
        body: formData,
      }
    );

    const result = await response.json();

    if (!response.ok) {
      return {
        success: false,
        error: result.error || "Upload failed",
        errors: result.errors,
      };
    }

    return {
      success: true,
      path: result.path,
      filename: result.filename,
      signedUrl: result.signedUrl,
    };
  } catch (error) {
    console.error("Upload error:", error);
    return {
      success: false,
      error: error instanceof Error ? error.message : "Upload failed",
    };
  }
}
