import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const supabaseUrl = Deno.env.get('SUPABASE_URL')!;
    const supabaseKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;
    const supabase = createClient(supabaseUrl, supabaseKey);

    const { action, code, componentName, projectId, format = 'markdown' } = await req.json();

    if (action === 'generate-component-docs') {
      // Generate documentation for a React component
      const docs = generateComponentDocs(code, componentName);
      return new Response(JSON.stringify({ success: true, docs }), {
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }

    if (action === 'generate-api-docs') {
      // Generate API documentation from edge functions
      const apiDocs = generateAPIDocs(code);
      return new Response(JSON.stringify({ success: true, docs: apiDocs }), {
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }

    if (action === 'generate-project-readme') {
      // Generate full project README
      const { data: project } = await supabase
        .from('projects')
        .select('*')
        .eq('id', projectId)
        .single();

      const { data: files } = await supabase
        .from('admin_project_files')
        .select('file_path, file_type')
        .eq('project_id', projectId);

      const readme = generateProjectReadme(project, files || []);
      return new Response(JSON.stringify({ success: true, readme }), {
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }

    if (action === 'generate-hook-docs') {
      const hookDocs = generateHookDocs(code, componentName);
      return new Response(JSON.stringify({ success: true, docs: hookDocs }), {
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }

    if (action === 'generate-type-docs') {
      const typeDocs = generateTypeDocs(code);
      return new Response(JSON.stringify({ success: true, docs: typeDocs }), {
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }

    return new Response(JSON.stringify({
      success: false,
      error: 'Unknown action',
      availableActions: [
        'generate-component-docs',
        'generate-api-docs',
        'generate-project-readme',
        'generate-hook-docs',
        'generate-type-docs',
      ],
    }), {
      status: 400,
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    });

  } catch (error: unknown) {
    const errorMessage = error instanceof Error ? error.message : 'Unknown error';
    console.error('Documentation error:', error);
    return new Response(JSON.stringify({
      success: false,
      error: errorMessage,
    }), {
      status: 500,
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    });
  }
});

function generateComponentDocs(code: string, name: string): string {
  const propsMatch = code.match(/interface\s+(\w+Props)\s*\{([^}]+)\}/);
  const props = propsMatch ? parseProps(propsMatch[2]) : [];
  
  const hooks = code.match(/use[A-Z]\w+/g) || [];
  const imports = code.match(/import\s+.*from\s+['"]([^'"]+)['"]/g) || [];
  
  return `# ${name}

## Overview
React component for ${name.replace(/([A-Z])/g, ' $1').trim().toLowerCase()}.

## Props
${props.length ? props.map(p => `- \`${p.name}\`: ${p.type} ${p.optional ? '(optional)' : '(required)'} - ${p.description}`).join('\n') : 'No props defined.'}

## Hooks Used
${[...new Set(hooks)].map(h => `- \`${h}\``).join('\n') || 'None'}

## Dependencies
${imports.map(i => `- ${i.match(/from\s+['"]([^'"]+)['"]/)?.[1]}`).join('\n') || 'None'}

## Usage
\`\`\`tsx
import { ${name} } from './${name}';

<${name} />
\`\`\`
`;
}

function generateAPIDocs(code: string): string {
  const endpoints: string[] = [];
  
  const actionMatches = code.matchAll(/if\s*\(\s*action\s*===?\s*['"]([^'"]+)['"]\s*\)/g);
  for (const match of actionMatches) {
    endpoints.push(match[1]);
  }

  return `# API Documentation

## Endpoints
${endpoints.map(e => `### ${e}\n\`POST /functions/v1/{function-name}\`\n\nBody: \`{ "action": "${e}" }\``).join('\n\n')}

## Authentication
Include Bearer token in Authorization header.

## Response Format
\`\`\`json
{
  "success": true,
  "data": {}
}
\`\`\`
`;
}

function generateProjectReadme(project: any, files: any[]): string {
  const filesByType = files.reduce((acc: Record<string, number>, f) => {
    acc[f.file_type] = (acc[f.file_type] || 0) + 1;
    return acc;
  }, {});

  return `# ${project?.title || 'Project'}

${project?.description || 'No description provided.'}

## Tech Stack
- React + TypeScript
- Tailwind CSS
- Supabase

## Project Structure
${Object.entries(filesByType).map(([type, count]) => `- ${count} ${type} files`).join('\n')}

## Getting Started
1. Clone the repository
2. Install dependencies: \`npm install\`
3. Start development server: \`npm run dev\`

## License
MIT
`;
}

function generateHookDocs(code: string, name: string): string {
  const returns = code.match(/return\s*\{([^}]+)\}/);
  const returnValues = returns ? returns[1].split(',').map(v => v.trim().split(':')[0].trim()) : [];

  return `# ${name}

## Overview
Custom React hook for ${name.replace('use', '').replace(/([A-Z])/g, ' $1').trim().toLowerCase()}.

## Returns
${returnValues.map(v => `- \`${v}\``).join('\n') || 'void'}

## Usage
\`\`\`tsx
const { ${returnValues.slice(0, 3).join(', ')} } = ${name}();
\`\`\`
`;
}

function generateTypeDocs(code: string): string {
  const types = code.matchAll(/(?:interface|type)\s+(\w+)\s*[={]([^}]+)[}=;]/g);
  const docs: string[] = [];

  for (const match of types) {
    docs.push(`### ${match[1]}\n\`\`\`typescript\n${match[0]}\n\`\`\``);
  }

  return `# Type Definitions\n\n${docs.join('\n\n')}`;
}

function parseProps(propsStr: string): Array<{name: string, type: string, optional: boolean, description: string}> {
  const props: Array<{name: string, type: string, optional: boolean, description: string}> = [];
  const lines = propsStr.split('\n').filter(l => l.trim());
  
  for (const line of lines) {
    const match = line.match(/(\w+)(\?)?:\s*([^;]+)/);
    if (match) {
      props.push({
        name: match[1],
        type: match[3].trim(),
        optional: !!match[2],
        description: `${match[1]} property`,
      });
    }
  }
  
  return props;
}
