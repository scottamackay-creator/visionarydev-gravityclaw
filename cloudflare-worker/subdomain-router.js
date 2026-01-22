/**
 * Cloudflare Worker for Subdomain Routing
 * 
 * Deploy this worker to handle *.visionarydev.pro requests
 * 
 * SETUP INSTRUCTIONS:
 * 1. Go to Cloudflare Dashboard → Workers & Pages
 * 2. Create a new Worker
 * 3. Paste this code
 * 4. Add environment variables:
 *    - SUPABASE_URL: Your Supabase project URL
 *    - SUPABASE_ANON_KEY: Your Supabase anon key
 *    - SUPABASE_SERVICE_ROLE_KEY: Your Supabase service role key (elevated privileges - never expose client-side)
 *    - R2_BUCKET: Your R2 bucket binding (bind in Worker settings)
 * 5. Add custom domain routes: 
 *    - visionarydev.pro/* (for apex domain)
 *    - *.visionarydev.pro/*
 * 6. Set up wildcard DNS: *.visionarydev.pro → Cloudflare (proxied)
 * 
 * ARCHITECTURE:
 * - visionarydev.pro (apex): Redirects to visionarydev.lovable.app
 * - www.visionarydev.pro: 301 redirects to visionarydev.pro (then to lovable.app)
 * - app.visionarydev.pro: 301 redirects to visionarydev.pro (then to lovable.app)
 * - *.visionarydev.pro: Serves published user sites from R2
 */

// Domain mapping
const CANONICAL_DOMAIN = "visionarydev.pro";
const ORIGIN_DOMAIN = "visionarydev.lovable.app";

/**
 * Escape HTML special characters to prevent XSS attacks
 * @param {string} unsafe - The unsafe string to escape
 * @returns {string} - HTML-safe string
 */
function escapeHtml(unsafe) {
  if (typeof unsafe !== 'string') {
    return '';
  }
  return unsafe
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#039;");
}

export default {
  async fetch(request, env, ctx) {
    const url = new URL(request.url);
    const hostname = url.hostname.toLowerCase();
    
    // Debug logging
    console.log("Request received:", { hostname, pathname: url.pathname });
    
    // ============================================================
    // APEX DOMAIN HANDLING - Simple redirect to Lovable origin
    // ============================================================
    if (hostname === CANONICAL_DOMAIN) {
      const redirectUrl = new URL(`https://${ORIGIN_DOMAIN}`);
      redirectUrl.pathname = url.pathname;
      redirectUrl.search = url.search;
      console.log("Redirecting apex to origin:", redirectUrl.toString());
      return Response.redirect(redirectUrl.toString(), 302);
    }
    
    // ============================================================
    // REDIRECT HOSTS - These redirect to the canonical apex domain
    // ============================================================
    const redirectToApexHosts = [
      `www.${CANONICAL_DOMAIN}`, 
      `app.${CANONICAL_DOMAIN}`
    ];
    
    if (redirectToApexHosts.includes(hostname)) {
      const redirectUrl = new URL(`https://${ORIGIN_DOMAIN}`);
      redirectUrl.pathname = url.pathname;
      redirectUrl.search = url.search;
      console.log("Redirecting to origin:", redirectUrl.toString());
      return Response.redirect(redirectUrl.toString(), 302);
    }
    
    // ============================================================
    // SUBDOMAIN ROUTING - Serve published sites from R2
    // ============================================================
    const baseDomain = CANONICAL_DOMAIN;
    if (!hostname.endsWith(baseDomain)) {
      return new Response("Invalid domain", { status: 400 });
    }
    
    const subdomain = hostname.replace(`.${baseDomain}`, "");
    
    // Safety check - don't process empty subdomain (shouldn't happen due to apex handling above)
    if (!subdomain || subdomain === "") {
      return Response.redirect(`https://${ORIGIN_DOMAIN}${url.pathname}${url.search}`, 302);
    }
    
    // Validate subdomain format (alphanumeric, hyphens only, max 63 chars per DNS spec)
    if (!/^[a-z0-9]([a-z0-9-]{0,61}[a-z0-9])?$/i.test(subdomain)) {
      return new Response(notFoundPage("invalid-subdomain"), {
        status: 400,
        headers: { "Content-Type": "text/html" },
      });
    }
    
    try {
      // Look up site in Supabase
      const lookupUrl = `${env.SUPABASE_URL}/functions/v1/lookup-site?name=${encodeURIComponent(subdomain)}`;
      const lookupResponse = await fetch(lookupUrl, {
        headers: {
          "Authorization": `Bearer ${env.SUPABASE_ANON_KEY}`,
          "Content-Type": "application/json",
        },
      });
      
      if (!lookupResponse.ok) {
        const errorData = await lookupResponse.json().catch(() => ({}));
        if (errorData.code === "NOT_FOUND") {
          return new Response(notFoundPage(subdomain), {
            status: 404,
            headers: { "Content-Type": "text/html" },
          });
        }
        throw new Error("Lookup failed");
      }
      
      const { project } = await lookupResponse.json();
      
      // Try to fetch from R2 first
      if (env.R2_BUCKET) {
        const r2Key = project.r2Key;
        const object = await env.R2_BUCKET.get(r2Key);
        
        if (object) {
          const html = await object.text();
          const bytesServed = html.length;
          
          // Track the visit asynchronously (non-blocking)
          // NOTE: Update Cloudflare Worker env var from SUPABASE_SERVICE_KEY to SUPABASE_SERVICE_ROLE_KEY
          ctx.waitUntil(
            fetch(`${env.SUPABASE_URL}/functions/v1/track-site-visit`, {
              method: 'POST',
              headers: {
                'Authorization': `Bearer ${env.SUPABASE_SERVICE_ROLE_KEY}`,
                'Content-Type': 'application/json'
              },
              body: JSON.stringify({
                siteName: subdomain,
                bytesServed,
                country: request.cf?.country || 'unknown',
                userAgent: request.headers.get('User-Agent'),
                timestamp: new Date().toISOString()
              })
            }).catch(() => {}) // Ignore errors, don't block response
          );
          
          // Determine cache control based on content/path
          let cacheControl = "public, max-age=300"; // Default 5 min for HTML
          const path = url.pathname.toLowerCase();
          
          if (path.match(/\.(jpg|jpeg|png|gif|webp|avif|svg|ico)$/)) {
            cacheControl = "public, max-age=2592000, immutable"; // 30 days for images
          } else if (path.match(/\.(js|mjs)$/)) {
            cacheControl = "public, max-age=604800, immutable"; // 7 days for JS
          } else if (path.match(/\.(css)$/)) {
            cacheControl = "public, max-age=604800, immutable"; // 7 days for CSS
          } else if (path.match(/\.(woff|woff2|ttf|eot|otf)$/)) {
            cacheControl = "public, max-age=2592000, immutable"; // 30 days for fonts
          }
          
          return new Response(html, {
            headers: {
              "Content-Type": "text/html; charset=utf-8",
              "Cache-Control": cacheControl,
              "X-Site-Name": subdomain,
              "X-Bytes-Served": String(bytesServed),
              "X-Content-Type-Options": "nosniff",
              "X-Frame-Options": "SAMEORIGIN",
            },
          });
        }
      }
      
      // Fallback: show not found
      return new Response(notFoundPage(subdomain), {
        status: 404,
        headers: { "Content-Type": "text/html" },
      });
      
    } catch (error) {
      console.error("Worker error:", error);
      return new Response(errorPage(), {
        status: 500,
        headers: { "Content-Type": "text/html" },
      });
    }
  },
};

function notFoundPage(subdomain) {
  // Escape subdomain to prevent XSS attacks via malicious subdomain values
  const safeSubdomain = escapeHtml(subdomain);
  
  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>Site Not Found</title>
  <style>
    * { margin: 0; padding: 0; box-sizing: border-box; }
    body {
      font-family: system-ui, -apple-system, sans-serif;
      min-height: 100vh;
      display: flex;
      align-items: center;
      justify-content: center;
      background: linear-gradient(135deg, #1a1a2e 0%, #16213e 100%);
      color: white;
    }
    .container {
      text-align: center;
      padding: 2rem;
    }
    h1 { font-size: 4rem; margin-bottom: 1rem; opacity: 0.9; }
    p { font-size: 1.25rem; opacity: 0.7; margin-bottom: 2rem; }
    a {
      color: #818cf8;
      text-decoration: none;
      padding: 0.75rem 1.5rem;
      border: 1px solid #818cf8;
      border-radius: 0.5rem;
      transition: all 0.2s;
    }
    a:hover { background: #818cf8; color: white; }
    code { background: rgba(255,255,255,0.1); padding: 0.25rem 0.5rem; border-radius: 0.25rem; }
  </style>
</head>
<body>
  <div class="container">
    <h1>404</h1>
    <p>The site <code>${safeSubdomain}</code> doesn't exist or hasn't been published yet.</p>
    <a href="https://${ORIGIN_DOMAIN}">Create your own site →</a>
  </div>
</body>
</html>`;
}

function errorPage() {
  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>Error</title>
  <style>
    body {
      font-family: system-ui, sans-serif;
      min-height: 100vh;
      display: flex;
      align-items: center;
      justify-content: center;
      background: #1a1a2e;
      color: white;
    }
    .container { text-align: center; }
  </style>
</head>
<body>
  <div class="container">
    <h1>Something went wrong</h1>
    <p>Please try again later.</p>
  </div>
</body>
</html>`;
}
