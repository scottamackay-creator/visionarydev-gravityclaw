import { serve } from "https://deno.land/std@0.168.0/http/server.ts";

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

interface FigmaRequest {
  url: string;
  nodeId?: string;
}

serve(async (req) => {
  // Handle CORS preflight
  if (req.method === 'OPTIONS') {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const { url } = await req.json() as FigmaRequest;

    if (!url || !url.includes('figma.com')) {
      return new Response(
        JSON.stringify({ error: 'Valid Figma URL is required' }),
        { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    // Extract file key from Figma URL
    const fileKeyMatch = url.match(/figma\.com\/(file|design)\/([a-zA-Z0-9]+)/);
    if (!fileKeyMatch) {
      return new Response(
        JSON.stringify({ error: 'Could not extract Figma file key from URL' }),
        { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }
    
    const fileKey = fileKeyMatch[2];

    // Extract node ID if present
    let nodeId: string | null = null;
    const nodeIdMatch = url.match(/node-id=([^&]+)/);
    if (nodeIdMatch) {
      nodeId = decodeURIComponent(nodeIdMatch[1]);
    }

    // Generate instructions for the AI to recreate from Figma description
    const figmaPrompt = `You are analyzing a Figma design file to recreate it as web code.

Figma File: ${fileKey}
${nodeId ? `Selected Node: ${nodeId}` : 'Full page design'}

Since we cannot directly access the Figma API without user credentials, please help the user recreate their design by:

1. Asking them to describe the key elements of their Figma design
2. Requesting a screenshot of the design if available
3. Suggesting they export specific values (colors, fonts, spacing) from Figma

Once they provide these details, I'll help recreate the design with:
- Semantic HTML structure
- Tailwind CSS for styling
- Responsive breakpoints
- Modern design patterns

Please upload a screenshot of your Figma design, or describe the main components you want to recreate.`;

    // For a more complete implementation, we could:
    // 1. Use Figma API if user provides their access token
    // 2. Use a screenshot service to capture the Figma preview
    // 3. Integrate with Figma's embed/preview functionality

    return new Response(
      JSON.stringify({
        success: true,
        fileKey,
        nodeId,
        prompt: figmaPrompt,
        suggestion: 'Please upload a screenshot of your Figma design for accurate recreation',
        instructions: [
          'Export your design as PNG from Figma',
          'Or describe the main components and layout',
          'Share specific colors, fonts, and spacing values'
        ]
      }),
      { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );
  } catch (error: unknown) {
    const errorMessage = error instanceof Error ? error.message : 'Unknown error';
    console.error('Figma analyze error:', errorMessage);
    
    return new Response(
      JSON.stringify({ error: errorMessage }),
      { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );
  }
});
