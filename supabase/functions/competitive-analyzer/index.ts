import "https://deno.land/x/xhr@0.1.0/mod.ts";
import { serve } from "https://deno.land/std@0.168.0/http/server.ts";

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

interface CompetitiveInsight {
  category: string;
  insight: string;
  action: string;
  priority: 'high' | 'medium' | 'low';
}

serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const { industry, competitors = [], currentSite } = await req.json();

    if (!industry) {
      throw new Error('Industry is required');
    }

    const LOVABLE_API_KEY = Deno.env.get('LOVABLE_API_KEY');
    const FIRECRAWL_API_KEY = Deno.env.get('FIRECRAWL_API_KEY');
    
    let competitorData: string[] = [];
    
    // If we have Firecrawl and competitor URLs, scrape them
    if (FIRECRAWL_API_KEY && competitors.length > 0) {
      for (const url of competitors.slice(0, 3)) {
        try {
          const scrapeResponse = await fetch('https://api.firecrawl.dev/v1/scrape', {
            method: 'POST',
            headers: {
              'Content-Type': 'application/json',
              'Authorization': `Bearer ${FIRECRAWL_API_KEY}`,
            },
            body: JSON.stringify({
              url,
              formats: ['markdown'],
              onlyMainContent: true,
            }),
          });
          
          if (scrapeResponse.ok) {
            const data = await scrapeResponse.json();
            competitorData.push(`## ${url}\n${data.data?.markdown?.slice(0, 3000) || 'No content'}`);
          }
        } catch (e) {
          console.error(`Failed to scrape ${url}:`, e);
        }
      }
    }

    const prompt = `You are a competitive analysis expert for the ${industry} industry.

${competitorData.length > 0 ? `
Competitor Analysis Data:
${competitorData.join('\n\n')}
` : ''}

${currentSite ? `
Current Site Content:
${currentSite.slice(0, 5000)}
` : ''}

Provide strategic insights to gain competitive advantage in the ${industry} space.

Focus on:
1. **UX Patterns** - What UX patterns are competitors using that work well?
2. **Value Propositions** - How can we differentiate our messaging?
3. **Feature Gaps** - What features are competitors missing that we could add?
4. **Design Trends** - What design trends should we adopt or avoid?
5. **Conversion Tactics** - What CTA strategies and conversion optimization tactics are effective?
6. **Trust Signals** - What social proof and trust elements should we include?

Respond with a JSON object:
{
  "summary": "<2-3 sentence executive summary>",
  "insights": [
    {
      "category": "<UX | Messaging | Features | Design | Conversion | Trust>",
      "insight": "<specific observation>",
      "action": "<actionable recommendation>",
      "priority": "high" | "medium" | "low"
    }
  ],
  "differentiators": ["<unique value prop suggestion>", ...],
  "quickWins": ["<easy improvement to implement>", ...],
  "keyFeatures": ["<feature to consider adding>", ...]
}`;

    const response = await fetch('https://api.lovable.dev/v1/chat/completions', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${LOVABLE_API_KEY}`,
      },
      body: JSON.stringify({
        model: 'google/gemini-2.5-flash',
        messages: [
          { role: 'user', content: prompt }
        ],
        temperature: 0.7,
        max_tokens: 3000,
      }),
    });

    if (!response.ok) {
      throw new Error(`AI API error: ${response.statusText}`);
    }

    const data = await response.json();
    const content = data.choices[0]?.message?.content || '';
    
    const jsonMatch = content.match(/\{[\s\S]*\}/);
    if (!jsonMatch) {
      throw new Error('Failed to parse competitive analysis');
    }
    
    const analysis = JSON.parse(jsonMatch[0]);

    return new Response(JSON.stringify({ success: true, analysis }), {
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    });
  } catch (error) {
    console.error('Error in competitive-analyzer:', error);
    const message = error instanceof Error ? error.message : 'Unknown error';
    return new Response(JSON.stringify({ error: message }), {
      status: 500,
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    });
  }
});
