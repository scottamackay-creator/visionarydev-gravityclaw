import { serve } from "https://deno.land/std@0.168.0/http/server.ts";

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

interface VariantRequest {
  html: string;
  css: string;
  variantType?: 'color' | 'layout' | 'style' | 'all';
  count?: number;
}

serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const { html, css, variantType = 'all', count = 3 }: VariantRequest = await req.json();

    if (!html) {
      return new Response(
        JSON.stringify({ error: 'HTML is required' }),
        { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    const variantPrompts: Record<string, string> = {
      color: `Create ${count} color palette variations of this component. Keep the layout identical but change:
- Primary and secondary colors
- Background colors
- Text colors
- Accent colors
Each variant should have a distinct mood (e.g., warm, cool, vibrant, muted, dark mode)`,

      layout: `Create ${count} layout variations of this component. Keep the content similar but change:
- Element arrangement (horizontal vs vertical)
- Grid structure
- Spacing and alignment
- Visual hierarchy
Each variant should offer a different user experience`,

      style: `Create ${count} style variations of this component. Keep the layout similar but change:
- Border radius (sharp vs rounded)
- Shadow depth and style
- Typography weight and style
- Button and element styling
Each variant should have a distinct design aesthetic (e.g., minimal, bold, elegant, playful)`,

      all: `Create ${count} completely different variations of this component. For each variant, change:
- Color scheme
- Layout arrangement
- Visual style
- Typography
Each variant should be a viable alternative that could be A/B tested`,
    };

    // Call AI to generate variants
    const aiResponse = await fetch('https://ai.gateway.lovable.dev/v1/chat/completions', {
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
            content: `You are an expert UI designer specializing in A/B testing and design variations.
            
When given a component, create distinct variations that could be tested against each other.

Always respond with a JSON array of variants in this format:
{
  "variants": [
    {
      "name": "Variant name",
      "description": "Brief description of changes",
      "hypothesis": "Why this might perform better",
      "html": "Complete HTML code",
      "css": "Complete CSS code"
    }
  ]
}

Ensure each variant:
- Is fully functional and complete
- Maintains the same content/purpose
- Is visually distinct from others
- Could realistically outperform the original`
          },
          {
            role: 'user',
            content: `Original component:

HTML:
${html}

CSS:
${css || 'No CSS provided'}

${variantPrompts[variantType] || variantPrompts.all}`
          }
        ],
        max_tokens: 4000,
      }),
    });

    if (!aiResponse.ok) {
      throw new Error('Failed to generate variants');
    }

    const aiData = await aiResponse.json();
    const responseText = aiData.choices?.[0]?.message?.content || '';

    // Parse variants from response
    let variants = [];
    try {
      const jsonMatch = responseText.match(/\{[\s\S]*\}/);
      if (jsonMatch) {
        const parsed = JSON.parse(jsonMatch[0]);
        variants = parsed.variants || [];
      }
    } catch {
      // If parsing fails, try to extract variants from markdown code blocks
      const htmlBlocks = responseText.match(/```html([\s\S]*?)```/g) || [];
      const cssBlocks = responseText.match(/```css([\s\S]*?)```/g) || [];
      
      variants = htmlBlocks.map((htmlBlock: string, i: number) => ({
        name: `Variant ${i + 1}`,
        description: 'Generated variant',
        hypothesis: 'Alternative design approach',
        html: htmlBlock.replace(/```html|```/g, '').trim(),
        css: cssBlocks[i]?.replace(/```css|```/g, '').trim() || '',
      }));
    }

    return new Response(
      JSON.stringify({
        success: true,
        variantType,
        original: { html, css },
        variants,
        count: variants.length,
        message: `Generated ${variants.length} ${variantType} variants`,
      }),
      { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );
  } catch (error: unknown) {
    const errorMessage = error instanceof Error ? error.message : 'Unknown error';
    console.error('Variant generation error:', errorMessage);
    
    return new Response(
      JSON.stringify({ error: errorMessage }),
      { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );
  }
});
