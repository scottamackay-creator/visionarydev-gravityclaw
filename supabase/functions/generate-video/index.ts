import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";
import { checkRateLimit, getUserTier, getClientIP, rateLimitResponse } from "../_shared/rate-limiter.ts";
import { logAudit } from "../_shared/audit-logger.ts";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

interface VideoGenerationRequest {
  prompt: string;
  duration?: number;
  style?: string;
  aspectRatio?: string;
}

// Credit costs based on duration
function getCreditCost(duration: number): number {
  if (duration <= 15) return 10;
  if (duration <= 30) return 15;
  return 20;
}

serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response(null, { headers: corsHeaders });
  }

  try {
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
    
    // Rate limiting
    const tier = userId ? await getUserTier(userId) : 'free';
    const rateCheck = await checkRateLimit(userId || clientIP, 'generate-video', tier, true);
    if (!rateCheck.allowed) {
      return rateLimitResponse(rateCheck);
    }

    const LOVABLE_API_KEY = Deno.env.get("LOVABLE_API_KEY");
    if (!LOVABLE_API_KEY) {
      throw new Error("LOVABLE_API_KEY not configured");
    }

    const { prompt, duration = 5, style = 'cinematic', aspectRatio = '16:9' }: VideoGenerationRequest = await req.json();

    if (!prompt) {
      throw new Error("Prompt is required");
    }
    
    const creditCost = getCreditCost(duration);
    
    // Consume credits
    if (userId) {
      const supabase = createClient(
        Deno.env.get('SUPABASE_URL') ?? '',
        Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') ?? ''
      );
      
      const { data: consumed, error: creditError } = await supabase.rpc('consume_credits', {
        p_user_id: userId,
        p_amount: creditCost,
        p_description: `AI video generation (${duration}s)`,
        p_metadata: { style, aspectRatio, duration }
      });
      
      if (creditError || !consumed) {
        return new Response(
          JSON.stringify({ 
            success: false, 
            error: `Insufficient credits. You need ${creditCost} credits to generate a ${duration}s video.` 
          }),
          { status: 402, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
        );
      }
      
      await logAudit({
        action: 'generate_video',
        actor_id: userId,
        resource_type: 'ai',
        metadata: { prompt: prompt.substring(0, 100), style, duration }
      });
    }

    // Style-specific video prompts
    const stylePrompts: Record<string, string> = {
      cinematic: "Cinematic footage, professional cinematography, smooth camera movement, high production value",
      product: "Product showcase, clean background, professional lighting, 360 degree rotation, commercial quality",
      abstract: "Abstract motion graphics, flowing particles, smooth transitions, mesmerizing movement",
      timelapse: "Time-lapse photography, dynamic sky, changing light, compressed time, natural movement",
    };

    const enhancedPrompt = `Create a ${duration}-second video: ${prompt}. ${stylePrompts[style] || stylePrompts.cinematic}. Aspect ratio: ${aspectRatio}.`;

    console.log("Generating video with prompt:", enhancedPrompt);

    // For now, we'll use image generation as a placeholder since video generation
    // requires specific video AI models. In production, this would integrate with
    // a video generation API like Runway, Luma, or Pika.
    
    // Generate a thumbnail/preview image first
    const response = await fetch("https://ai.gateway.lovable.dev/v1/chat/completions", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${LOVABLE_API_KEY}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        model: "google/gemini-2.5-flash-image-preview",
        messages: [
          {
            role: "user",
            content: `Create a still frame from a video: ${prompt}. ${stylePrompts[style] || stylePrompts.cinematic}`,
          },
        ],
        modalities: ["image", "text"],
      }),
    });

    if (!response.ok) {
      const errorText = await response.text();
      console.error("AI Gateway error:", errorText);
      throw new Error(`AI Gateway error: ${response.status}`);
    }

    const data = await response.json();
    const thumbnailUrl = data.choices?.[0]?.message?.images?.[0]?.image_url?.url;

    if (!thumbnailUrl) {
      throw new Error("Failed to generate video preview");
    }

    // In a full implementation, we would:
    // 1. Start an async video generation job
    // 2. Store the job ID in a database
    // 3. Return the job ID for polling
    // 4. The check-video-status endpoint would poll the video API
    
    // For now, we return the image as a "video" placeholder
    // with a note that full video generation can be implemented with video AI APIs
    
    return new Response(
      JSON.stringify({
        success: true,
        videoUrl: thumbnailUrl, // In production, this would be the actual video URL
        thumbnailUrl,
        jobId: null, // No async job for now
        message: "Video generation is simulated. Full video AI integration coming soon.",
        prompt: enhancedPrompt,
        duration,
      }),
      {
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      }
    );
  } catch (error: unknown) {
    const errorMessage = error instanceof Error ? error.message : "Failed to generate video";
    console.error("Video generation error:", errorMessage);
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
