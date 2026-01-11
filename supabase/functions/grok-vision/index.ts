import { serve } from "https://deno.land/std@0.168.0/http/server.ts";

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

    // Use Lovable AI Gateway with vision model
    const response = await fetch('https://ai.gateway.lovable.dev/v1/chat/completions', {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${Deno.env.get('LOVABLE_API_KEY')}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        model: 'google/gemini-2.5-flash',
        messages: [
          {
            role: 'system',
            content: `You are an expert UI/UX designer and web developer. Analyze the provided image and describe the design in detail so it can be recreated.

Focus on:
1. Layout structure (grid, flexbox, positioning)
2. Color scheme (exact colors when visible, general palette)
3. Typography (font styles, sizes, weights)
4. Spacing and alignment
5. Visual effects (shadows, gradients, borders, rounded corners)
6. Interactive elements (buttons, forms, navigation)
7. Responsive considerations

Provide your analysis as a detailed description that a developer could use to recreate this design.
Also provide specific CSS properties and HTML structure recommendations.`
          },
          {
            role: 'user',
            content: [
              {
                type: 'text',
                text: instruction || 'Analyze this design and describe how to recreate it as a web component.'
              },
              {
                type: 'image_url',
                image_url: {
                  url: image
                }
              }
            ]
          }
        ],
        max_tokens: 2000,
      }),
    });

    if (!response.ok) {
      const errorText = await response.text();
      console.error('Vision API error:', errorText);
      throw new Error(`Vision API failed: ${response.status}`);
    }

    const data = await response.json();
    const description = data.choices?.[0]?.message?.content || 'Could not analyze image';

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
