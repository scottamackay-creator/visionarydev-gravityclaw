import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";
import { encode as base64Encode } from "https://deno.land/std@0.168.0/encoding/base64.ts";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

// Music genre/mood presets with enhanced prompts
const MUSIC_PRESETS = {
  corporate: "Professional corporate background music, upbeat and inspiring, suitable for business presentations",
  cinematic: "Cinematic orchestral music, epic and emotional, film trailer style",
  upbeat: "Upbeat positive music, energetic and happy, perfect for advertisements",
  ambient: "Calm ambient background music, relaxing and atmospheric, suitable for meditation or focus",
  electronic: "Modern electronic music, dynamic and engaging, tech-forward sound",
  acoustic: "Warm acoustic guitar music, organic and authentic, indie folk style",
  jazz: "Smooth jazz background music, sophisticated and relaxed, lounge atmosphere",
  epic: "Epic dramatic music, powerful and intense, action movie style",
  minimal: "Minimal electronic music, subtle and modern, clean and simple",
  playful: "Playful and fun music, lighthearted and cheerful, perfect for apps and games",
};

interface MusicRequest {
  prompt: string;
  preset?: keyof typeof MUSIC_PRESETS;
  duration?: number; // seconds, default 30
  returnBase64?: boolean;
}

// Credit cost based on duration
function calculateCreditCost(duration: number): number {
  if (duration <= 30) return 8;
  if (duration <= 60) return 12;
  return 15;
}

// Upload audio to storage and return public URL
// deno-lint-ignore no-explicit-any
async function uploadToStorage(
  supabase: ReturnType<typeof createClient<any>>,
  userId: string,
  audioBuffer: ArrayBuffer,
  type: string
): Promise<string | null> {
  try {
    const filename = `${userId}/${type}_${Date.now()}.mp3`;
    
    const { data, error } = await supabase.storage
      .from('generated-audio')
      .upload(filename, audioBuffer, {
        contentType: 'audio/mpeg',
        cacheControl: '3600',
      });

    if (error) {
      console.error('Storage upload error:', error);
      return null;
    }

    const { data: urlData } = supabase.storage
      .from('generated-audio')
      .getPublicUrl(data.path);

    return urlData.publicUrl;
  } catch (err) {
    console.error('Upload failed:', err);
    return null;
  }
}

serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    // Check AI kill switch before processing
    const supabaseCheck = createClient(
      Deno.env.get('SUPABASE_URL') ?? '',
      Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') ?? ''
    );
    
    const { data: killSwitch } = await supabaseCheck
      .from("platform_config")
      .select("value")
      .eq("key", "ai_functions_enabled")
      .single();
    
    if (killSwitch?.value === "false" || killSwitch?.value === false) {
      console.log("[aura-music] AI functions disabled via kill switch");
      return new Response(
        JSON.stringify({ success: false, error: "AI functions are disabled", disabled: true }),
        { status: 503, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    const ELEVENLABS_API_KEY = Deno.env.get("ELEVENLABS_API_KEY");
    if (!ELEVENLABS_API_KEY) {
      return new Response(
        JSON.stringify({
          success: false,
          error: "ElevenLabs API key not configured. Please add ELEVENLABS_API_KEY secret.",
          needsSetup: true
        }),
        {
          status: 400,
          headers: { ...corsHeaders, "Content-Type": "application/json" },
        }
      );
    }

    const supabase = createClient(
      Deno.env.get('SUPABASE_URL') ?? '',
      Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') ?? ''
    );

    // Get user from auth header
    const authHeader = req.headers.get('Authorization');
    let userId: string | null = null;
    
    if (authHeader) {
      const anonClient = createClient(
        Deno.env.get('SUPABASE_URL') ?? '',
        Deno.env.get('SUPABASE_ANON_KEY') ?? ''
      );
      const token = authHeader.replace('Bearer ', '');
      const { data: { user } } = await anonClient.auth.getUser(token);
      userId = user?.id || null;
    }

    const body: MusicRequest = await req.json();
    const { prompt, preset, duration = 30, returnBase64 } = body;

    if (!prompt && !preset) {
      throw new Error("Either prompt or preset is required");
    }

    // Build the full prompt
    let fullPrompt = prompt || "";
    if (preset && MUSIC_PRESETS[preset]) {
      fullPrompt = MUSIC_PRESETS[preset] + (prompt ? `. ${prompt}` : "");
    }

    // Calculate and consume credits
    const creditCost = calculateCreditCost(duration);
    
    if (userId) {
      const { data: consumed, error: creditError } = await supabase.rpc('consume_credits', {
        p_user_id: userId,
        p_amount: creditCost,
        p_description: 'AI music generation',
        p_metadata: { duration, preset }
      });
      
      if (creditError || !consumed) {
        return new Response(
          JSON.stringify({ 
            success: false, 
            error: `Insufficient credits. Music generation requires ${creditCost} credits.` 
          }),
          { status: 402, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
        );
      }
    }

    console.log(`Generating music: "${fullPrompt.substring(0, 100)}..." for ${duration}s`);

    // Call ElevenLabs Music API
    const response = await fetch(
      "https://api.elevenlabs.io/v1/music",
      {
        method: "POST",
        headers: {
          "xi-api-key": ELEVENLABS_API_KEY,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          prompt: fullPrompt,
          duration_seconds: duration,
        }),
      }
    );

    if (!response.ok) {
      const errorText = await response.text();
      console.error("ElevenLabs Music error:", errorText);
      throw new Error(`ElevenLabs Music API error: ${response.status}`);
    }

    const audioBuffer = await response.arrayBuffer();

    // Upload to storage and get public URL
    let storageUrl: string | null = null;
    if (userId) {
      storageUrl = await uploadToStorage(supabase, userId, audioBuffer, 'music');
    }

    // Log the generation with actual storage URL
    if (userId) {
      const styleFingerprint = `music-${preset || 'custom'}-${duration}s`;
      
      // Log to Aura's learning system
      fetch(`${Deno.env.get('SUPABASE_URL')}/functions/v1/aura-evolve`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')}`,
        },
        body: JSON.stringify({
          action: 'log_signal',
          userId,
          signalType: 'kept',
          assetType: 'music',
          outcomePositive: true,
          styleFingerprint,
          promptCategory: preset || 'custom_music',
          styleSignals: {
            preset,
            duration,
            promptUsed: fullPrompt.substring(0, 200),
          },
        }),
      }).catch(() => {}); // Non-blocking

      supabase.from('generated_media').insert({
        user_id: userId,
        type: 'music',
        prompt: fullPrompt.substring(0, 500),
        style: preset || 'custom',
        url: storageUrl || 'audio-generated',
        credits_used: creditCost,
        duration_seconds: duration,
        metadata: {
          preset,
          originalPrompt: prompt
        }
      }).then(() => {}, () => {}); // Non-blocking
    }

    // Return as base64 JSON or raw audio
    if (returnBase64) {
      const base64Audio = base64Encode(audioBuffer);
      return new Response(
        JSON.stringify({
          success: true,
          audioContent: base64Audio,
          audioUrl: storageUrl,
          creditsUsed: creditCost,
          duration,
          prompt: fullPrompt,
        }),
        {
          headers: { ...corsHeaders, "Content-Type": "application/json" },
        }
      );
    }

    // Return raw audio
    return new Response(audioBuffer, {
      headers: {
        ...corsHeaders,
        "Content-Type": "audio/mpeg",
        "X-Audio-Url": storageUrl || "",
      },
    });
  } catch (error: unknown) {
    const errorMessage = error instanceof Error ? error.message : "Music generation failed";
    console.error("Aura Music error:", errorMessage);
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
