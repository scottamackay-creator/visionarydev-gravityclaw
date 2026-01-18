import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";
import { encode as base64Encode } from "https://deno.land/std@0.168.0/encoding/base64.ts";
import { trackAgentUsage } from "../_shared/usage-tracker.ts";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

// ElevenLabs voice presets
const VOICE_PRESETS = {
  // Professional voices
  professional_male: { id: "onwK4e9ZLuTAKqWW03F9", name: "Daniel" },
  professional_female: { id: "EXAVITQu4vr4xnSDxMaL", name: "Sarah" },
  
  // Friendly/Casual voices
  friendly_male: { id: "IKne3meq5aSn9XLyUdCD", name: "Charlie" },
  friendly_female: { id: "XrExE9yKIg1WjnnlVkGX", name: "Matilda" },
  
  // Narrator voices
  narrator_deep: { id: "JBFqnCBsd6RMkjVDRZzb", name: "George" },
  narrator_warm: { id: "FGY2WhTYpPnrIDTdsKH5", name: "Laura" },
  
  // Character voices
  energetic: { id: "TX3LPaxmHKxFdv7VOQHJ", name: "Liam" },
  calm: { id: "SAz9YHcvj6GT2YYXdXww", name: "River" },
  authoritative: { id: "nPczCjzI2devNBz1zQrb", name: "Brian" },
};

interface VoiceRequest {
  text: string;
  voicePreset?: keyof typeof VOICE_PRESETS;
  voiceId?: string;
  settings?: {
    stability?: number;
    similarity_boost?: number;
    style?: number;
    speed?: number;
  };
  returnBase64?: boolean;
}

// Credit cost: 3 credits per 1000 characters
function calculateCreditCost(text: string): number {
  return Math.ceil(text.length / 1000) * 3;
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

  const startTime = Date.now();

  try {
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

    const body: VoiceRequest = await req.json();
    const { text, voicePreset, voiceId, settings, returnBase64 } = body;

    if (!text) {
      throw new Error("Text is required");
    }

    if (text.length > 5000) {
      throw new Error("Text exceeds maximum length of 5000 characters");
    }

    // Calculate and consume credits
    const creditCost = calculateCreditCost(text);
    
    if (userId) {
      const { data: consumed, error: creditError } = await supabase.rpc('consume_credits', {
        p_user_id: userId,
        p_amount: creditCost,
        p_description: 'AI voice generation',
        p_metadata: { characters: text.length, voicePreset }
      });
      
      if (creditError || !consumed) {
        return new Response(
          JSON.stringify({ 
            success: false, 
            error: `Insufficient credits. Voice generation requires ${creditCost} credits.` 
          }),
          { status: 402, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
        );
      }
    }

    // Determine voice ID
    const selectedVoiceId = voiceId || 
      (voicePreset && VOICE_PRESETS[voicePreset]?.id) || 
      VOICE_PRESETS.professional_female.id;

    // Prepare voice settings
    const voiceSettings = {
      stability: settings?.stability ?? 0.5,
      similarity_boost: settings?.similarity_boost ?? 0.75,
      style: settings?.style ?? 0.5,
      use_speaker_boost: true,
      speed: settings?.speed ?? 1.0,
    };

    console.log(`Generating voice with ID: ${selectedVoiceId}, text length: ${text.length}`);

    // Call ElevenLabs API
    const response = await fetch(
      `https://api.elevenlabs.io/v1/text-to-speech/${selectedVoiceId}?output_format=mp3_44100_128`,
      {
        method: "POST",
        headers: {
          "xi-api-key": ELEVENLABS_API_KEY,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          text,
          model_id: "eleven_multilingual_v2",
          voice_settings: voiceSettings,
        }),
      }
    );

    if (!response.ok) {
      const errorText = await response.text();
      console.error("ElevenLabs error:", errorText);
      throw new Error(`ElevenLabs API error: ${response.status}`);
    }

    const audioBuffer = await response.arrayBuffer();
    const estimatedDuration = Math.ceil(text.length / 15);

    // Upload to storage and get public URL
    let storageUrl: string | null = null;
    if (userId) {
      storageUrl = await uploadToStorage(supabase, userId, audioBuffer, 'voice');
    }

    // Log the generation with actual storage URL
    if (userId) {
      const styleFingerprint = `voice-${selectedVoiceId}-${voiceSettings.stability}-${voiceSettings.speed}`;
      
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
          assetType: 'voice',
          outcomePositive: true,
          styleFingerprint,
          promptCategory: 'voice_generation',
          styleSignals: {
            voiceId: selectedVoiceId,
            voicePreset,
            settings: voiceSettings,
            textLength: text.length,
          },
        }),
      }).catch(() => {}); // Non-blocking

      supabase.from('generated_media').insert({
        user_id: userId,
        type: 'voice',
        prompt: text.substring(0, 500),
        style: voicePreset || 'custom',
        url: storageUrl || 'audio-generated',
        credits_used: creditCost,
        duration_seconds: estimatedDuration,
        metadata: {
          voiceId: selectedVoiceId,
          settings: voiceSettings,
          characters: text.length
        }
      }).then(() => {}, () => {}); // Non-blocking
    }

    // Track usage
    await trackAgentUsage(supabase, {
      agentId: 'aura',
      agentType: 'domain',
      functionName: 'aura-voice',
      executionTimeMs: Date.now() - startTime,
      success: true,
      userId: userId || undefined,
      bandwidthBytes: audioBuffer.byteLength,
      metadata: { 
        voicePreset, 
        textLength: text.length,
        creditsUsed: creditCost 
      }
    });

    // Return as base64 JSON or raw audio
    if (returnBase64) {
      const base64Audio = base64Encode(audioBuffer);
      return new Response(
        JSON.stringify({
          success: true,
          audioContent: base64Audio,
          audioUrl: storageUrl,
          creditsUsed: creditCost,
          duration: estimatedDuration,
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
    const errorMessage = error instanceof Error ? error.message : "Voice generation failed";
    console.error("Aura Voice error:", errorMessage);
    
    // Track failed usage
    const supabase = createClient(
      Deno.env.get('SUPABASE_URL') ?? '',
      Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') ?? ''
    );
    await trackAgentUsage(supabase, {
      agentId: 'aura',
      agentType: 'domain',
      functionName: 'aura-voice',
      executionTimeMs: Date.now() - startTime,
      success: false,
      errorMessage
    });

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
