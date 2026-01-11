import { serve } from "https://deno.land/std@0.168.0/http/server.ts";

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

interface AutoBuildRequest {
  brief: string;
  style?: string;
  sections?: string[];
}

interface Section {
  name: string;
  type: string;
  prompt: string;
}

// Default sections for a landing page
const DEFAULT_SECTIONS: Section[] = [
  { name: 'Navigation', type: 'nav', prompt: 'Create a modern, sticky navigation bar with logo placeholder and menu items' },
  { name: 'Hero', type: 'hero', prompt: 'Create an impactful hero section with headline, subheadline, and CTA buttons' },
  { name: 'Features', type: 'features', prompt: 'Create a features section showcasing 3-4 key benefits with icons' },
  { name: 'How It Works', type: 'steps', prompt: 'Create a step-by-step section explaining the process' },
  { name: 'Testimonials', type: 'testimonials', prompt: 'Create a testimonials section with customer quotes' },
  { name: 'Pricing', type: 'pricing', prompt: 'Create a pricing section with 2-3 tier options' },
  { name: 'CTA', type: 'cta', prompt: 'Create a call-to-action banner encouraging signups' },
  { name: 'Footer', type: 'footer', prompt: 'Create a comprehensive footer with links and social icons' },
];

serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const { brief, style, sections: requestedSections }: AutoBuildRequest = await req.json();

    if (!brief) {
      return new Response(
        JSON.stringify({ error: 'Brief is required' }),
        { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    // Determine which sections to build
    const sectionsToUse = requestedSections 
      ? DEFAULT_SECTIONS.filter(s => requestedSections.includes(s.type))
      : DEFAULT_SECTIONS;

    // Create the autonomous build plan
    const buildPlan = {
      brief,
      style: style || 'modern, clean, professional',
      totalSections: sectionsToUse.length,
      sections: sectionsToUse.map((section, index) => ({
        order: index + 1,
        name: section.name,
        type: section.type,
        status: 'pending',
        prompt: `${section.prompt}

Context from brief: ${brief}
Style: ${style || 'modern, clean, professional'}

Requirements:
- Use semantic HTML5
- Apply Tailwind-compatible CSS with CSS variables
- Ensure full responsiveness
- Include hover/focus states
- Follow accessibility best practices
- Match the overall style and tone of the project`,
      })),
    };

    // Generate the master system prompt for the AI
    const masterPrompt = `You are an expert web designer building a complete landing page.

PROJECT BRIEF:
${brief}

STYLE DIRECTION:
${style || 'Modern, clean, and professional design'}

BUILD PLAN:
You will create ${sectionsToUse.length} sections in order:
${sectionsToUse.map((s, i) => `${i + 1}. ${s.name} (${s.type})`).join('\n')}

DESIGN SYSTEM:
- Use CSS custom properties for colors: --background, --foreground, --primary, --secondary, --muted, --accent
- Use consistent spacing: 0.5rem, 1rem, 1.5rem, 2rem, 3rem, 4rem
- Typography scale: 0.875rem, 1rem, 1.125rem, 1.25rem, 1.5rem, 2rem, 2.5rem, 3rem, 4rem
- Border radius: 0.25rem, 0.5rem, 0.75rem, 1rem, 1.5rem
- Shadows for depth and hierarchy
- Smooth transitions (0.2s - 0.3s)

OUTPUT FORMAT:
For each section, provide:
1. Section name and description
2. Complete HTML code
3. Complete CSS code
4. Any JavaScript if needed

Start with the first section and proceed through each one, maintaining visual consistency throughout.`;

    // Return the build plan and prompts
    return new Response(
      JSON.stringify({
        success: true,
        buildPlan,
        masterPrompt,
        estimatedTime: `${sectionsToUse.length * 15}-${sectionsToUse.length * 25} seconds`,
        message: `Ready to build ${sectionsToUse.length} sections autonomously`,
      }),
      { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );
  } catch (error: unknown) {
    const errorMessage = error instanceof Error ? error.message : 'Unknown error';
    console.error('Auto-build error:', errorMessage);
    
    return new Response(
      JSON.stringify({ error: errorMessage }),
      { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );
  }
});
