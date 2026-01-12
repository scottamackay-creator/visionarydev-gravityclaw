import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";
import { checkRateLimit, getUserTier, getClientIP, rateLimitResponse } from "../_shared/rate-limiter.ts";
import { logAudit } from "../_shared/audit-logger.ts";

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

interface CloneRequest {
  url: string;
  userId?: string;
}

interface CloneResult {
  success: boolean;
  isOwnSite: boolean;
  originalUrl: string;
  designAnalysis: {
    layout: string;
    colors: string[];
    typography: string;
    components: string[];
  };
  generatedCode: string;
  originalityScore: number;
  requiredChanges: string[];
  canPublish: boolean;
  message: string;
}

// Extract domain from URL
function extractDomain(url: string): string {
  try {
    const urlObj = new URL(url.startsWith('http') ? url : `https://${url}`);
    return urlObj.hostname.replace(/^www\./, '').toLowerCase();
  } catch {
    return url.toLowerCase();
  }
}

// Check if cloned site belongs to user
async function checkIfOwnSite(url: string, userId: string | undefined): Promise<{ isOwn: boolean; matchedProject?: string }> {
  if (!userId) return { isOwn: false };
  
  try {
    const supabaseUrl = Deno.env.get('SUPABASE_URL')!;
    const supabaseKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;
    const supabase = createClient(supabaseUrl, supabaseKey);
    
    const cloneDomain = extractDomain(url);
    
    // Check user's published projects
    const { data: projects } = await supabase
      .from('projects')
      .select('id, title, published_url')
      .eq('user_id', userId)
      .eq('is_published', true);
    
    if (projects && projects.length > 0) {
      for (const project of projects) {
        if (project.published_url) {
          const projectDomain = extractDomain(project.published_url);
          if (projectDomain === cloneDomain || cloneDomain.includes(projectDomain) || projectDomain.includes(cloneDomain)) {
            return { isOwn: true, matchedProject: project.title };
          }
        }
      }
    }
    
    // Check user's custom domains
    const { data: domains } = await supabase
      .from('project_domains')
      .select('domain, project_id, projects!inner(user_id, title)')
      .eq('verified', true);
    
    if (domains && domains.length > 0) {
      for (const domain of domains) {
        const domainName = extractDomain(domain.domain);
        if (domainName === cloneDomain || cloneDomain.includes(domainName) || domainName.includes(cloneDomain)) {
          const project = domain.projects as any;
          if (project?.user_id === userId) {
            return { isOwn: true, matchedProject: project.title };
          }
        }
      }
    }
    
    return { isOwn: false };
  } catch (error) {
    console.error('Error checking site ownership:', error);
    return { isOwn: false };
  }
}

// Analyze design with Vision AI
async function analyzeDesignWithVision(screenshot: string): Promise<any> {
  const lovableApiKey = Deno.env.get('LOVABLE_API_KEY');
  if (!lovableApiKey) throw new Error('LOVABLE_API_KEY not configured');
  
  const response = await fetch('https://ai.gateway.lovable.dev/v1/chat/completions', {
    method: 'POST',
    headers: {
      'Authorization': `Bearer ${lovableApiKey}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      model: 'google/gemini-2.5-flash',
      messages: [
        {
          role: 'system',
          content: `You are an expert UI/UX analyzer. Analyze the website screenshot and extract:
1. LAYOUT: Grid structure, sections, positioning (be specific about flexbox/grid usage)
2. COLORS: Extract exact hex colors for primary, secondary, accent, background, text
3. TYPOGRAPHY: Font families, sizes, weights, line heights
4. COMPONENTS: List all UI components (navbar, hero, cards, buttons, forms, footer, etc.)
5. SPACING: Padding/margin patterns
6. VISUAL EFFECTS: Shadows, gradients, borders, rounded corners, animations

Return your analysis as valid JSON with this structure:
{
  "layout": "detailed layout description",
  "colors": ["#hex1", "#hex2", ...],
  "typography": "font details",
  "components": ["component1", "component2", ...],
  "spacing": "spacing patterns",
  "visualEffects": "effects description"
}`
        },
        {
          role: 'user',
          content: [
            { type: 'text', text: 'Analyze this website design in detail for recreation.' },
            { type: 'image_url', image_url: { url: screenshot } }
          ]
        }
      ],
      max_tokens: 2000,
    }),
  });
  
  if (!response.ok) throw new Error('Vision API failed');
  
  const data = await response.json();
  const content = data.choices?.[0]?.message?.content || '';
  
  // Parse JSON from response
  try {
    const jsonMatch = content.match(/\{[\s\S]*\}/);
    if (jsonMatch) {
      return JSON.parse(jsonMatch[0]);
    }
  } catch {
    console.log('Could not parse JSON, using raw content');
  }
  
  return { layout: content, colors: [], typography: '', components: [], spacing: '', visualEffects: '' };
}

// Generate code from design analysis
async function generateCodeFromDesign(analysis: any, url: string): Promise<string> {
  const lovableApiKey = Deno.env.get('LOVABLE_API_KEY');
  if (!lovableApiKey) throw new Error('LOVABLE_API_KEY not configured');
  
  const response = await fetch('https://ai.gateway.lovable.dev/v1/chat/completions', {
    method: 'POST',
    headers: {
      'Authorization': `Bearer ${lovableApiKey}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      model: 'google/gemini-2.5-flash',
      messages: [
        {
          role: 'system',
          content: `You are an expert web developer. Generate clean, modern HTML with inline Tailwind CSS classes based on the design analysis.
          
IMPORTANT: Generate production-ready code that closely matches the analyzed design.
Use semantic HTML5 elements and proper accessibility attributes.
Include responsive design with Tailwind breakpoints.
Use the exact colors extracted from the analysis.`
        },
        {
          role: 'user',
          content: `Generate HTML/Tailwind code for a website that matches this design analysis:

URL being cloned: ${url}

Design Analysis:
${JSON.stringify(analysis, null, 2)}

Create a complete, functional page with all the identified components.`
        }
      ],
      max_tokens: 4000,
    }),
  });
  
  if (!response.ok) throw new Error('Code generation failed');
  
  const data = await response.json();
  return data.choices?.[0]?.message?.content || '';
}

// Calculate originality score and suggest changes
function calculateOriginalityAndChanges(isOwnSite: boolean): { score: number; requiredChanges: string[]; canPublish: boolean } {
  if (isOwnSite) {
    return {
      score: 100,
      requiredChanges: [],
      canPublish: true
    };
  }
  
  // For external sites, start at 0% originality
  // User needs to make changes to reach 25%
  return {
    score: 0,
    requiredChanges: [
      '🎨 Change at least 3 colors (primary, secondary, accent)',
      '📝 Update all text content (headings, paragraphs, buttons)',
      '🖼️ Replace all images with your own',
      '🔤 Change the typography (font family or sizes)',
      '📐 Modify the layout structure (rearrange sections)',
      '✨ Add or remove at least 2 components',
    ],
    canPublish: false
  };
}

serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const { url, userId }: CloneRequest = await req.json();
    
    // Rate limiting
    const clientIP = getClientIP(req);
    const tier = userId ? await getUserTier(userId) : 'free';
    const rateCheck = await checkRateLimit(userId || clientIP, 'clone-website', tier, true);
    if (!rateCheck.allowed) {
      return rateLimitResponse(rateCheck);
    }
    
    if (!url) {
      return new Response(
        JSON.stringify({ success: false, error: 'URL is required' }),
        { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }
    
    // Consume credits if user is authenticated
    if (userId) {
      const supabaseUrl = Deno.env.get('SUPABASE_URL')!;
      const supabaseKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;
      const supabase = createClient(supabaseUrl, supabaseKey);
      
      const { data: consumed, error: creditError } = await supabase.rpc('consume_credits', {
        p_user_id: userId,
        p_amount: 5,
        p_description: 'Website clone',
        p_metadata: { url }
      });
      
      if (creditError || !consumed) {
        return new Response(
          JSON.stringify({ success: false, error: 'Insufficient credits. You need 5 credits to clone a website.' }),
          { status: 402, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
        );
      }
      
      await logAudit({
        action: 'clone_website',
        actor_id: userId,
        resource_type: 'project',
        metadata: { url }
      });
    }
    
    console.log(`Cloning website: ${url} for user: ${userId || 'anonymous'}`);
    
    // Check if this is user's own site
    const ownership = await checkIfOwnSite(url, userId);
    console.log('Site ownership check:', ownership);
    
    // Format URL
    const formattedUrl = url.startsWith('http') ? url : `https://${url}`;
    
    // Fetch screenshot using Firecrawl
    const firecrawlKey = Deno.env.get('FIRECRAWL_API_KEY');
    if (!firecrawlKey) {
      return new Response(
        JSON.stringify({ success: false, error: 'Firecrawl connector not configured. Please connect Firecrawl in Settings.' }),
        { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }
    
    console.log('Fetching screenshot from Firecrawl...');
    const scrapeResponse = await fetch('https://api.firecrawl.dev/v1/scrape', {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${firecrawlKey}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        url: formattedUrl,
        formats: ['screenshot', 'markdown', 'html'],
        onlyMainContent: false,
        waitFor: 2000,
      }),
    });
    
    if (!scrapeResponse.ok) {
      const error = await scrapeResponse.text();
      console.error('Firecrawl error:', error);
      throw new Error('Failed to capture website screenshot');
    }
    
    const scrapeData = await scrapeResponse.json();
    const screenshot = scrapeData.data?.screenshot;
    const markdown = scrapeData.data?.markdown;
    
    if (!screenshot) {
      throw new Error('No screenshot returned from website capture');
    }
    
    console.log('Analyzing design with Vision AI...');
    const designAnalysis = await analyzeDesignWithVision(screenshot);
    
    console.log('Generating code from design...');
    const generatedCode = await generateCodeFromDesign(designAnalysis, formattedUrl);
    
    // Calculate originality and required changes
    const { score, requiredChanges, canPublish } = calculateOriginalityAndChanges(ownership.isOwn);
    
    const result: CloneResult = {
      success: true,
      isOwnSite: ownership.isOwn,
      originalUrl: formattedUrl,
      designAnalysis: {
        layout: designAnalysis.layout || '',
        colors: designAnalysis.colors || [],
        typography: designAnalysis.typography || '',
        components: designAnalysis.components || [],
      },
      generatedCode,
      originalityScore: score,
      requiredChanges,
      canPublish,
      message: ownership.isOwn
        ? `✅ This is your own site${ownership.matchedProject ? ` (${ownership.matchedProject})` : ''}! You can freely clone and publish it.`
        : `⚠️ This is an external site. You must make at least 25% changes before publishing to avoid copyright issues. Current originality: ${score}%`,
    };
    
    return new Response(
      JSON.stringify(result),
      { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );
    
  } catch (error) {
    console.error('Clone error:', error);
    const errorMessage = error instanceof Error ? error.message : 'Clone failed';
    
    return new Response(
      JSON.stringify({ success: false, error: errorMessage }),
      { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );
  }
});
