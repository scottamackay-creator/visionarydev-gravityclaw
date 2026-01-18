/**
 * Shared R2 Storage Utility
 * Reusable functions for uploading, deleting, and managing files in Cloudflare R2
 */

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

async function sha256Hash(data: Uint8Array | string): Promise<string> {
  const buffer = typeof data === 'string' ? new TextEncoder().encode(data) : data;
  // Create a proper ArrayBuffer slice to satisfy TypeScript's strict BufferSource type
  const arrayBuffer = buffer.buffer.slice(buffer.byteOffset, buffer.byteOffset + buffer.byteLength) as ArrayBuffer;
  const hashBuffer = await crypto.subtle.digest("SHA-256", arrayBuffer);
  return Array.from(new Uint8Array(hashBuffer))
    .map((b) => b.toString(16).padStart(2, "0"))
    .join("");
}

// Content type mapping
const CONTENT_TYPE_MAP: Record<string, string> = {
  // Images
  'jpg': 'image/jpeg',
  'jpeg': 'image/jpeg',
  'png': 'image/png',
  'gif': 'image/gif',
  'webp': 'image/webp',
  'svg': 'image/svg+xml',
  'ico': 'image/x-icon',
  // Audio
  'mp3': 'audio/mpeg',
  'wav': 'audio/wav',
  'ogg': 'audio/ogg',
  'm4a': 'audio/mp4',
  // Video
  'mp4': 'video/mp4',
  'webm': 'video/webm',
  'mov': 'video/quicktime',
  // Documents
  'pdf': 'application/pdf',
  'doc': 'application/msword',
  'docx': 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
  'txt': 'text/plain',
  'md': 'text/markdown',
  // Code
  'html': 'text/html',
  'css': 'text/css',
  'js': 'application/javascript',
  'json': 'application/json',
  // Default
  'default': 'application/octet-stream',
};

export function getContentType(filename: string): string {
  const ext = filename.split('.').pop()?.toLowerCase() || '';
  return CONTENT_TYPE_MAP[ext] || CONTENT_TYPE_MAP['default'];
}

interface R2Config {
  accountId: string;
  bucketName: string;
  accessKeyId: string;
  secretAccessKey: string;
  customDomain?: string;
}

export function getR2Config(): R2Config {
  const config = {
    accountId: Deno.env.get("CLOUDFLARE_ACCOUNT_ID") || "",
    bucketName: Deno.env.get("CLOUDFLARE_R2_BUCKET_NAME") || "",
    accessKeyId: Deno.env.get("CLOUDFLARE_R2_ACCESS_KEY_ID") || "",
    secretAccessKey: Deno.env.get("CLOUDFLARE_R2_SECRET_ACCESS_KEY") || "",
    customDomain: Deno.env.get("CLOUDFLARE_R2_CUSTOM_DOMAIN"),
  };

  if (!config.accountId || !config.bucketName || !config.accessKeyId || !config.secretAccessKey) {
    throw new Error("R2 storage not configured - missing credentials");
  }

  return config;
}

// AWS Signature V4 implementation for R2
async function signRequest(
  method: string,
  url: URL,
  body: Uint8Array | string,
  contentType: string,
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

  const bodyData = typeof body === 'string' ? new TextEncoder().encode(body) : body;
  const payloadHash = await sha256Hash(bodyData);

  const headers: Record<string, string> = {
    host,
    "x-amz-content-sha256": payloadHash,
    "x-amz-date": amzDate,
    "content-type": contentType,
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

export interface R2UploadResult {
  success: boolean;
  key?: string;
  url?: string;
  customDomainUrl?: string;
  size?: number;
  error?: string;
}

/**
 * Upload a file to R2 storage
 */
export async function uploadToR2(
  key: string,
  content: Uint8Array | ArrayBuffer | string,
  contentType?: string
): Promise<R2UploadResult> {
  try {
    const config = getR2Config();
    const endpoint = `https://${config.accountId}.r2.cloudflarestorage.com`;
    const url = new URL(`/${config.bucketName}/${key}`, endpoint);

    // Convert content to Uint8Array
    let bodyData: Uint8Array;
    if (typeof content === 'string') {
      bodyData = new TextEncoder().encode(content);
    } else if (content instanceof ArrayBuffer) {
      bodyData = new Uint8Array(content);
    } else {
      bodyData = content;
    }

    // Determine content type
    const mimeType = contentType || getContentType(key);

    const headers = await signRequest(
      "PUT",
      url,
      bodyData,
      mimeType,
      config.accessKeyId,
      config.secretAccessKey
    );

    const response = await fetch(url.toString(), {
      method: "PUT",
      headers,
      body: bodyData as unknown as BodyInit,
    });

    if (!response.ok) {
      const errorText = await response.text();
      console.error("R2 upload failed:", response.status, errorText);
      return { success: false, error: `R2 upload failed: ${response.status} - ${errorText}` };
    }

    // Generate URLs
    const r2Url = `https://${config.bucketName}.${config.accountId}.r2.dev/${key}`;
    const customDomainUrl = config.customDomain 
      ? `https://${config.customDomain}/${key}`
      : undefined;

    return {
      success: true,
      key,
      url: customDomainUrl || r2Url,
      customDomainUrl,
      size: bodyData.length,
    };
  } catch (error: unknown) {
    console.error("R2 upload error:", error);
    const errorMessage = error instanceof Error ? error.message : String(error);
    return { success: false, error: `R2 upload error: ${errorMessage}` };
  }
}

/**
 * Delete a file from R2 storage
 */
export async function deleteFromR2(key: string): Promise<{ success: boolean; error?: string }> {
  try {
    const config = getR2Config();
    const endpoint = `https://${config.accountId}.r2.cloudflarestorage.com`;
    const url = new URL(`/${config.bucketName}/${key}`, endpoint);

    const headers = await signRequest(
      "DELETE",
      url,
      "",
      "application/octet-stream",
      config.accessKeyId,
      config.secretAccessKey
    );

    const response = await fetch(url.toString(), {
      method: "DELETE",
      headers,
    });

    if (!response.ok && response.status !== 404) {
      const errorText = await response.text();
      return { success: false, error: `R2 delete failed: ${response.status} - ${errorText}` };
    }

    return { success: true };
  } catch (error: unknown) {
    const errorMessage = error instanceof Error ? error.message : String(error);
    return { success: false, error: `R2 delete error: ${errorMessage}` };
  }
}

/**
 * Get public URL for an R2 object
 */
export function getR2Url(key: string): string {
  const customDomain = Deno.env.get("CLOUDFLARE_R2_CUSTOM_DOMAIN");
  const accountId = Deno.env.get("CLOUDFLARE_ACCOUNT_ID");
  const bucketName = Deno.env.get("CLOUDFLARE_R2_BUCKET_NAME");

  if (customDomain) {
    return `https://${customDomain}/${key}`;
  }

  return `https://${bucketName}.${accountId}.r2.dev/${key}`;
}

/**
 * Generate a unique storage key for a file
 */
export function generateStorageKey(
  category: string,
  userId: string,
  filename: string,
  subCategory?: string
): string {
  const timestamp = Date.now();
  const uniqueId = crypto.randomUUID().slice(0, 8);
  const sanitizedFilename = filename.replace(/[^a-zA-Z0-9._-]/g, '_');
  
  if (subCategory) {
    return `${category}/${userId}/${subCategory}/${timestamp}-${uniqueId}-${sanitizedFilename}`;
  }
  
  return `${category}/${userId}/${timestamp}-${uniqueId}-${sanitizedFilename}`;
}
