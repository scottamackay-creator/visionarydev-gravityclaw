import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

interface ProjectContextRequest {
  projectId: string;
  userId: string;
  action: 'get' | 'update' | 'analyze';
  fileStructure?: Record<string, unknown>;
  componentMap?: Record<string, unknown>;
  activeFile?: string;
  recentChange?: {
    file: string;
    changeType: string;
    timestamp: string;
  };
}

interface ContextResponse {
  context: {
    fileStructure: Record<string, unknown>;
    componentMap: Record<string, unknown>;
    dependencyGraph: Record<string, unknown>;
    activeFile?: string;
    recentChanges: Array<{
      file: string;
      changeType: string;
      timestamp: string;
    }>;
    designSystemSummary?: string;
    establishedPatterns: string[];
    knownIssues: string[];
  };
  suggestions?: string[];
}

// Analyze code to extract patterns
function extractPatterns(code: string): string[] {
  const patterns: string[] = [];
  
  // Detect CSS frameworks
  if (code.includes('tailwind') || code.includes('class="') && /(?:flex|grid|p-|m-|bg-|text-)/.test(code)) {
    patterns.push('tailwind');
  }
  if (code.includes('bootstrap')) {
    patterns.push('bootstrap');
  }
  
  // Detect component patterns
  if (code.includes('useState')) patterns.push('react-hooks');
  if (code.includes('useEffect')) patterns.push('side-effects');
  if (code.includes('framer-motion') || code.includes('motion.')) patterns.push('animations');
  if (code.includes('lucide-react') || code.includes('heroicons')) patterns.push('icon-library');
  
  // Detect styling patterns
  if (code.includes('glassmorphism') || code.includes('backdrop-blur')) patterns.push('glassmorphism');
  if (code.includes('gradient') || code.includes('bg-gradient')) patterns.push('gradients');
  if (code.includes('dark:') || code.includes('dark-mode')) patterns.push('dark-mode');
  
  return [...new Set(patterns)];
}

// Analyze for potential issues
function detectKnownIssues(code: string): string[] {
  const issues: string[] = [];
  
  if (code.includes('any') && code.includes('typescript')) {
    issues.push('TypeScript "any" types detected');
  }
  if (code.includes('console.log')) {
    issues.push('Debug console.log statements present');
  }
  if (!code.includes('try') && code.includes('fetch')) {
    issues.push('Fetch calls without error handling');
  }
  
  return issues;
}

// Generate design system summary
function generateDesignSummary(html: string, css?: string): string {
  const summary: string[] = [];
  
  // Detect color scheme
  if (html.includes('dark') || (css && css.includes('dark'))) {
    summary.push('Dark theme');
  }
  if (html.includes('gradient') || (css && css.includes('gradient'))) {
    summary.push('Gradient accents');
  }
  
  // Detect typography
  if (css?.includes('font-sans')) summary.push('Sans-serif typography');
  if (css?.includes('font-serif')) summary.push('Serif typography');
  
  // Detect spacing
  if (html.includes('space-y-') || html.includes('gap-')) {
    summary.push('Consistent spacing with gap utilities');
  }
  
  // Detect animations
  if (html.includes('transition') || html.includes('animate-')) {
    summary.push('Transitions/animations enabled');
  }
  
  return summary.join(', ') || 'Custom design system';
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const supabaseUrl = Deno.env.get("SUPABASE_URL")!;
    const supabaseServiceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
    const supabase = createClient(supabaseUrl, supabaseServiceKey);

    const body: ProjectContextRequest = await req.json();
    const { projectId, userId, action, fileStructure, componentMap, activeFile, recentChange } = body;

    if (action === 'get') {
      // Retrieve existing context
      const { data: context } = await supabase
        .from('grok_project_context')
        .select('*')
        .eq('project_id', projectId)
        .eq('user_id', userId)
        .maybeSingle();

      if (context) {
        return new Response(
          JSON.stringify({
            context: {
              fileStructure: context.file_structure || {},
              componentMap: context.component_map || {},
              dependencyGraph: context.dependency_graph || {},
              activeFile: context.active_file,
              recentChanges: context.recent_changes || [],
              designSystemSummary: context.design_system_summary,
              establishedPatterns: context.established_patterns || [],
              knownIssues: context.known_issues || [],
            },
          }),
          { headers: { ...corsHeaders, "Content-Type": "application/json" } }
        );
      }

      // Return empty context if none exists
      return new Response(
        JSON.stringify({
          context: {
            fileStructure: {},
            componentMap: {},
            dependencyGraph: {},
            recentChanges: [],
            establishedPatterns: [],
            knownIssues: [],
          },
        }),
        { headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    if (action === 'update') {
      // Get existing context
      const { data: existing } = await supabase
        .from('grok_project_context')
        .select('*')
        .eq('project_id', projectId)
        .eq('user_id', userId)
        .maybeSingle();

      const updates: Record<string, unknown> = {
        updated_at: new Date().toISOString(),
      };

      if (fileStructure) updates.file_structure = fileStructure;
      if (componentMap) updates.component_map = componentMap;
      if (activeFile) updates.active_file = activeFile;

      // Append recent change
      if (recentChange) {
        const existingChanges = (existing?.recent_changes as Array<unknown>) || [];
        updates.recent_changes = [recentChange, ...existingChanges].slice(0, 50); // Keep last 50
      }

      if (existing) {
        await supabase
          .from('grok_project_context')
          .update(updates)
          .eq('id', existing.id);
      } else {
        await supabase
          .from('grok_project_context')
          .insert({
            project_id: projectId,
            user_id: userId,
            ...updates,
          });
      }

      return new Response(
        JSON.stringify({ success: true }),
        { headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    if (action === 'analyze') {
      // Fetch project files
      const { data: project } = await supabase
        .from('projects')
        .select('html_content, css_content, js_content')
        .eq('id', projectId)
        .maybeSingle();

      if (!project) {
        return new Response(
          JSON.stringify({ error: 'Project not found' }),
          { status: 404, headers: { ...corsHeaders, "Content-Type": "application/json" } }
        );
      }

      const code = `${project.html_content || ''} ${project.css_content || ''} ${project.js_content || ''}`;
      
      const patterns = extractPatterns(code);
      const issues = detectKnownIssues(code);
      const designSummary = generateDesignSummary(project.html_content || '', project.css_content || '');

      // Update context with analysis
      await supabase
        .from('grok_project_context')
        .upsert({
          project_id: projectId,
          user_id: userId,
          established_patterns: patterns,
          known_issues: issues,
          design_system_summary: designSummary,
          last_analyzed_at: new Date().toISOString(),
          updated_at: new Date().toISOString(),
        }, {
          onConflict: 'project_id,user_id',
        });

      return new Response(
        JSON.stringify({
          patterns,
          issues,
          designSummary,
          suggestions: [
            patterns.includes('tailwind') ? 'Continue using Tailwind for consistency' : 'Consider Tailwind for utility-first styling',
            patterns.includes('animations') ? 'Animations detected - ensure they respect prefers-reduced-motion' : 'Consider adding subtle animations',
            issues.length > 0 ? `Address ${issues.length} potential issues` : 'Code looks clean!',
          ],
        }),
        { headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    return new Response(
      JSON.stringify({ error: 'Invalid action' }),
      { status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );

  } catch (error) {
    console.error('Error in grok-project-context:', error);
    return new Response(
      JSON.stringify({ error: error instanceof Error ? error.message : 'Unknown error' }),
      { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  }
});
