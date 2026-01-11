// Slash Command Parser and Definitions

export interface SlashCommand {
  name: string;
  category: 'design' | 'component' | 'edit' | 'content' | 'utility' | 'ai' | 'admin';
  description: string;
  syntax: string;
  examples: string[];
  parameters?: CommandParameter[];
  handler?: (args: ParsedCommand) => string;
}

export interface CommandParameter {
  name: string;
  type: 'string' | 'number' | 'enum' | 'boolean';
  required: boolean;
  options?: string[];
  default?: string | number | boolean;
}

export interface ParsedCommand {
  command: string;
  args: string[];
  options: Record<string, string>;
  raw: string;
}

// All available slash commands
export const SLASH_COMMANDS: SlashCommand[] = [
  // Design Commands
  {
    name: 'generate',
    category: 'design',
    description: 'Generate a new UI component or section',
    syntax: '/generate [component] [style]',
    examples: ['/generate hero bold', '/generate form contact'],
    parameters: [
      { name: 'component', type: 'string', required: true },
      { name: 'style', type: 'string', required: false },
    ],
  },
  {
    name: 'style',
    category: 'design',
    description: 'Modify CSS styling of an element',
    syntax: '/style [element] [property: value]',
    examples: ['/style header background: gradient', '/style buttons rounded-full'],
  },
  {
    name: 'theme',
    category: 'design',
    description: 'Switch or create a theme',
    syntax: '/theme [dark|light|custom-name]',
    examples: ['/theme dark', '/theme cyberpunk'],
    parameters: [
      { name: 'theme', type: 'enum', required: true, options: ['dark', 'light', 'custom'] },
    ],
  },
  {
    name: 'colors',
    category: 'design',
    description: 'Apply a color scheme',
    syntax: '/colors [palette-name or hex codes]',
    examples: ['/colors ocean-blue', '/colors #ff6b6b #4ecdc4'],
  },
  {
    name: 'layout',
    category: 'design',
    description: 'Change layout system',
    syntax: '/layout [bento|grid|flex|masonry]',
    examples: ['/layout bento', '/layout grid 3-columns'],
  },
  {
    name: 'animate',
    category: 'design',
    description: 'Add animation to an element',
    syntax: '/animate [element] [effect] [duration]',
    examples: ['/animate hero fade-in 0.5s', '/animate cards stagger'],
  },
  {
    name: 'responsive',
    category: 'design',
    description: 'Add responsive breakpoint rules',
    syntax: '/responsive [breakpoint] [changes]',
    examples: ['/responsive mobile stack-vertically', '/responsive tablet 2-columns'],
  },

  // Component Commands
  {
    name: 'hero',
    category: 'component',
    description: 'Insert a hero section',
    syntax: '/hero [style: minimal|bold|animated|split]',
    examples: ['/hero bold', '/hero animated gradient'],
  },
  {
    name: 'nav',
    category: 'component',
    description: 'Add a navigation bar',
    syntax: '/nav [style: sticky|transparent|hamburger]',
    examples: ['/nav sticky', '/nav transparent glass'],
  },
  {
    name: 'card',
    category: 'component',
    description: 'Create a card component',
    syntax: '/card [variant: glass|solid|outline|gradient]',
    examples: ['/card glass', '/card solid shadow-lg'],
  },
  {
    name: 'cta',
    category: 'component',
    description: 'Add a call-to-action button',
    syntax: '/cta [text] [style: glow|gradient|outline]',
    examples: ['/cta "Get Started" glow', '/cta "Learn More" gradient'],
  },
  {
    name: 'footer',
    category: 'component',
    description: 'Add a footer section',
    syntax: '/footer [columns: 2|3|4|compact]',
    examples: ['/footer 4', '/footer compact dark'],
  },
  {
    name: 'pricing',
    category: 'component',
    description: 'Insert a pricing table',
    syntax: '/pricing [tiers: 2|3|4]',
    examples: ['/pricing 3', '/pricing 2 highlighted'],
  },
  {
    name: 'testimonials',
    category: 'component',
    description: 'Add a testimonials section',
    syntax: '/testimonials [layout: carousel|grid|stack]',
    examples: ['/testimonials carousel', '/testimonials grid 3'],
  },
  {
    name: 'features',
    category: 'component',
    description: 'Add a features section',
    syntax: '/features [layout: bento|grid|list|icons]',
    examples: ['/features bento', '/features grid icons'],
  },
  {
    name: 'faq',
    category: 'component',
    description: 'Add a FAQ section',
    syntax: '/faq [style: accordion|tabs|simple]',
    examples: ['/faq accordion', '/faq tabs'],
  },
  {
    name: 'form',
    category: 'component',
    description: 'Insert a form',
    syntax: '/form [type: contact|signup|login|newsletter]',
    examples: ['/form contact', '/form signup minimal'],
  },

  // Edit Commands
  {
    name: 'edit',
    category: 'edit',
    description: 'Modify a specific element',
    syntax: '/edit [selector] [changes]',
    examples: ['/edit header add logo', '/edit .button change color to blue'],
  },
  {
    name: 'replace',
    category: 'edit',
    description: 'Swap content or element',
    syntax: '/replace [old] with [new]',
    examples: ['/replace hero with video-hero', '/replace icons with illustrations'],
  },
  {
    name: 'remove',
    category: 'edit',
    description: 'Delete an element',
    syntax: '/remove [selector or description]',
    examples: ['/remove footer', '/remove the second card'],
  },
  {
    name: 'duplicate',
    category: 'edit',
    description: 'Clone elements',
    syntax: '/duplicate [element] [count]',
    examples: ['/duplicate card 3', '/duplicate section'],
  },
  {
    name: 'move',
    category: 'edit',
    description: 'Reorder elements',
    syntax: '/move [element] [before|after] [target]',
    examples: ['/move cta after hero', '/move pricing before testimonials'],
  },

  // Content Commands
  {
    name: 'copy',
    category: 'content',
    description: 'Generate copy/text',
    syntax: '/copy [tone: professional|casual|bold|friendly]',
    examples: ['/copy professional for SaaS', '/copy casual for blog'],
  },
  {
    name: 'image',
    category: 'content',
    description: 'Add placeholder or AI image',
    syntax: '/image [description] [size]',
    examples: ['/image tech abstract 800x600', '/image team photo'],
  },
  {
    name: 'icon',
    category: 'content',
    description: 'Insert an icon',
    syntax: '/icon [name] [size] [color]',
    examples: ['/icon arrow-right 24 blue', '/icon check green'],
  },

  // Utility Commands
  {
    name: 'undo',
    category: 'utility',
    description: 'Revert recent changes',
    syntax: '/undo [steps]',
    examples: ['/undo', '/undo 3'],
  },
  {
    name: 'redo',
    category: 'utility',
    description: 'Restore reverted changes',
    syntax: '/redo [steps]',
    examples: ['/redo', '/redo 2'],
  },
  {
    name: 'save',
    category: 'utility',
    description: 'Create a save checkpoint',
    syntax: '/save [version-name]',
    examples: ['/save before-redesign', '/save v2'],
  },
  {
    name: 'preview',
    category: 'utility',
    description: 'Change preview size',
    syntax: '/preview [mobile|tablet|desktop]',
    examples: ['/preview mobile', '/preview tablet'],
  },
  {
    name: 'export',
    category: 'utility',
    description: 'Export the code',
    syntax: '/export [format: html|react|vue]',
    examples: ['/export html', '/export react'],
  },
  {
    name: 'publish',
    category: 'utility',
    description: 'Deploy current version',
    syntax: '/publish',
    examples: ['/publish'],
  },

  // AI Enhancement Commands
  {
    name: 'improve',
    category: 'ai',
    description: 'Auto-optimize an aspect',
    syntax: '/improve [seo|speed|a11y|security|design]',
    examples: ['/improve seo', '/improve a11y', '/improve design'],
  },
  {
    name: 'explain',
    category: 'ai',
    description: 'Get explanation of element or code',
    syntax: '/explain [element or code]',
    examples: ['/explain this CSS', '/explain the grid layout'],
  },
  {
    name: 'suggest',
    category: 'ai',
    description: 'Get AI recommendations',
    syntax: '/suggest',
    examples: ['/suggest', '/suggest improvements'],
  },
  {
    name: 'fix',
    category: 'ai',
    description: 'Auto-repair problems',
    syntax: '/fix [error or issue]',
    examples: ['/fix alignment', '/fix the console errors'],
  },
  {
    name: 'refactor',
    category: 'ai',
    description: 'Clean up and optimize code',
    syntax: '/refactor [element]',
    examples: ['/refactor CSS', '/refactor the form component'],
  },
  {
    name: 'simplify',
    category: 'ai',
    description: 'Reduce complexity',
    syntax: '/simplify [element]',
    examples: ['/simplify the layout', '/simplify animations'],
  },
  {
    name: 'a11y',
    category: 'ai',
    description: 'Fix accessibility issues',
    syntax: '/a11y [check|fix]',
    examples: ['/a11y check', '/a11y fix'],
  },
  {
    name: 'seo',
    category: 'ai',
    description: 'Optimize for search engines',
    syntax: '/seo [analyze|optimize]',
    examples: ['/seo analyze', '/seo optimize'],
  },
];

// Parse a slash command from input
export function parseSlashCommand(input: string): ParsedCommand | null {
  const trimmed = input.trim();
  if (!trimmed.startsWith('/')) return null;

  const parts = trimmed.split(/\s+/);
  const commandName = parts[0].slice(1).toLowerCase();
  const args = parts.slice(1);

  // Parse options (key:value or key=value)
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

  return {
    command: commandName,
    args: cleanArgs,
    options,
    raw: trimmed,
  };
}

// Find command by name
export function findCommand(name: string): SlashCommand | undefined {
  return SLASH_COMMANDS.find(cmd => cmd.name === name.toLowerCase());
}

// Get commands by category
export function getCommandsByCategory(category: SlashCommand['category']): SlashCommand[] {
  return SLASH_COMMANDS.filter(cmd => cmd.category === category);
}

// Search commands by query
export function searchCommands(query: string): SlashCommand[] {
  const lowerQuery = query.toLowerCase();
  return SLASH_COMMANDS.filter(cmd => 
    cmd.name.includes(lowerQuery) ||
    cmd.description.toLowerCase().includes(lowerQuery) ||
    cmd.category.includes(lowerQuery)
  );
}

// Convert parsed command to AI prompt enhancement
export function commandToPrompt(parsed: ParsedCommand): string {
  const cmd = findCommand(parsed.command);
  if (!cmd) return parsed.raw;

  const argsStr = parsed.args.join(' ');
  const optionsStr = Object.entries(parsed.options)
    .map(([k, v]) => `${k}: ${v}`)
    .join(', ');

  // Generate enhanced prompt based on command type
  switch (cmd.category) {
    case 'component':
      return `Create a ${parsed.command} component${argsStr ? ` with style: ${argsStr}` : ''}${optionsStr ? ` (${optionsStr})` : ''}. Use modern design patterns, semantic HTML, and make it fully responsive.`;
    
    case 'design':
      return `Apply ${parsed.command} design changes: ${argsStr} ${optionsStr}. Ensure consistency with the existing design system.`;
    
    case 'edit':
      return `${parsed.command.charAt(0).toUpperCase() + parsed.command.slice(1)} the following: ${argsStr}. Preserve existing functionality.`;
    
    case 'content':
      return `Generate ${parsed.command} content: ${argsStr}. Match the site's tone and style.`;
    
    case 'ai':
      return `Please ${parsed.command} ${argsStr || 'this page'}. Provide detailed analysis and actionable improvements.`;
    
    case 'utility':
      return parsed.raw; // Utility commands are handled directly
    
    default:
      return parsed.raw;
  }
}

// Category metadata
export const COMMAND_CATEGORIES = {
  design: { label: 'Design', icon: 'Palette', color: 'text-purple-500' },
  component: { label: 'Components', icon: 'Layers', color: 'text-blue-500' },
  edit: { label: 'Edit', icon: 'Edit3', color: 'text-orange-500' },
  content: { label: 'Content', icon: 'FileText', color: 'text-green-500' },
  utility: { label: 'Utility', icon: 'Settings', color: 'text-gray-500' },
  ai: { label: 'AI', icon: 'Sparkles', color: 'text-pink-500' },
};
