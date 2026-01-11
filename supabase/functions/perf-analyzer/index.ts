import "https://deno.land/x/xhr@0.1.0/mod.ts";
import { serve } from "https://deno.land/std@0.168.0/http/server.ts";

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

interface PerformanceMetric {
  name: string;
  value: number;
  rating: 'good' | 'needs-improvement' | 'poor';
  description: string;
  recommendation?: string;
}

interface PerformanceReport {
  score: number;
  metrics: PerformanceMetric[];
  issues: string[];
  optimizations: string[];
  codeChanges?: { file: string; before: string; after: string; description: string }[];
}

serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const { html, css, js, action = 'analyze' } = await req.json();

    if (!html) {
      throw new Error('HTML content is required');
    }

    const LOVABLE_API_KEY = Deno.env.get('LOVABLE_API_KEY');
    
    const analysisPrompt = `You are a web performance expert. Analyze this code for performance issues and Core Web Vitals optimization.

HTML:
\`\`\`html
${html.slice(0, 10000)}
\`\`\`

${css ? `CSS:\n\`\`\`css\n${css.slice(0, 5000)}\n\`\`\`` : ''}

${js ? `JavaScript:\n\`\`\`javascript\n${js.slice(0, 5000)}\n\`\`\`` : ''}

Analyze for:
1. **Largest Contentful Paint (LCP)** - Loading performance
2. **First Input Delay (FID) / Interaction to Next Paint (INP)** - Interactivity
3. **Cumulative Layout Shift (CLS)** - Visual stability
4. **Time to First Byte (TTFB)** - Server response
5. **First Contentful Paint (FCP)** - Initial render

Also check for:
- Image optimization (lazy loading, sizing, formats)
- CSS blocking issues
- JavaScript bundle size and loading
- Font loading strategy
- DOM size and complexity
- Third-party scripts impact

${action === 'optimize' ? `
IMPORTANT: Also provide specific code changes to fix each issue. For each optimization, provide:
- The file type (html, css, or js)
- The original problematic code
- The optimized replacement code
- A brief description of the change
` : ''}

Respond with a JSON object:
{
  "score": <0-100 overall performance score>,
  "metrics": [
    {
      "name": "LCP",
      "value": <estimated ms>,
      "rating": "good" | "needs-improvement" | "poor",
      "description": "<what this measures>",
      "recommendation": "<how to improve if not good>"
    }
  ],
  "issues": ["<specific issue found>", ...],
  "optimizations": ["<specific optimization recommendation>", ...]
  ${action === 'optimize' ? `,
  "codeChanges": [
    {
      "file": "html" | "css" | "js",
      "before": "<original code snippet>",
      "after": "<optimized code snippet>",
      "description": "<what this change does>"
    }
  ]` : ''}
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
          { role: 'user', content: analysisPrompt }
        ],
        temperature: 0.3,
        max_tokens: 4000,
      }),
    });

    if (!response.ok) {
      throw new Error(`AI API error: ${response.statusText}`);
    }

    const data = await response.json();
    const content = data.choices[0]?.message?.content || '';
    
    // Parse JSON from response
    const jsonMatch = content.match(/\{[\s\S]*\}/);
    if (!jsonMatch) {
      throw new Error('Failed to parse performance report');
    }
    
    const report: PerformanceReport = JSON.parse(jsonMatch[0]);

    return new Response(JSON.stringify({ success: true, report }), {
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    });
  } catch (error) {
    console.error('Error in perf-analyzer:', error);
    const message = error instanceof Error ? error.message : 'Unknown error';
    return new Response(JSON.stringify({ error: message }), {
      status: 500,
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    });
  }
});
