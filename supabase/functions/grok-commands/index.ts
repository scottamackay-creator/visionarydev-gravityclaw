import { serve } from "https://deno.land/std@0.168.0/http/server.ts";

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

interface SlashCommand {
  name: string;
  category: string;
  args: string[];
  options: Record<string, string>;
  raw: string;
}

// Parse slash command
function parseCommand(input: string): SlashCommand | null {
  const trimmed = input.trim();
  if (!trimmed.startsWith('/')) return null;

  const parts = trimmed.split(/\s+/);
  const commandName = parts[0].slice(1).toLowerCase();
  const args = parts.slice(1);

  const options: Record<string, string> = {};
  const cleanArgs: string[] = [];

  for (const arg of args) {
    if (arg.includes(':') || arg.includes('=')) {
      const [key, value] = arg.split(/[:=]/);
      options[key] = value || 'true';
    } else {
      cleanArgs.push(arg);
    }
  }

  // Determine category
  const designCommands = ['generate', 'style', 'theme', 'colors', 'layout', 'animate', 'responsive'];
  const componentCommands = ['hero', 'nav', 'card', 'cta', 'footer', 'pricing', 'testimonials', 'features', 'faq', 'form'];
  const editCommands = ['edit', 'replace', 'remove', 'duplicate', 'move'];
  const contentCommands = ['copy', 'image', 'icon'];
  const utilityCommands = ['undo', 'redo', 'save', 'preview', 'export', 'publish'];
  const aiCommands = ['improve', 'explain', 'suggest', 'fix', 'refactor', 'simplify', 'a11y', 'seo'];

  let category = 'unknown';
  if (designCommands.includes(commandName)) category = 'design';
  else if (componentCommands.includes(commandName)) category = 'component';
  else if (editCommands.includes(commandName)) category = 'edit';
  else if (contentCommands.includes(commandName)) category = 'content';
  else if (utilityCommands.includes(commandName)) category = 'utility';
  else if (aiCommands.includes(commandName)) category = 'ai';

  return {
    name: commandName,
    category,
    args: cleanArgs,
    options,
    raw: trimmed,
  };
}

// Convert command to enhanced prompt
function commandToPrompt(cmd: SlashCommand): string {
  const argsStr = cmd.args.join(' ');
  const optionsStr = Object.entries(cmd.options)
    .map(([k, v]) => `${k}: ${v}`)
    .join(', ');

  const baseContext = `You are an expert web designer and developer. Create production-ready, accessible, and responsive code.`;

  switch (cmd.category) {
    case 'component':
      return `${baseContext}

Create a ${cmd.name} component${argsStr ? ` with style: ${argsStr}` : ''}${optionsStr ? ` (${optionsStr})` : ''}.

Requirements:
- Use semantic HTML5 elements
- Apply modern CSS with proper use of CSS variables for theming
- Ensure full responsiveness (mobile-first)
- Include hover/focus states for interactive elements
- Follow WCAG 2.1 AA accessibility guidelines
- Use clean, maintainable code structure

Provide the complete HTML and CSS code.`;

    case 'design':
      return `${baseContext}

Apply ${cmd.name} design changes: ${argsStr} ${optionsStr}

Requirements:
- Maintain consistency with existing design system
- Use CSS custom properties (variables) for colors and spacing
- Ensure changes work across all breakpoints
- Preserve existing functionality

Describe the changes and provide updated code.`;

    case 'edit':
      return `${baseContext}

${cmd.name.charAt(0).toUpperCase() + cmd.name.slice(1)} the following: ${argsStr}

Requirements:
- Make targeted changes without affecting other elements
- Maintain code quality and consistency
- Preserve existing functionality and accessibility

Provide the updated code with explanations.`;

    case 'content':
      return `${baseContext}

Generate ${cmd.name} content: ${argsStr}

Requirements:
- Match the site's tone and voice
- Ensure content is engaging and professional
- Optimize for readability and scannability
- Include appropriate meta information if applicable

Provide the content and any necessary code.`;

    case 'ai':
      const aiPrompts: Record<string, string> = {
        improve: `Analyze and improve the ${argsStr || 'current page'}. Focus on ${optionsStr || 'overall quality'}.`,
        explain: `Explain ${argsStr || 'this code'} in clear, understandable terms.`,
        suggest: `Provide actionable suggestions to improve ${argsStr || 'this design'}.`,
        fix: `Identify and fix issues with ${argsStr || 'the current implementation'}.`,
        refactor: `Refactor ${argsStr || 'the code'} for better maintainability and performance.`,
        simplify: `Simplify ${argsStr || 'the implementation'} while maintaining functionality.`,
        a11y: `${argsStr === 'fix' ? 'Fix' : 'Audit'} accessibility issues following WCAG 2.1 AA guidelines.`,
        seo: `${argsStr === 'optimize' ? 'Optimize' : 'Analyze'} SEO factors and provide recommendations.`,
      };
      return `${baseContext}

${aiPrompts[cmd.name] || `Please ${cmd.name} ${argsStr}.`}

Provide detailed analysis and actionable recommendations with code examples where applicable.`;

    case 'utility':
      // Utility commands are typically handled on the frontend
      return cmd.raw;

    default:
      return cmd.raw;
  }
}

serve(async (req) => {
  // Handle CORS preflight
  if (req.method === 'OPTIONS') {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const { input } = await req.json();

    if (!input) {
      return new Response(
        JSON.stringify({ error: 'Input is required' }),
        { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    const command = parseCommand(input);

    if (!command) {
      return new Response(
        JSON.stringify({ 
          isCommand: false,
          enhancedPrompt: input,
          message: 'Not a slash command'
        }),
        { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    const enhancedPrompt = commandToPrompt(command);

    return new Response(
      JSON.stringify({
        isCommand: true,
        command: command.name,
        category: command.category,
        args: command.args,
        options: command.options,
        enhancedPrompt,
        raw: command.raw,
      }),
      { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );
  } catch (error: unknown) {
    const errorMessage = error instanceof Error ? error.message : 'Unknown error';
    console.error('Command parsing error:', errorMessage);
    
    return new Response(
      JSON.stringify({ error: errorMessage }),
      { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );
  }
});
