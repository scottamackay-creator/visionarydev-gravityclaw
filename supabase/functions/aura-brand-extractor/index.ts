import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

interface BrandExtractionRequest {
  url?: string;
  imageUrl?: string;
  css?: string;
  projectId?: string;
  saveToBrandProfile?: boolean;
}

interface ExtractedBrand {
  colors: {
    primary: string;
    secondary: string;
    accent: string;
    background: string;
    foreground: string;
  };
  typography: {
    headingFont: string;
    bodyFont: string;
    headingWeight: string;
    bodyWeight: string;
  };
  voiceTone: string[];
  visualStyle: {
    borderRadius: string;
    density: string;
    shadows: string;
  };
  audioStyle: {
    voiceGender: string;
    voicePersona: string;
    musicMood: string;
    pacing: string;
  };
}

const BRAND_CREDIT_COST = 5;

serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const LOVABLE_API_KEY = Deno.env.get("LOVABLE_API_KEY");
    const FIRECRAWL_API_KEY = Deno.env.get("FIRECRAWL_API_KEY");
    
    if (!LOVABLE_API_KEY) {
      throw new Error("LOVABLE_API_KEY not configured");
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

    const body: BrandExtractionRequest = await req.json();
    const { url, imageUrl, css, projectId, saveToBrandProfile } = body;

    if (!url && !imageUrl && !css) {
      throw new Error("Either url, imageUrl, or css is required for brand extraction");
    }

    // Consume credits
    if (userId) {
      const { data: consumed, error: creditError } = await supabase.rpc('consume_credits', {
        p_user_id: userId,
        p_amount: BRAND_CREDIT_COST,
        p_description: 'Brand DNA extraction',
        p_metadata: { url, hasImage: !!imageUrl }
      });
      
      if (creditError || !consumed) {
        return new Response(
          JSON.stringify({ 
            success: false, 
            error: `Insufficient credits. Brand analysis requires ${BRAND_CREDIT_COST} credits.` 
          }),
          { status: 402, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
        );
      }
    }

    let websiteContent = "";
    let extractedStyles = "";

    // Use Firecrawl to scrape website if URL provided
    if (url && FIRECRAWL_API_KEY) {
      try {
        const scrapeResponse = await fetch("https://api.firecrawl.dev/v1/scrape", {
          method: "POST",
          headers: {
            "Authorization": `Bearer ${FIRECRAWL_API_KEY}`,
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            url,
            formats: ["html"],
          }),
        });

        if (scrapeResponse.ok) {
          const scrapeData = await scrapeResponse.json();
          websiteContent = scrapeData.data?.html || "";
          
          // Extract inline styles
          const styleMatches = websiteContent.match(/<style[^>]*>([\s\S]*?)<\/style>/gi);
          if (styleMatches) {
            extractedStyles = styleMatches.join("\n");
          }
        }
      } catch (e) {
        console.log("Firecrawl scrape failed, proceeding with AI analysis:", e);
      }
    }

    // Build analysis prompt
    const analysisPrompt = `Analyze the following brand elements and extract a comprehensive brand DNA profile.

${url ? `Website URL: ${url}` : ""}
${websiteContent ? `\nExtracted HTML (first 5000 chars):\n${websiteContent.substring(0, 5000)}` : ""}
${extractedStyles ? `\nExtracted Styles:\n${extractedStyles.substring(0, 2000)}` : ""}
${css ? `\nProvided CSS:\n${css}` : ""}
${imageUrl ? `\nBrand image/logo URL: ${imageUrl}` : ""}

Extract and return a JSON object with this exact structure:
{
  "colors": {
    "primary": "#hexcolor",
    "secondary": "#hexcolor",
    "accent": "#hexcolor",
    "background": "#hexcolor",
    "foreground": "#hexcolor"
  },
  "typography": {
    "headingFont": "font name",
    "bodyFont": "font name",
    "headingWeight": "weight number",
    "bodyWeight": "weight number"
  },
  "voiceTone": ["adjective1", "adjective2", "adjective3"],
  "visualStyle": {
    "borderRadius": "sharp|rounded|pill",
    "density": "compact|comfortable|spacious",
    "shadows": "none|subtle|dramatic"
  },
  "audioStyle": {
    "voiceGender": "male|female|neutral",
    "voicePersona": "professional|friendly|authoritative|playful",
    "musicMood": "upbeat|calm|dramatic|minimal",
    "pacing": "fast|moderate|slow"
  }
}

Be specific with hex colors extracted from the content. Infer typography from common patterns if not explicit.
For voice/audio, infer from the overall brand personality and tone of the content.

Return ONLY the JSON object, no markdown or explanation.`;

    // Call AI to analyze
    const aiResponse = await fetch("https://ai.gateway.lovable.dev/v1/chat/completions", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${LOVABLE_API_KEY}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        model: "google/gemini-2.5-flash",
        messages: [
          { role: "system", content: "You are a brand analyst expert. Extract brand DNA from websites and design assets. Always respond with valid JSON only." },
          { role: "user", content: analysisPrompt }
        ],
        temperature: 0.3,
      }),
    });

    if (!aiResponse.ok) {
      throw new Error(`AI analysis failed: ${aiResponse.status}`);
    }

    const aiData = await aiResponse.json();
    const content = aiData.choices?.[0]?.message?.content || "";

    // Parse the JSON response
    let extractedBrand: ExtractedBrand;
    try {
      // Clean up potential markdown formatting
      const cleanJson = content.replace(/```json\n?/g, "").replace(/```\n?/g, "").trim();
      extractedBrand = JSON.parse(cleanJson);
    } catch (e) {
      console.error("Failed to parse brand JSON:", content);
      // Return default brand profile
      extractedBrand = {
        colors: {
          primary: "#6366f1",
          secondary: "#8b5cf6",
          accent: "#f59e0b",
          background: "#ffffff",
          foreground: "#1f2937"
        },
        typography: {
          headingFont: "Inter",
          bodyFont: "Inter",
          headingWeight: "700",
          bodyWeight: "400"
        },
        voiceTone: ["professional", "friendly", "modern"],
        visualStyle: {
          borderRadius: "rounded",
          density: "comfortable",
          shadows: "subtle"
        },
        audioStyle: {
          voiceGender: "neutral",
          voicePersona: "professional",
          musicMood: "upbeat",
          pacing: "moderate"
        }
      };
    }

    // Save to brand_profiles if requested
    let savedProfileId: string | null = null;
    if (saveToBrandProfile && userId) {
      const { data: profile, error: saveError } = await supabase
        .from('brand_profiles')
        .insert({
          user_id: userId,
          project_id: projectId || null,
          name: url ? new URL(url).hostname : 'Extracted Brand',
          color_palette: extractedBrand.colors,
          typography: extractedBrand.typography,
          voice_tone: extractedBrand.voiceTone,
          visual_style: extractedBrand.visualStyle,
          audio_style: extractedBrand.audioStyle,
        })
        .select('id')
        .single();

      if (!saveError && profile) {
        savedProfileId = profile.id;
      }
    }

    // Generate CSS variables
    const cssVariables = `
:root {
  --brand-primary: ${extractedBrand.colors.primary};
  --brand-secondary: ${extractedBrand.colors.secondary};
  --brand-accent: ${extractedBrand.colors.accent};
  --brand-background: ${extractedBrand.colors.background};
  --brand-foreground: ${extractedBrand.colors.foreground};
  --brand-heading-font: "${extractedBrand.typography.headingFont}", sans-serif;
  --brand-body-font: "${extractedBrand.typography.bodyFont}", sans-serif;
  --brand-heading-weight: ${extractedBrand.typography.headingWeight};
  --brand-body-weight: ${extractedBrand.typography.bodyWeight};
}`;

    return new Response(
      JSON.stringify({
        success: true,
        brand: extractedBrand,
        cssVariables,
        savedProfileId,
        creditsUsed: BRAND_CREDIT_COST,
        source: url || "uploaded assets"
      }),
      {
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      }
    );
  } catch (error: unknown) {
    const errorMessage = error instanceof Error ? error.message : "Brand extraction failed";
    console.error("Aura Brand Extractor error:", errorMessage);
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
