import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

function minifyHTML(html: string): string {
  return html
    .replace(/\s+/g, ' ')
    .replace(/>\s+</g, '><')
    .replace(/<!--[\s\S]*?-->/g, '')
    .trim();
}

function minifyCSS(css: string): string {
  return css
    .replace(/\/\*[\s\S]*?\*\//g, '')
    .replace(/\s+/g, ' ')
    .replace(/\s*([{}:;,])\s*/g, '$1')
    .replace(/;}/g, '}')
    .trim();
}

function minifyJS(js: string): string {
  // Basic minification - in production use a proper minifier
  return js
    .replace(/\/\/.*$/gm, '')
    .replace(/\/\*[\s\S]*?\*\//g, '')
    .replace(/\s+/g, ' ')
    .trim();
}

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const supabase = createClient(
      Deno.env.get('SUPABASE_URL') ?? '',
      Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') ?? ''
    );

    const { projectId, optimize = true } = await req.json();

    if (!projectId) {
      return new Response(
        JSON.stringify({ error: 'Project ID is required' }),
        { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    // Get project data
    const { data: project, error: projectError } = await supabase
      .from('projects')
      .select('*')
      .eq('id', projectId)
      .single();

    if (projectError || !project) {
      return new Response(
        JSON.stringify({ error: 'Project not found' }),
        { status: 404, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    // Get next build number
    const { data: lastBuild } = await supabase
      .from('build_logs')
      .select('build_number')
      .eq('project_id', projectId)
      .order('build_number', { ascending: false })
      .limit(1)
      .maybeSingle();

    const buildNumber = (lastBuild?.build_number || 0) + 1;

    // Create build log entry
    const { data: buildLog, error: buildError } = await supabase
      .from('build_logs')
      .insert({
        project_id: projectId,
        build_number: buildNumber,
        status: 'running',
        started_at: new Date().toISOString(),
        trigger_type: 'manual',
        logs: ['Build started...'],
      })
      .select()
      .single();

    if (buildError) {
      throw buildError;
    }

    const logs: string[] = ['Build started...'];
    let html = project.html_content || '';
    let css = project.css_content || '';
    let js = project.js_content || '';

    try {
      // Optimization step
      if (optimize) {
        logs.push('Optimizing assets...');
        
        const originalSize = html.length + css.length + js.length;
        
        html = minifyHTML(html);
        css = minifyCSS(css);
        js = minifyJS(js);
        
        const optimizedSize = html.length + css.length + js.length;
        const savings = Math.round((1 - optimizedSize / originalSize) * 100);
        
        logs.push(`Minification complete. Reduced size by ${savings}%`);
      }

      // Combine into single output
      const combinedHtml = `
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>${project.title}</title>
  <style>${css}</style>
</head>
<body>
${html}
<script>${js}</script>
</body>
</html>`.trim();

      logs.push('Build artifacts created');
      logs.push('Build complete!');

      // Update build log with success
      await supabase
        .from('build_logs')
        .update({
          status: 'success',
          completed_at: new Date().toISOString(),
          logs,
          artifacts: {
            html: combinedHtml,
            size: combinedHtml.length,
          },
        })
        .eq('id', buildLog.id);

      return new Response(
        JSON.stringify({
          success: true,
          buildNumber,
          output: combinedHtml,
          size: combinedHtml.length,
        }),
        { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );

    } catch (buildErr: unknown) {
      const errMsg = buildErr instanceof Error ? buildErr.message : 'Unknown error';
      logs.push(`Build failed: ${errMsg}`);
      
      await supabase
        .from('build_logs')
        .update({
          status: 'failed',
          completed_at: new Date().toISOString(),
          error_message: errMsg,
          logs,
        })
        .eq('id', buildLog.id);

      throw new Error(errMsg);
    }

  } catch (error: unknown) {
    const errMsg = error instanceof Error ? error.message : 'Unknown error';
    console.error('Build error:', error);
    return new Response(
      JSON.stringify({ error: 'Build failed', details: errMsg }),
      { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );
  }
});
