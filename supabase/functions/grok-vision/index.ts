import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { grokVision } from "../_shared/xai-client.ts";

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

serve(async (req) => {
  // Handle CORS preflight
  if (req.method === 'OPTIONS') {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const { image, instruction } = await req.json();

    if (!image) {
      return new Response(
        JSON.stringify({ error: 'Image is required' }),
        { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    const systemPrompt = `You are an expert UI/UX designer and web developer. Analyze the provided image and describe the design in detail so it can be recreated.

Focus on:
1. Layout structure (grid, flexbox, positioning)
2. Color scheme (exact colors when visible, general palette)
3. Typography (font styles, sizes, weights)
4. Spacing and alignment
5. Visual effects (shadows, gradients, borders, rounded corners)
6. Interactive elements (buttons, forms, navigation)
7. Responsive considerations

Provide your analysis as a detailed description that a developer could use to recreate this design.
Also provide specific CSS properties and HTML structure recommendations.`;

    const description = await grokVision(
      image,
      instruction || 'Analyze this design and describe how to recreate it as a web component.',
      { system: systemPrompt, maxTokens: 2000 }
    );

    // Generate a structured prompt for the main chat
    const structuredPrompt = `Based on the uploaded image, here's the design analysis:

${description}

Please create a component that matches this design as closely as possible. Use modern CSS with Tailwind classes, proper semantic HTML, and ensure it's responsive.`;

    return new Response(
      JSON.stringify({
        description: structuredPrompt,
        rawAnalysis: description,
      }),
      { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );
  } catch (error: unknown) {
    const errorMessage = error instanceof Error ? error.message : 'Unknown error';
    console.error('Vision analysis error:', errorMessage);
    
    return new Response(
      JSON.stringify({ error: errorMessage }),
      { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );
  }
});
