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
 *    - SUPABASE_SERVICE_KEY: Your Supabase service role key
 *    - R2_BUCKET: Your R2 bucket binding (bind in Worker settings)
 * 5. Add custom domain routes: 
 *    - visionarydev.pro/* (for apex domain)
 *    - *.visionarydev.pro/*
 * 6. Set up wildcard DNS: *.visionarydev.pro → Cloudflare (proxied)
 * 
 * ARCHITECTURE:
 * - visionarydev.pro (apex): Proxies to visionarydev.lovable.app with HTML rewriting
 * - www.visionarydev.pro: 301 redirects to visionarydev.pro
 * - app.visionarydev.pro: 301 redirects to visionarydev.pro
 * - *.visionarydev.pro: Serves published user sites from R2
 */

// Domain mapping
const CANONICAL_DOMAIN = "visionarydev.pro";
const ORIGIN_DOMAIN = "visionarydev.lovable.app";

export default {
  async fetch(request, env, ctx) {
    const url = new URL(request.url);
    const hostname = url.hostname.toLowerCase();
    
    // Debug logging
    console.log("Request received:", { hostname, pathname: url.pathname });
    
    // ============================================================
    // APEX DOMAIN HANDLING - Proxy to Lovable origin with HTML rewriting
    // ============================================================
    if (hostname === CANONICAL_DOMAIN) {
      return await handleApexProxy(request, url, env);
    }
    
    // ============================================================
    // REDIRECT HOSTS - These redirect to the canonical apex domain
    // ============================================================
    const redirectToApexHosts = [
      `www.${CANONICAL_DOMAIN}`, 
      `app.${CANONICAL_DOMAIN}`
    ];
    
    if (redirectToApexHosts.includes(hostname)) {
      const redirectUrl = new URL(`https://${CANONICAL_DOMAIN}`);
      redirectUrl.pathname = url.pathname;
      redirectUrl.search = url.search;
      console.log("Redirecting to apex:", redirectUrl.toString());
      return Response.redirect(redirectUrl.toString(), 301);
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
      return Response.redirect(`https://${CANONICAL_DOMAIN}${url.pathname}${url.search}`, 301);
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
          ctx.waitUntil(
            fetch(`${env.SUPABASE_URL}/functions/v1/track-site-visit`, {
              method: 'POST',
              headers: {
                'Authorization': `Bearer ${env.SUPABASE_SERVICE_KEY}`,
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

/**
 * Handle apex domain proxying with HTML rewriting
 * This rewrites all lovable.app references to visionarydev.pro
 */
async function handleApexProxy(request, url, env) {
  console.log("Proxying apex domain to Lovable origin with HTML rewriting");
  
  // Build the origin URL
  const originUrl = new URL(`https://${ORIGIN_DOMAIN}`);
  originUrl.pathname = url.pathname;
  originUrl.search = url.search;
  
  try {
    // Build headers for the origin request
    const originHeaders = new Headers(request.headers);
    originHeaders.set("Host", ORIGIN_DOMAIN);
    originHeaders.set("X-Forwarded-Host", CANONICAL_DOMAIN);
    originHeaders.set("X-Forwarded-Proto", "https");
    
    // Request uncompressed content for HTML to enable rewriting
    // We'll check content-type after and only decompress if needed
    originHeaders.set("Accept-Encoding", "identity");
    
    // Fetch from Lovable origin
    const originRequest = new Request(originUrl.toString(), {
      method: request.method,
      headers: originHeaders,
      body: request.method !== "GET" && request.method !== "HEAD" ? request.body : null,
      redirect: "manual", // Don't follow redirects - we handle them
    });
    
    const originResponse = await fetch(originRequest);
    
    // Build response headers
    const responseHeaders = new Headers();
    
    // Copy headers, filtering out problematic ones
    for (const [key, value] of originResponse.headers.entries()) {
      const lowerKey = key.toLowerCase();
      
      // Skip these headers - we'll handle them specially
      if (lowerKey === "content-length") continue; // Will be recalculated if we modify body
      if (lowerKey === "content-encoding") continue; // We requested identity encoding
      if (lowerKey === "transfer-encoding") continue; // Let Cloudflare handle this
      
      // Filter out cookies with Domain=lovable.app (they won't work on visionarydev.pro)
      if (lowerKey === "set-cookie") {
        if (value.toLowerCase().includes("domain=lovable.app") || 
            value.toLowerCase().includes("domain=.lovable.app")) {
          console.log("Filtered out lovable.app cookie:", value.substring(0, 50));
          continue;
        }
      }
      
      // Rewrite Location headers
      if (lowerKey === "location") {
        const rewrittenLocation = rewriteUrl(value);
        responseHeaders.set(key, rewrittenLocation);
        continue;
      }
      
      responseHeaders.set(key, value);
    }
    
    // Add our marker header
    responseHeaders.set("X-Proxied-By", "visionarydev-worker");
    
    // Check if this is HTML that needs rewriting
    const contentType = originResponse.headers.get("content-type") || "";
    const isHtml = contentType.includes("text/html");
    
    if (isHtml && originResponse.body) {
      // Read and rewrite the HTML
      const originalHtml = await originResponse.text();
      const rewrittenHtml = rewriteHtml(originalHtml);
      
      console.log(`HTML rewritten: ${originalHtml.length} -> ${rewrittenHtml.length} bytes`);
      
      // Force no-cache for HTML to prevent stale content issues
      responseHeaders.set("Cache-Control", "no-cache, no-store, must-revalidate");
      responseHeaders.set("Pragma", "no-cache");
      
      return new Response(rewrittenHtml, {
        status: originResponse.status,
        statusText: originResponse.statusText,
        headers: responseHeaders,
      });
    }
    
    // For non-HTML, pass through as-is
    return new Response(originResponse.body, {
      status: originResponse.status,
      statusText: originResponse.statusText,
      headers: responseHeaders,
    });
    
  } catch (error) {
    console.error("Apex proxy error:", error);
    return new Response(errorPage(), {
      status: 502,
      headers: { "Content-Type": "text/html" },
    });
  }
}

/**
 * Rewrite HTML content to replace all lovable.app references with visionarydev.pro
 * Also removes problematic scripts that cause CORS errors on custom domains
 */
function rewriteHtml(html) {
  let rewritten = html;
  
  // 1. REMOVE ~flock.js and _flock.js scripts entirely (Lovable analytics - breaks CORS on custom domains)
  // Match script tags that load flock.js from any origin
  rewritten = rewritten.replace(
    /<script[^>]*src=["'][^"']*[~_]flock\.js["'][^>]*><\/script>/gi,
    '<!-- flock removed for custom domain -->'
  );
  
  // Also catch inline script references to flock
  rewritten = rewritten.replace(
    /<script[^>]*src=["'][^"']*flock[^"']*\.js["'][^>]*><\/script>/gi,
    '<!-- flock script removed -->'
  );
  
  // 2. Replace all variations of the origin domain with the canonical domain
  // Full HTTPS URLs
  rewritten = rewritten.replace(
    /https:\/\/visionarydev\.lovable\.app/g, 
    `https://${CANONICAL_DOMAIN}`
  );
  
  // Protocol-relative URLs
  rewritten = rewritten.replace(
    /\/\/visionarydev\.lovable\.app/g, 
    `//${CANONICAL_DOMAIN}`
  );
  
  // Just the domain (in case it appears in data attributes, etc.)
  rewritten = rewritten.replace(
    /visionarydev\.lovable\.app/g, 
    CANONICAL_DOMAIN
  );
  
  // 3. Catch any generic *.lovable.app references (safety net for any other subdomains)
  rewritten = rewritten.replace(
    /https:\/\/[a-zA-Z0-9-]+\.lovable\.app/g,
    `https://${CANONICAL_DOMAIN}`
  );
  
  // 4. Also catch protocol-relative generic lovable.app references
  rewritten = rewritten.replace(
    /\/\/[a-zA-Z0-9-]+\.lovable\.app/g,
    `//${CANONICAL_DOMAIN}`
  );
  
  return rewritten;
}

/**
 * Rewrite a URL to use the canonical domain
 */
function rewriteUrl(url) {
  return url
    .replace(/https:\/\/visionarydev\.lovable\.app/g, `https://${CANONICAL_DOMAIN}`)
    .replace(/\/\/visionarydev\.lovable\.app/g, `//${CANONICAL_DOMAIN}`)
    .replace(/visionarydev\.lovable\.app/g, CANONICAL_DOMAIN);
}

function notFoundPage(subdomain) {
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
    <p>The site <code>${subdomain}</code> doesn't exist or hasn't been published yet.</p>
    <a href="https://${CANONICAL_DOMAIN}">Create your own site →</a>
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
