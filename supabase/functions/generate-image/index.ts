import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";
import { checkRateLimit, getUserTier, getClientIP, rateLimitResponse } from "../_shared/rate-limiter.ts";
import { logAudit } from "../_shared/audit-logger.ts";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

interface ImageGenerationRequest {
  prompt: string;
  style?: 'hero' | 'icon' | 'background' | 'illustration' | 'photo';
  aspectRatio?: '1:1' | '16:9' | '4:3' | '9:16';
}

serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    // Rate limiting and credit consumption
    const clientIP = getClientIP(req);
    const authHeader = req.headers.get('Authorization');
    let userId: string | null = null;
    
    if (authHeader) {
      const supabase = createClient(
        Deno.env.get('SUPABASE_URL') ?? '',
        Deno.env.get('SUPABASE_ANON_KEY') ?? ''
      );
      const token = authHeader.replace('Bearer ', '');
      const { data: { user } } = await supabase.auth.getUser(token);
      userId = user?.id || null;
    }
    
    const tier = userId ? await getUserTier(userId) : 'free';
    const rateCheck = await checkRateLimit(userId || clientIP, 'generate-image', tier, true);
    if (!rateCheck.allowed) {
      return rateLimitResponse(rateCheck);
    }

    // Try Cloudflare Workers AI first
    const CF_ACCOUNT_ID = Deno.env.get("CF_ACCOUNT_ID");
    const CF_API_TOKEN = Deno.env.get("CF_API_TOKEN");

    const { prompt, style = 'illustration', aspectRatio = '16:9' }: ImageGenerationRequest = await req.json();

    if (!prompt) {
      throw new Error("Prompt is required");
    }
    
    // Consume credits
    if (userId) {
      const supabase = createClient(
        Deno.env.get('SUPABASE_URL') ?? '',
        Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') ?? ''
      );
      
      const { data: consumed, error: creditError } = await supabase.rpc('consume_credits', {
        p_user_id: userId,
        p_amount: 2,
        p_description: 'AI image generation',
        p_metadata: { style, aspectRatio }
      });
      
      if (creditError || !consumed) {
        return new Response(
          JSON.stringify({ success: false, error: 'Insufficient credits. You need 2 credits to generate an image.' }),
          { status: 402, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
        );
      }
      
      await logAudit({
        action: 'generate_image',
        actor_id: userId,
        resource_type: 'ai',
        metadata: { prompt: prompt.substring(0, 100), style }
      });
    }

    // Enhance prompt based on style
    const stylePrompts: Record<string, string> = {
      hero: "Ultra high quality hero image, cinematic lighting, professional photography, 16:9 aspect ratio",
      icon: "Clean minimal icon design, flat design, vector style, simple geometric shapes, solid background",
      background: "Seamless pattern, abstract background, subtle gradient, minimalist design",
      illustration: "Modern digital illustration, vibrant colors, clean lines, professional artwork",
      photo: "Professional photography, high resolution, sharp focus, natural lighting",
    };

    const enhancedPrompt = `${prompt}. ${stylePrompts[style] || stylePrompts.illustration}. Aspect ratio: ${aspectRatio}.`;

    console.log("Generating image with prompt:", enhancedPrompt);

    // Use Cloudflare Workers AI for image generation
    if (CF_ACCOUNT_ID && CF_API_TOKEN) {
      console.log("Using Cloudflare Workers AI for image generation");
      
      const cfResponse = await fetch(
        `https://api.cloudflare.com/client/v4/accounts/${CF_ACCOUNT_ID}/ai/run/@cf/stabilityai/stable-diffusion-xl-base-1.0`,
        {
          method: 'POST',
          headers: {
            'Authorization': `Bearer ${CF_API_TOKEN}`,
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({
            prompt: enhancedPrompt,
            num_steps: 20,
          }),
        }
      );

      if (cfResponse.ok) {
        // Convert the binary response to base64
        const imageBuffer = await cfResponse.arrayBuffer();
        const base64Image = btoa(String.fromCharCode(...new Uint8Array(imageBuffer)));
        const imageUrl = `data:image/png;base64,${base64Image}`;

        return new Response(
          JSON.stringify({
            success: true,
            imageUrl,
            description: `Generated ${style} image`,
            prompt: enhancedPrompt,
            provider: 'cloudflare',
          }),
          {
            headers: { ...corsHeaders, "Content-Type": "application/json" },
          }
        );
      } else {
        console.error("Cloudflare AI error:", await cfResponse.text());
      }
    }

    // Fallback error if no provider is available
    throw new Error("No image generation provider configured. Please add CF_ACCOUNT_ID and CF_API_TOKEN to secrets.");

  } catch (error: unknown) {
    const errorMessage = error instanceof Error ? error.message : "Failed to generate image";
    console.error("Image generation error:", errorMessage);
    return new Response(
      JSON.stringify({
        success: false,
        error: errorMessage,
      }),
      {
        status: 500,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      }
    );
  }
});
