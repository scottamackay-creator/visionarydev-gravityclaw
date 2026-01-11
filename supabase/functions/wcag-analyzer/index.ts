import "https://deno.land/x/xhr@0.1.0/mod.ts";
import { serve } from "https://deno.land/std@0.168.0/http/server.ts";

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

interface WCAGIssue {
  level: 'A' | 'AA' | 'AAA';
  criterion: string;
  issue: string;
  element?: string;
  fix: string;
  fixCode?: string;
}

interface WCAGReport {
  score: number;
  level: 'A' | 'AA' | 'AAA' | 'Non-compliant';
  issues: WCAGIssue[];
  passes: string[];
  autoFixes?: { before: string; after: string; description: string }[];
}

serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const { html, css, action = 'check' } = await req.json();

    if (!html) {
      throw new Error('HTML content is required');
    }

    const LOVABLE_API_KEY = Deno.env.get('LOVABLE_API_KEY');
    
    const prompt = `You are a WCAG 2.1 accessibility expert. Analyze this HTML/CSS for accessibility issues.

HTML:
\`\`\`html
${html.slice(0, 12000)}
\`\`\`

${css ? `CSS:\n\`\`\`css\n${css.slice(0, 5000)}\n\`\`\`` : ''}

Check against WCAG 2.1 guidelines:

**Level A (Must have):**
- 1.1.1 Non-text Content (alt text for images)
- 1.3.1 Info and Relationships (semantic HTML, labels)
- 1.4.1 Use of Color (not only color for meaning)
- 2.1.1 Keyboard (all functionality keyboard accessible)
- 2.4.1 Bypass Blocks (skip links)
- 2.4.2 Page Titled (descriptive titles)
- 4.1.1 Parsing (valid HTML)
- 4.1.2 Name, Role, Value (ARIA)

**Level AA (Should have):**
- 1.4.3 Contrast Minimum (4.5:1 for text)
- 1.4.4 Resize Text (up to 200%)
- 2.4.6 Headings and Labels (descriptive)
- 2.4.7 Focus Visible (visible focus indicator)

**Level AAA (Nice to have):**
- 1.4.6 Contrast Enhanced (7:1)
- 2.4.9 Link Purpose (link-only context)

${action === 'fix' ? `
IMPORTANT: For each issue, provide specific code fixes:
- The original problematic code
- The corrected code
- Brief description of what was fixed
` : ''}

Respond with JSON:
{
  "score": <0-100 accessibility score>,
  "level": "A" | "AA" | "AAA" | "Non-compliant",
  "issues": [
    {
      "level": "A" | "AA" | "AAA",
      "criterion": "<e.g., 1.1.1 Non-text Content>",
      "issue": "<specific problem found>",
      "element": "<CSS selector or HTML snippet>",
      "fix": "<how to fix>",
      "fixCode": "<corrected code if applicable>"
    }
  ],
  "passes": ["<accessibility requirement that passes>", ...]
  ${action === 'fix' ? `,
  "autoFixes": [
    {
      "before": "<original code>",
      "after": "<fixed code>",
      "description": "<what was fixed>"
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
          { role: 'user', content: prompt }
        ],
        temperature: 0.2,
        max_tokens: 4000,
      }),
    });

    if (!response.ok) {
      throw new Error(`AI API error: ${response.statusText}`);
    }

    const data = await response.json();
    const content = data.choices[0]?.message?.content || '';
    
    const jsonMatch = content.match(/\{[\s\S]*\}/);
    if (!jsonMatch) {
      throw new Error('Failed to parse WCAG report');
    }
    
    const report: WCAGReport = JSON.parse(jsonMatch[0]);

    return new Response(JSON.stringify({ success: true, report }), {
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    });
  } catch (error) {
    console.error('Error in wcag-analyzer:', error);
    const message = error instanceof Error ? error.message : 'Unknown error';
    return new Response(JSON.stringify({ error: message }), {
      status: 500,
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    });
  }
});
