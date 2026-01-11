import { serve } from "https://deno.land/std@0.168.0/http/server.ts";

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

interface BrandKitRequest {
  url: string;
}

interface BrandKit {
  colors: {
    primary: string;
    secondary: string;
    accent: string;
    background: string;
    text: string;
    muted: string;
  };
  fonts: {
    heading: string;
    body: string;
  };
  style: {
    borderRadius: string;
    shadows: boolean;
    gradients: boolean;
    animations: boolean;
  };
  tone: string;
}

serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const { url }: BrandKitRequest = await req.json();

    if (!url) {
      return new Response(
        JSON.stringify({ error: 'URL is required' }),
        { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    // Check for Firecrawl API key
    const firecrawlKey = Deno.env.get('FIRECRAWL_API_KEY');
    
    let pageContent = '';
    let extractedStyles = '';

    if (firecrawlKey) {
      // Use Firecrawl to scrape the website
      try {
        const scrapeResponse = await fetch('https://api.firecrawl.dev/v1/scrape', {
          method: 'POST',
          headers: {
            'Authorization': `Bearer ${firecrawlKey}`,
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({
            url,
            formats: ['html', 'markdown'],
            includeTags: ['style', 'link'],
          }),
        });

        if (scrapeResponse.ok) {
          const scrapeData = await scrapeResponse.json();
          pageContent = scrapeData.data?.html || scrapeData.data?.markdown || '';
          extractedStyles = scrapeData.data?.html || '';
        }
      } catch (e) {
        console.error('Firecrawl error:', e);
      }
    }

    // Use AI to analyze the brand
    const analysisPrompt = pageContent 
      ? `Analyze this website content and extract the brand kit:

URL: ${url}
Content: ${pageContent.slice(0, 5000)}

Extract:
1. Color palette (primary, secondary, accent, background, text colors as hex codes)
2. Typography (heading and body font families)
3. Design style (border radius, use of shadows, gradients, animations)
4. Overall tone (professional, playful, minimalist, bold, etc.)`
      : `Based on the URL ${url}, make educated guesses about the brand kit. Consider the domain name and typical industry patterns.

Extract:
1. Color palette (primary, secondary, accent, background, text colors as hex codes)
2. Typography (heading and body font families)
3. Design style (border radius, use of shadows, gradients, animations)
4. Overall tone (professional, playful, minimalist, bold, etc.)`;

    // Call AI to analyze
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
            content: `You are a brand identity expert. Analyze websites and extract their visual design system.
            
Always respond with a valid JSON object in this exact format:
{
  "colors": {
    "primary": "#hex",
    "secondary": "#hex",
    "accent": "#hex",
    "background": "#hex",
    "text": "#hex",
    "muted": "#hex"
  },
  "fonts": {
    "heading": "font-family name",
    "body": "font-family name"
  },
  "style": {
    "borderRadius": "small|medium|large|rounded",
    "shadows": true/false,
    "gradients": true/false,
    "animations": true/false
  },
  "tone": "description of brand tone"
}`
          },
          {
            role: 'user',
            content: analysisPrompt
          }
        ],
        max_tokens: 1000,
      }),
    });

    if (!aiResponse.ok) {
      throw new Error('Failed to analyze brand');
    }

    const aiData = await aiResponse.json();
    const analysisText = aiData.choices?.[0]?.message?.content || '';

    // Parse the JSON from AI response
    let brandKit: BrandKit;
    try {
      const jsonMatch = analysisText.match(/\{[\s\S]*\}/);
      if (jsonMatch) {
        brandKit = JSON.parse(jsonMatch[0]);
      } else {
        throw new Error('No JSON found');
      }
    } catch {
      // Fallback brand kit
      brandKit = {
        colors: {
          primary: '#3b82f6',
          secondary: '#8b5cf6',
          accent: '#f59e0b',
          background: '#ffffff',
          text: '#1f2937',
          muted: '#6b7280',
        },
        fonts: {
          heading: 'Inter, sans-serif',
          body: 'Inter, sans-serif',
        },
        style: {
          borderRadius: 'medium',
          shadows: true,
          gradients: false,
          animations: true,
        },
        tone: 'Professional and modern',
      };
    }

    // Generate CSS variables
    const cssVariables = `:root {
  /* Brand Colors */
  --brand-primary: ${brandKit.colors.primary};
  --brand-secondary: ${brandKit.colors.secondary};
  --brand-accent: ${brandKit.colors.accent};
  --brand-background: ${brandKit.colors.background};
  --brand-text: ${brandKit.colors.text};
  --brand-muted: ${brandKit.colors.muted};
  
  /* Typography */
  --font-heading: ${brandKit.fonts.heading};
  --font-body: ${brandKit.fonts.body};
  
  /* Border Radius */
  --radius-sm: ${brandKit.style.borderRadius === 'small' ? '0.25rem' : brandKit.style.borderRadius === 'large' ? '0.75rem' : brandKit.style.borderRadius === 'rounded' ? '9999px' : '0.5rem'};
  --radius-md: ${brandKit.style.borderRadius === 'small' ? '0.5rem' : brandKit.style.borderRadius === 'large' ? '1rem' : brandKit.style.borderRadius === 'rounded' ? '9999px' : '0.75rem'};
  --radius-lg: ${brandKit.style.borderRadius === 'small' ? '0.75rem' : brandKit.style.borderRadius === 'large' ? '1.5rem' : brandKit.style.borderRadius === 'rounded' ? '9999px' : '1rem'};
}`;

    return new Response(
      JSON.stringify({
        success: true,
        url,
        brandKit,
        cssVariables,
        usedFirecrawl: !!firecrawlKey && pageContent.length > 0,
        message: `Brand kit extracted from ${url}`,
      }),
      { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );
  } catch (error: unknown) {
    const errorMessage = error instanceof Error ? error.message : 'Unknown error';
    console.error('Brand extraction error:', errorMessage);
    
    return new Response(
      JSON.stringify({ error: errorMessage }),
      { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );
  }
});
