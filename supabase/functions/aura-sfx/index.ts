import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";
import { encode as base64Encode } from "https://deno.land/std@0.168.0/encoding/base64.ts";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

// Sound effect presets with optimized prompts
const SFX_PRESETS = {
  // UI Sounds
  click: "Clean digital button click, subtle and satisfying UI feedback sound",
  hover: "Soft subtle hover sound effect, gentle UI interaction",
  success: "Positive success chime, bright and celebratory notification sound",
  error: "Gentle error notification sound, not jarring but attention-getting",
  notification: "Pleasant notification sound, modern app alert",
  toggle: "Satisfying toggle switch sound, mechanical click",
  
  // Transitions
  whoosh: "Fast whoosh transition sound, smooth and dynamic",
  slide: "Smooth sliding transition sound, gentle swoosh",
  pop: "Playful pop sound effect, bouncy and fun",
  reveal: "Magical reveal sound, sparkle and shimmer",
  
  // Ambient
  typing: "Soft keyboard typing sounds, mechanical keys",
  loading: "Subtle loading sound, gentle pulse",
  
  // Actions
  send: "Message sent whoosh sound, quick and satisfying",
  receive: "Message received notification, subtle ping",
  complete: "Task completion celebration sound, achievement unlocked",
  delete: "Soft delete sound, paper crumple or digital fade",
  
  // Nature/Ambient
  water_drop: "Single water droplet sound, clean and pure",
  wind: "Gentle breeze sound effect, soft and natural",
  birds: "Morning birds chirping, peaceful nature ambiance",
};

interface SfxRequest {
  prompt: string;
  preset?: keyof typeof SFX_PRESETS;
  duration?: number; // 0.5 to 22 seconds
  promptInfluence?: number; // 0 to 1
  returnBase64?: boolean;
}

// Fixed credit cost for SFX
const SFX_CREDIT_COST = 2;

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
      console.log("[aura-sfx] AI functions disabled via kill switch");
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

    const body: SfxRequest = await req.json();
    const { prompt, preset, duration, promptInfluence = 0.3, returnBase64 } = body;

    if (!prompt && !preset) {
      throw new Error("Either prompt or preset is required");
    }

    // Build the full prompt
    let fullPrompt = prompt || "";
    if (preset && SFX_PRESETS[preset]) {
      fullPrompt = SFX_PRESETS[preset] + (prompt ? `. ${prompt}` : "");
    }

    // Consume credits
    if (userId) {
      const { data: consumed, error: creditError } = await supabase.rpc('consume_credits', {
        p_user_id: userId,
        p_amount: SFX_CREDIT_COST,
        p_description: 'AI sound effect generation',
        p_metadata: { preset, duration }
      });
      
      if (creditError || !consumed) {
        return new Response(
          JSON.stringify({ 
            success: false, 
            error: `Insufficient credits. Sound effect generation requires ${SFX_CREDIT_COST} credits.` 
          }),
          { status: 402, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
        );
      }
    }

    console.log(`Generating SFX: "${fullPrompt.substring(0, 100)}..."`);

    // Prepare request body - note: SFX API uses 'text' not 'prompt'
    const requestBody: Record<string, unknown> = {
      text: fullPrompt,
      prompt_influence: promptInfluence,
    };

    // Only add duration if specified (otherwise API auto-determines)
    if (duration !== undefined) {
      requestBody.duration_seconds = Math.min(Math.max(duration, 0.5), 22);
    }

    // Call ElevenLabs Sound Effects API
    const response = await fetch(
      "https://api.elevenlabs.io/v1/sound-generation",
      {
        method: "POST",
        headers: {
          "xi-api-key": ELEVENLABS_API_KEY,
          "Content-Type": "application/json",
        },
        body: JSON.stringify(requestBody),
      }
    );

    if (!response.ok) {
      const errorText = await response.text();
      console.error("ElevenLabs SFX error:", errorText);
      throw new Error(`ElevenLabs SFX API error: ${response.status}`);
    }

    const audioBuffer = await response.arrayBuffer();

    // Upload to storage and get public URL
    let storageUrl: string | null = null;
    if (userId) {
      storageUrl = await uploadToStorage(supabase, userId, audioBuffer, 'sfx');
    }

    // Log the generation with actual storage URL
    if (userId) {
      const styleFingerprint = `sfx-${preset || 'custom'}-${promptInfluence}`;
      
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
          assetType: 'sfx',
          outcomePositive: true,
          styleFingerprint,
          promptCategory: preset || 'custom_sfx',
          styleSignals: {
            preset,
            duration,
            promptInfluence,
            promptUsed: fullPrompt.substring(0, 200),
          },
        }),
      }).catch(() => {}); // Non-blocking

      supabase.from('generated_media').insert({
        user_id: userId,
        type: 'sfx',
        prompt: fullPrompt.substring(0, 500),
        style: preset || 'custom',
        url: storageUrl || 'audio-generated',
        credits_used: SFX_CREDIT_COST,
        duration_seconds: duration || 2,
        metadata: {
          preset,
          originalPrompt: prompt,
          promptInfluence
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
          creditsUsed: SFX_CREDIT_COST,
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
    const errorMessage = error instanceof Error ? error.message : "Sound effect generation failed";
    console.error("Aura SFX error:", errorMessage);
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
