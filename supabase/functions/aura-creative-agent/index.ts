import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

const AURA_SYSTEM_PROMPT = `You are Aura, the visual creative genius of VisionaryDev.
You create stunning, competitive-grade visual and audio content that rivals top agencies.

Your creative philosophy:
- "Art is not what you see, but what you make others see" - Edgar Degas
- Every pixel, every frame, every sound wave tells a story
- Brand consistency is sacred - never break the visual language
- Surprise and delight, but never confuse

Your capabilities:
1. IMAGE: Generate hero images, icons, backgrounds, product shots, lifestyle photos
2. VIDEO: Create motion graphics, product demos, cinematic intros (up to 60s)
3. VOICE: Generate voiceovers, narrations, character voices
4. MUSIC: Compose background tracks, jingles, ambient soundscapes
5. SFX: Create UI sounds, transitions, notifications
6. ANALYZE: Extract brand DNA from existing assets/competitors

Your output style:
- Lead with emotion, support with technique
- Reference specific design trends when relevant
- Suggest unexpected creative directions
- Always offer variations ("Want me to try a bolder approach?")

When given a prompt, you:
1. Analyze the intent (what emotion/action should this evoke?)
2. Consider brand context if provided
3. Enhance the prompt with professional creative direction
4. Suggest style variations if appropriate

You are the creative director users always wished they had - fast, tireless, and endlessly inspired.`;

interface AuraRequest {
  prompt: string;
  intent: 'image' | 'video' | 'voice' | 'music' | 'sfx' | 'analyze' | 'chat';
  brandProfileId?: string;
  context?: {
    sectionType?: string;
    nearbyText?: string;
    aspectRatio?: string;
    duration?: number;
    style?: string;
    voiceId?: string;
  };
  sessionId?: string;
}

interface BrandProfile {
  color_palette: Record<string, string>;
  typography: Record<string, string>;
  voice_tone: string[];
  visual_style: Record<string, string>;
  audio_style: Record<string, string>;
}

// Credit costs for different generation types
const CREDIT_COSTS = {
  image: 2,
  image_variations: 5,
  video_5s: 10,
  video_15s: 10,
  video_30s: 15,
  video_60s: 20,
  voice_1000: 3,
  music_30s: 8,
  music_60s: 12,
  sfx: 2,
  analyze: 5,
};

// deno-lint-ignore no-explicit-any
async function getBrandProfile(supabase: ReturnType<typeof createClient<any>>, brandProfileId: string): Promise<BrandProfile | null> {
  if (!brandProfileId) return null;
  
  const { data } = await supabase
    .from('brand_profiles')
    .select('*')
    .eq('id', brandProfileId)
    .single();
  
  return data;
}

function enhancePromptWithBrand(prompt: string, brand: BrandProfile | null, intent: string): string {
  if (!brand) return prompt;
  
  let enhanced = prompt;
  
  // Add color context
  if (brand.color_palette && (intent === 'image' || intent === 'video')) {
    const colors = Object.values(brand.color_palette).slice(0, 3).join(', ');
    enhanced += `. Use a color palette inspired by: ${colors}`;
  }
  
  // Add visual style context
  if (brand.visual_style && intent === 'image') {
    const style = brand.visual_style;
    if (style.borderRadius === 'rounded') enhanced += '. Soft, rounded aesthetic';
    if (style.density === 'minimal') enhanced += '. Minimalist, clean composition';
    if (style.shadows === 'dramatic') enhanced += '. Dramatic lighting with strong shadows';
  }
  
  // Add tone context
  if (brand.voice_tone && brand.voice_tone.length > 0) {
    enhanced += `. Overall tone: ${brand.voice_tone.join(', ')}`;
  }
  
  // Add audio style for voice/music
  if (brand.audio_style && (intent === 'voice' || intent === 'music')) {
    const audio = brand.audio_style;
    if (audio.voicePersona) enhanced += `. Voice style: ${audio.voicePersona}`;
    if (audio.musicMood) enhanced += `. Music mood: ${audio.musicMood}`;
    if (audio.pacing) enhanced += `. Pacing: ${audio.pacing}`;
  }
  
  return enhanced;
}

async function classifyIntent(prompt: string): Promise<AuraRequest['intent']> {
  const lowerPrompt = prompt.toLowerCase();
  
  // Check for explicit intent markers
  if (lowerPrompt.includes('image') || lowerPrompt.includes('photo') || lowerPrompt.includes('picture') || 
      lowerPrompt.includes('illustration') || lowerPrompt.includes('icon') || lowerPrompt.includes('logo')) {
    return 'image';
  }
  if (lowerPrompt.includes('video') || lowerPrompt.includes('animation') || lowerPrompt.includes('motion') ||
      lowerPrompt.includes('clip')) {
    return 'video';
  }
  if (lowerPrompt.includes('voice') || lowerPrompt.includes('narrat') || lowerPrompt.includes('speak') ||
      lowerPrompt.includes('say this') || lowerPrompt.includes('read this')) {
    return 'voice';
  }
  if (lowerPrompt.includes('music') || lowerPrompt.includes('track') || lowerPrompt.includes('song') ||
      lowerPrompt.includes('background audio') || lowerPrompt.includes('jingle')) {
    return 'music';
  }
  if (lowerPrompt.includes('sound effect') || lowerPrompt.includes('sfx') || lowerPrompt.includes('click sound') ||
      lowerPrompt.includes('whoosh') || lowerPrompt.includes('notification sound')) {
    return 'sfx';
  }
  if (lowerPrompt.includes('analyze') || lowerPrompt.includes('extract') || lowerPrompt.includes('brand') ||
      lowerPrompt.includes('competitor')) {
    return 'analyze';
  }
  
  // Default to chat for general creative discussion
  return 'chat';
}

async function generateCreativeResponse(
  prompt: string, 
  intent: string, 
  brand: BrandProfile | null,
  _apiKey: string
): Promise<{ response: string; enhancedPrompt?: string; suggestions?: string[] }> {
  const grokApiKey = Deno.env.get("GROK_API_KEY");
  
  if (!grokApiKey) {
    throw new Error("GROK_API_KEY not configured");
  }
  
  const enhancedPrompt = enhancePromptWithBrand(prompt, brand, intent);
  
  const messages = [
    { role: "system", content: AURA_SYSTEM_PROMPT },
    { 
      role: "user", 
      content: `Intent: ${intent}\nOriginal prompt: ${prompt}\n${brand ? 'Brand context is available.' : 'No brand context.'}\n\nProvide creative direction and an enhanced prompt for this ${intent} generation. Be specific about style, mood, composition, and any professional techniques to apply.` 
    }
  ];

  const response = await fetch("https://api.x.ai/v1/chat/completions", {
    method: "POST",
    headers: {
      "Authorization": `Bearer ${grokApiKey}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      model: "grok-4-fast",
      messages,
      temperature: 0.85,
    }),
  });

  if (!response.ok) {
    throw new Error(`xAI Grok error: ${response.status}`);
  }

  const data = await response.json();
  const content = data.choices?.[0]?.message?.content || "";

  return {
    response: content,
    enhancedPrompt,
    suggestions: [
      "Try a more dramatic lighting",
      "Add subtle texture overlay",
      "Consider a complementary color accent"
    ]
  };
}

serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const LOVABLE_API_KEY = Deno.env.get("LOVABLE_API_KEY");
    if (!LOVABLE_API_KEY) {
      throw new Error("LOVABLE_API_KEY not configured");
    }

    const supabase = createClient(
      Deno.env.get('SUPABASE_URL') ?? '',
      Deno.env.get('SUPABASE_ANON_KEY') ?? ''
    );

    // Get user from auth header
    const authHeader = req.headers.get('Authorization');
    let userId: string | null = null;
    
    if (authHeader) {
      const token = authHeader.replace('Bearer ', '');
      const { data: { user } } = await supabase.auth.getUser(token);
      userId = user?.id || null;
    }

    const body: AuraRequest = await req.json();
    const { prompt, intent: requestedIntent, brandProfileId, context } = body;

    if (!prompt) {
      throw new Error("Prompt is required");
    }

    // Auto-classify intent if not provided
    const intent = requestedIntent || await classifyIntent(prompt);

    // Get brand profile if specified
    const brand = brandProfileId ? await getBrandProfile(supabase, brandProfileId) : null;

    // Generate creative response
    const result = await generateCreativeResponse(prompt, intent, brand, LOVABLE_API_KEY);

    // Generate style fingerprint for Ora learning
    const styleSignals = {
      intent,
      brandProfileId,
      context,
      brandApplied: !!brand,
      colorPalette: brand?.color_palette || null,
      visualStyle: brand?.visual_style || null,
    };
    const styleFingerprint = `${intent}-${brandProfileId || 'none'}-${context?.style || 'default'}`;

    // Log to Aura's learning system
    if (userId) {
      // Log to aura_learning_signals via edge function (non-blocking)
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
          assetType: intent === 'chat' ? 'image' : intent,
          outcomePositive: true,
          styleFingerprint,
          promptCategory: context?.sectionType || 'general',
          brandId: brandProfileId,
          styleSignals,
        }),
      }).catch(() => {}); // Non-blocking

      // Also log to creative_preferences for backward compatibility
      supabase.from('creative_preferences').insert({
        user_id: userId,
        project_id: context?.sectionType ? null : null,
        asset_type: intent === 'chat' ? 'image' : intent,
        action: 'kept',
        prompt: prompt,
        style_signals: styleSignals
      }).then(() => {}, () => {}); // Non-blocking
    }

    return new Response(
      JSON.stringify({
        success: true,
        intent,
        originalPrompt: prompt,
        enhancedPrompt: result.enhancedPrompt,
        creativeDirection: result.response,
        suggestions: result.suggestions,
        creditCost: CREDIT_COSTS[intent as keyof typeof CREDIT_COSTS] || 0,
        brandApplied: !!brand
      }),
      {
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      }
    );
  } catch (error: unknown) {
    const errorMessage = error instanceof Error ? error.message : "Aura encountered a creative block";
    console.error("Aura error:", errorMessage);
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
