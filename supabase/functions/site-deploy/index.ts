import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

interface DeployRequest {
  projectId: string;
  files?: Array<{
    path: string;
    content: string;
  }>;
  hotReload?: boolean;
}

serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    // Verify authorization
    const authHeader = req.headers.get('Authorization');
    if (!authHeader) {
      return new Response(
        JSON.stringify({ success: false, error: 'Authorization required' }),
        { headers: { ...corsHeaders, 'Content-Type': 'application/json' }, status: 401 }
      );
    }

    const supabase = createClient(
      Deno.env.get('SUPABASE_URL') ?? '',
      Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') ?? ''
    );

    // Verify the user is authenticated and is an admin
    const token = authHeader.replace('Bearer ', '');
    const { data: { user }, error: authError } = await supabase.auth.getUser(token);

    if (authError || !user) {
      return new Response(
        JSON.stringify({ success: false, error: 'Invalid authentication' }),
        { headers: { ...corsHeaders, 'Content-Type': 'application/json' }, status: 401 }
      );
    }

    // Check admin role
    const { data: roleData } = await supabase
      .from('user_roles')
      .select('role')
      .eq('user_id', user.id)
      .single();

    if (!roleData || roleData.role !== 'admin') {
      return new Response(
        JSON.stringify({ success: false, error: 'Admin access required' }),
        { headers: { ...corsHeaders, 'Content-Type': 'application/json' }, status: 403 }
      );
    }

    const { projectId, files, hotReload } = await req.json() as DeployRequest;

    if (!projectId) {
      return new Response(
        JSON.stringify({ success: false, error: 'Project ID required' }),
        { headers: { ...corsHeaders, 'Content-Type': 'application/json' }, status: 400 }
      );
    }

    // Fetch project
    const { data: project, error: projectError } = await supabase
      .from('projects')
      .select('*')
      .eq('id', projectId)
      .single();

    if (projectError || !project) {
      return new Response(
        JSON.stringify({ success: false, error: 'Project not found' }),
        { headers: { ...corsHeaders, 'Content-Type': 'application/json' }, status: 404 }
      );
    }

    // If files are provided, update them
    if (files && files.length > 0) {
      for (const file of files) {
        await supabase
          .from('project_files')
          .upsert({
            project_id: projectId,
            file_path: file.path,
            file_name: file.path.split('/').pop() || file.path,
            content: file.content,
            size_bytes: file.content.length,
            updated_at: new Date().toISOString(),
          }, { onConflict: 'project_id,file_path' });
      }
    }

    // Fetch all project files to build the bundle
    const { data: projectFiles } = await supabase
      .from('project_files')
      .select('*')
      .eq('project_id', projectId)
      .eq('is_directory', false);

    // Build HTML bundle from files
    let htmlContent = project.html_content || '';
    let cssContent = project.css_content || '';
    let jsContent = project.js_content || '';

    if (projectFiles) {
      for (const file of projectFiles) {
        if (file.file_type === 'html' && file.file_name === 'index.html') {
          htmlContent = file.content || htmlContent;
        } else if (file.file_type === 'css') {
          cssContent += `\n/* ${file.file_path} */\n${file.content || ''}`;
        } else if (file.file_type === 'javascript' || file.file_type === 'typescript') {
          jsContent += `\n// ${file.file_path}\n${file.content || ''}`;
        }
      }
    }

    // Build the final HTML
    const finalHtml = buildPublishableHtml(
      htmlContent,
      cssContent,
      jsContent,
      project.title
    );

    // Upload to storage
    const fileName = `${projectId}/index.html`;
    const { error: uploadError } = await supabase.storage
      .from('published-projects')
      .upload(fileName, finalHtml, {
        contentType: 'text/html',
        upsert: true,
      });

    if (uploadError) {
      throw new Error(`Upload failed: ${uploadError.message}`);
    }

    // Get public URL
    const { data: { publicUrl } } = supabase.storage
      .from('published-projects')
      .getPublicUrl(fileName);

    // Update project
    await supabase
      .from('projects')
      .update({
        is_published: true,
        published_url: publicUrl,
        published_at: new Date().toISOString(),
        updated_at: new Date().toISOString(),
      })
      .eq('id', projectId);

    // Log the deployment
    await supabase.from('control_room_changes').insert({
      admin_id: user.id,
      component_path: 'site-deploy',
      change_type: 'deploy',
      status: 'deployed',
      deployed_at: new Date().toISOString(),
      grok_reasoning: hotReload ? 'Hot reload deployment' : 'Full site deployment',
    });

    return new Response(
      JSON.stringify({
        success: true,
        url: publicUrl,
        deployedAt: new Date().toISOString(),
        filesUpdated: files?.length || 0,
      }),
      { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );
  } catch (err) {
    console.error('Deploy error:', err);
    return new Response(
      JSON.stringify({
        success: false,
        error: err instanceof Error ? err.message : 'Deployment failed',
      }),
      { headers: { ...corsHeaders, 'Content-Type': 'application/json' }, status: 500 }
    );
  }
});

function buildPublishableHtml(html: string, css: string, js: string, title: string): string {
  // If html already has full structure, enhance it
  if (html.includes('<!DOCTYPE') || html.includes('<html')) {
    return html
      .replace('</head>', `<style>${css}</style></head>`)
      .replace('</body>', `<script>${js}</script></body>`);
  }

  // Build full HTML document
  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>${escapeHtml(title)}</title>
  <meta http-equiv="Content-Security-Policy" content="default-src 'self'; script-src 'self' 'unsafe-inline'; style-src 'self' 'unsafe-inline'; img-src 'self' data: https:; font-src 'self' https:;">
  <style>
${css}
  </style>
</head>
<body>
${html}
  <script>
${js}
  </script>
</body>
</html>`;
}

function escapeHtml(text: string): string {
  return text
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#039;');
}
