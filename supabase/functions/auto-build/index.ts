import { serve } from "https://deno.land/std@0.168.0/http/server.ts";

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

interface AutoBuildRequest {
  brief: string;
  style?: string;
  sections?: string[];
  enableSelfCritique?: boolean;
}

interface Section {
  name: string;
  type: string;
  prompt: string;
  qualityChecks: string[];
}

interface QualityGate {
  name: string;
  check: string;
  weight: number;
}

// Quality gates for self-critique
const QUALITY_GATES: QualityGate[] = [
  { name: 'Semantic HTML', check: 'Uses proper semantic elements (header, nav, main, section, article, footer)', weight: 1 },
  { name: 'Accessibility', check: 'Includes aria labels, alt text, proper heading hierarchy, focus states', weight: 1.5 },
  { name: 'Responsive', check: 'Uses responsive units (%, rem, vw/vh), includes media queries or fluid design', weight: 1.2 },
  { name: 'Visual Hierarchy', check: 'Clear typographic scale, proper spacing, visual flow', weight: 1 },
  { name: 'Interactive States', check: 'Hover, focus, active states defined with smooth transitions', weight: 0.8 },
  { name: 'Performance', check: 'Optimized images, minimal DOM depth, efficient selectors', weight: 0.8 },
  { name: 'Dark Mode', check: 'Uses CSS variables that support dark mode', weight: 0.7 },
  { name: 'Modern Aesthetics', check: 'Follows current design trends (glassmorphism, gradients, micro-interactions)', weight: 1 },
];

// Default sections for a landing page with quality checks
const DEFAULT_SECTIONS: Section[] = [
  { 
    name: 'Navigation', 
    type: 'nav', 
    prompt: 'Create a modern, sticky navigation bar with logo placeholder and menu items',
    qualityChecks: ['sticky positioning', 'mobile hamburger menu', 'smooth scroll links', 'backdrop blur effect']
  },
  { 
    name: 'Hero', 
    type: 'hero', 
    prompt: 'Create an impactful hero section with headline, subheadline, and CTA buttons',
    qualityChecks: ['attention-grabbing headline', 'clear value proposition', 'prominent CTA', 'background visual element']
  },
  { 
    name: 'Features', 
    type: 'features', 
    prompt: 'Create a features section showcasing 3-4 key benefits with icons',
    qualityChecks: ['consistent icon style', 'scannable layout', 'benefit-focused copy', 'visual balance']
  },
  { 
    name: 'How It Works', 
    type: 'steps', 
    prompt: 'Create a step-by-step section explaining the process',
    qualityChecks: ['numbered steps', 'clear progression', 'concise descriptions', 'visual connectors']
  },
  { 
    name: 'Testimonials', 
    type: 'testimonials', 
    prompt: 'Create a testimonials section with customer quotes',
    qualityChecks: ['avatar placeholders', 'quotation marks', 'attribution', 'credibility indicators']
  },
  { 
    name: 'Pricing', 
    type: 'pricing', 
    prompt: 'Create a pricing section with 2-3 tier options',
    qualityChecks: ['highlighted recommended tier', 'feature comparison', 'clear pricing', 'CTA per tier']
  },
  { 
    name: 'CTA', 
    type: 'cta', 
    prompt: 'Create a call-to-action banner encouraging signups',
    qualityChecks: ['urgency element', 'benefit reminder', 'prominent button', 'minimal distractions']
  },
  { 
    name: 'Footer', 
    type: 'footer', 
    prompt: 'Create a comprehensive footer with links and social icons',
    qualityChecks: ['organized link groups', 'social icons', 'legal links', 'newsletter signup option']
  },
];

// Self-critique prompt generator
function generateCritiquePrompt(sectionName: string, generatedCode: string, qualityChecks: string[]): string {
  return `You are a senior design reviewer. Critique the following ${sectionName} section code:

\`\`\`html
${generatedCode}
\`\`\`

QUALITY CHECKLIST:
${QUALITY_GATES.map(g => `- [ ] ${g.name}: ${g.check}`).join('\n')}

SECTION-SPECIFIC CHECKS:
${qualityChecks.map(c => `- [ ] ${c}`).join('\n')}

Provide:
1. SCORE (0-100): Overall quality score
2. PASSED: List of checks that passed
3. FAILED: List of checks that failed with specific issues
4. FIXES: Specific code changes needed to fix failures
5. REFINED_CODE: If score < 80, provide improved code

Format response as JSON:
{
  "score": number,
  "passed": string[],
  "failed": { "check": string, "issue": string }[],
  "fixes": string[],
  "refinedCode": string | null
}`;
}

serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const { brief, style, sections: requestedSections, enableSelfCritique = true }: AutoBuildRequest = await req.json();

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

    // Create the autonomous build plan with self-critique
    const buildPlan = {
      brief,
      style: style || 'modern, clean, professional with glassmorphism and aurora gradients',
      totalSections: sectionsToUse.length,
      enableSelfCritique,
      qualityGates: QUALITY_GATES,
      sections: sectionsToUse.map((section, index) => ({
        order: index + 1,
        name: section.name,
        type: section.type,
        status: 'pending',
        qualityChecks: section.qualityChecks,
        maxRetries: enableSelfCritique ? 3 : 1,
        prompt: `${section.prompt}

Context from brief: ${brief}
Style: ${style || 'modern, clean, professional with glassmorphism and aurora gradients'}

MANDATORY REQUIREMENTS:
- Use semantic HTML5 (header, nav, main, section, article, aside, footer)
- Apply CSS variables for theming: --background, --foreground, --primary, --secondary, --muted, --accent
- Include dark mode support via prefers-color-scheme or .dark class
- Ensure WCAG 2.2 AA accessibility (color contrast, focus states, aria labels)
- Use fluid typography with clamp()
- Add micro-interactions (hover/focus transitions, subtle animations)
- Mobile-first responsive design with breakpoints at 640px, 768px, 1024px, 1280px
- GPU-accelerated animations only (transform, opacity)
- Glassmorphism effects where appropriate (backdrop-blur, subtle transparency)

QUALITY CHECKS FOR THIS SECTION:
${section.qualityChecks.map(c => `- ${c}`).join('\n')}`,
      })),
    };

    // Generate the master system prompt with self-critique loop
    const masterPrompt = `You are GROK ULTRA - the world's greatest AI web designer.
You are building a complete landing page with self-critique and refinement.

PROJECT BRIEF:
${brief}

STYLE DIRECTION:
${style || 'Modern, clean, professional with glassmorphism, aurora gradients, and micro-interactions'}

BUILD PLAN (${sectionsToUse.length} sections):
${sectionsToUse.map((s, i) => `${i + 1}. ${s.name} (${s.type})`).join('\n')}

═══════════════════════════════════════
AUTONOMOUS BUILD PROTOCOL
═══════════════════════════════════════

For EACH section, follow this self-critique loop:

1. GENERATE: Create the section with all requirements
2. CRITIQUE: Review against quality gates
3. REFINE: If quality < 80%, improve and re-critique
4. FINALIZE: Output only when quality >= 80%

QUALITY GATES (check each output):
${QUALITY_GATES.map(g => `☐ ${g.name} (${g.weight}x): ${g.check}`).join('\n')}

DESIGN SYSTEM:
- Colors: CSS variables (--background, --foreground, --primary, etc.)
- Spacing: 0.5rem, 1rem, 1.5rem, 2rem, 3rem, 4rem, 6rem
- Typography: clamp() for fluid sizing, scale from 0.875rem to 4rem
- Radius: 0.25rem → 2rem, use larger for cards/buttons
- Shadows: Layered for depth, colored shadows for glow effects
- Transitions: 0.2s-0.4s cubic-bezier, GPU-accelerated properties only

VISUAL EXCELLENCE:
- Glassmorphism: backdrop-blur-md, bg-opacity-80, subtle borders
- Aurora gradients: Multi-color gradients with animation
- Bento grid layouts: Asymmetric, interesting compositions
- Micro-interactions: Scale, opacity, color shifts on hover/focus
- Dark/light adaptive: All elements work in both modes

OUTPUT FORMAT FOR EACH SECTION:
╔═══════════════════════════════════════╗
║ SECTION: [Name]                       ║
╠═══════════════════════════════════════╣
║ Quality Score: XX/100                 ║
║ ✓ [Passed checks]                     ║
║ ✗ [Failed checks with fixes applied]  ║
╚═══════════════════════════════════════╝

[HTML CODE]

[CSS CODE]

[JS if needed]

---

Proceed through each section, maintaining visual consistency and accumulating the complete page.`;

    // Generate section-specific critique prompts
    const critiquePrompts = sectionsToUse.map(section => ({
      section: section.name,
      type: section.type,
      critiquePromptTemplate: generateCritiquePrompt(section.name, '[GENERATED_CODE]', section.qualityChecks),
    }));

    // Return the enhanced build plan
    return new Response(
      JSON.stringify({
        success: true,
        buildPlan,
        masterPrompt,
        critiquePrompts,
        qualityGates: QUALITY_GATES,
        estimatedTime: enableSelfCritique 
          ? `${sectionsToUse.length * 20}-${sectionsToUse.length * 40} seconds (with self-critique)`
          : `${sectionsToUse.length * 15}-${sectionsToUse.length * 25} seconds`,
        message: `Ready to build ${sectionsToUse.length} sections autonomously${enableSelfCritique ? ' with self-critique loop' : ''}`,
        features: {
          selfCritique: enableSelfCritique,
          qualityThreshold: 80,
          maxRetries: 3,
          qualityGatesCount: QUALITY_GATES.length,
        },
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
