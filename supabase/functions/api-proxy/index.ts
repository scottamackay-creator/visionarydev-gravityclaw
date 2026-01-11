/**
 * API Proxy Edge Function
 * Securely proxies requests to external APIs, injecting secrets from environment
 */

import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "GET, POST, PUT, DELETE, PATCH, OPTIONS",
};

interface ProxyRequest {
  // The target API URL to call
  targetUrl: string;
  // HTTP method
  method?: "GET" | "POST" | "PUT" | "DELETE" | "PATCH";
  // Request headers (API key will be injected automatically if matching secret exists)
  headers?: Record<string, string>;
  // Request body for POST/PUT/PATCH
  body?: unknown;
  // Secret name to inject as Authorization header (e.g., "OPENAI_API_KEY")
  secretName?: string;
  // Header name for the secret (default: "Authorization")
  secretHeader?: string;
  // Prefix for the secret value (e.g., "Bearer " for OAuth)
  secretPrefix?: string;
}

// Map of known services to their secret configurations
const KNOWN_SERVICES: Record<string, { 
  secretName: string; 
  headerName: string; 
  prefix: string;
  baseUrl?: string;
}> = {
  openai: {
    secretName: "OPENAI_API_KEY",
    headerName: "Authorization",
    prefix: "Bearer ",
    baseUrl: "https://api.openai.com",
  },
  anthropic: {
    secretName: "ANTHROPIC_API_KEY",
    headerName: "x-api-key",
    prefix: "",
    baseUrl: "https://api.anthropic.com",
  },
  stripe: {
    secretName: "STRIPE_SECRET_KEY",
    headerName: "Authorization",
    prefix: "Bearer ",
    baseUrl: "https://api.stripe.com",
  },
  weather: {
    secretName: "OPENWEATHER_API_KEY",
    headerName: "",
    prefix: "",
    baseUrl: "https://api.openweathermap.org",
  },
  github: {
    secretName: "GITHUB_TOKEN",
    headerName: "Authorization",
    prefix: "token ",
    baseUrl: "https://api.github.com",
  },
  sendgrid: {
    secretName: "SENDGRID_API_KEY",
    headerName: "Authorization",
    prefix: "Bearer ",
    baseUrl: "https://api.sendgrid.com",
  },
  twilio: {
    secretName: "TWILIO_AUTH_TOKEN",
    headerName: "Authorization",
    prefix: "Basic ",
    baseUrl: "https://api.twilio.com",
  },
};

/**
 * Detect which service the target URL belongs to
 */
function detectService(url: string): string | null {
  const urlLower = url.toLowerCase();
  
  for (const [service, config] of Object.entries(KNOWN_SERVICES)) {
    if (config.baseUrl && urlLower.includes(new URL(config.baseUrl).hostname)) {
      return service;
    }
  }
  
  // Try to detect from URL patterns
  if (urlLower.includes("openai.com")) return "openai";
  if (urlLower.includes("anthropic.com")) return "anthropic";
  if (urlLower.includes("stripe.com")) return "stripe";
  if (urlLower.includes("openweathermap.org")) return "weather";
  if (urlLower.includes("github.com") || urlLower.includes("api.github.com")) return "github";
  if (urlLower.includes("sendgrid.com")) return "sendgrid";
  if (urlLower.includes("twilio.com")) return "twilio";
  
  return null;
}

Deno.serve(async (req) => {
  // Handle CORS preflight
  if (req.method === "OPTIONS") {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    // Verify authentication
    const authHeader = req.headers.get("Authorization");
    if (!authHeader) {
      return new Response(
        JSON.stringify({ error: "Missing authorization header" }),
        { status: 401, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    // Create Supabase client and verify user
    const supabaseUrl = Deno.env.get("SUPABASE_URL")!;
    const supabaseAnonKey = Deno.env.get("SUPABASE_ANON_KEY")!;
    const supabase = createClient(supabaseUrl, supabaseAnonKey, {
      global: { headers: { Authorization: authHeader } },
    });

    const token = authHeader.replace("Bearer ", "");
    const { data: claimsData, error: claimsError } = await supabase.auth.getClaims(token);
    if (claimsError || !claimsData?.claims) {
      return new Response(
        JSON.stringify({ error: "Unauthorized" }),
        { status: 401, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    // Parse request body
    const body: ProxyRequest = await req.json();
    const { 
      targetUrl, 
      method = "GET", 
      headers: customHeaders = {}, 
      body: requestBody,
      secretName,
      secretHeader = "Authorization",
      secretPrefix = "Bearer "
    } = body;

    if (!targetUrl) {
      return new Response(
        JSON.stringify({ error: "Missing targetUrl" }),
        { status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    // Validate URL
    let parsedUrl: URL;
    try {
      parsedUrl = new URL(targetUrl);
    } catch {
      return new Response(
        JSON.stringify({ error: "Invalid targetUrl" }),
        { status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    // Build headers for the proxy request
    const proxyHeaders: Record<string, string> = {
      "Content-Type": "application/json",
      ...customHeaders,
    };

    // Inject API key from secrets
    let apiKey: string | undefined;
    
    if (secretName) {
      // Use explicitly provided secret name
      apiKey = Deno.env.get(secretName);
    } else {
      // Auto-detect service and get appropriate secret
      const service = detectService(targetUrl);
      if (service && KNOWN_SERVICES[service]) {
        const config = KNOWN_SERVICES[service];
        apiKey = Deno.env.get(config.secretName);
        
        if (apiKey) {
          if (config.headerName) {
            proxyHeaders[config.headerName] = `${config.prefix}${apiKey}`;
          } else {
            // For services like weather API, append to URL
            const separator = parsedUrl.search ? "&" : "?";
            parsedUrl = new URL(`${parsedUrl.toString()}${separator}appid=${apiKey}`);
          }
        }
      }
    }

    // If explicit secret was provided, add it to headers
    if (secretName && apiKey) {
      proxyHeaders[secretHeader] = `${secretPrefix}${apiKey}`;
    }

    // Check if API key was found when it seems required
    if (!apiKey && (secretName || detectService(targetUrl))) {
      const detectedService = detectService(targetUrl);
      const requiredSecret = secretName || (detectedService && KNOWN_SERVICES[detectedService]?.secretName);
      
      return new Response(
        JSON.stringify({ 
          error: "API key not configured",
          message: `Please add the ${requiredSecret || 'API'} secret to use this service.`,
          secretRequired: requiredSecret,
        }),
        { status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    // Make the proxy request
    const fetchOptions: RequestInit = {
      method,
      headers: proxyHeaders,
    };

    if (requestBody && ["POST", "PUT", "PATCH"].includes(method)) {
      fetchOptions.body = JSON.stringify(requestBody);
    }

    console.log(`[API Proxy] ${method} ${parsedUrl.toString()}`);

    const response = await fetch(parsedUrl.toString(), fetchOptions);
    
    // Get response data
    const contentType = response.headers.get("content-type") || "";
    let responseData: unknown;
    
    if (contentType.includes("application/json")) {
      responseData = await response.json();
    } else {
      responseData = await response.text();
    }

    // Return the response
    return new Response(
      JSON.stringify({
        status: response.status,
        statusText: response.statusText,
        data: responseData,
      }),
      {
        status: response.ok ? 200 : response.status,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      }
    );

  } catch (error) {
    // Log detailed error server-side only
    console.error("[API Proxy Error]", error);
    
    // Return generic error to client - never expose internal details
    return new Response(
      JSON.stringify({ 
        error: "Request failed. Please try again.",
        code: "PROXY_ERROR",
      }),
      { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  }
});
