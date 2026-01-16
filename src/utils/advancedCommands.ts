// Extended slash commands with new capabilities
import { SLASH_COMMANDS, type SlashCommand } from './slashCommands';

// Additional advanced commands
export const ADVANCED_COMMANDS: SlashCommand[] = [
  // Autonomous Mode
  {
    name: 'auto',
    category: 'ai',
    description: 'Build entire page autonomously from a brief',
    syntax: '/auto [detailed brief]',
    examples: [
      '/auto SaaS landing page for project management tool',
      '/auto portfolio site for photographer with dark theme'
    ],
    parameters: [
      { name: 'brief', type: 'string', required: true },
    ],
  },
  
  // Brand Kit
  {
    name: 'brand',
    category: 'design',
    description: 'Extract brand kit from any website',
    syntax: '/brand [url]',
    examples: [
      '/brand stripe.com',
      '/brand https://linear.app'
    ],
    parameters: [
      { name: 'url', type: 'string', required: true },
    ],
  },
  
  // A/B Variants
  {
    name: 'variant',
    category: 'design',
    description: 'Generate A/B test variants of a component',
    syntax: '/variant [color|layout|style|all]',
    examples: [
      '/variant color',
      '/variant layout',
      '/variant all'
    ],
    parameters: [
      { name: 'type', type: 'enum', required: false, options: ['color', 'layout', 'style', 'all'], default: 'all' },
    ],
  },
  
  // Component Library
  {
    name: 'library',
    category: 'component',
    description: 'Browse and insert from component library',
    syntax: '/library [category]',
    examples: [
      '/library',
      '/library hero',
      '/library pricing'
    ],
    parameters: [
      { name: 'category', type: 'string', required: false },
    ],
  },
  
  // Accessibility
  {
    name: 'wcag',
    category: 'ai',
    description: 'Check WCAG compliance and fix issues',
    syntax: '/wcag [check|fix|report]',
    examples: [
      '/wcag check',
      '/wcag fix',
      '/wcag report'
    ],
    parameters: [
      { name: 'action', type: 'enum', required: false, options: ['check', 'fix', 'report'], default: 'check' },
    ],
  },
  
  // Performance
  {
    name: 'perf',
    category: 'ai',
    description: 'Analyze and optimize performance',
    syntax: '/perf [analyze|optimize]',
    examples: [
      '/perf analyze',
      '/perf optimize'
    ],
    parameters: [
      { name: 'action', type: 'enum', required: false, options: ['analyze', 'optimize'], default: 'analyze' },
    ],
  },
  
  // Competitive Analysis
  {
    name: 'compete',
    category: 'ai',
    description: 'Analyze competition and get strategic insights',
    syntax: '/compete [industry]',
    examples: [
      '/compete SaaS',
      '/compete e-commerce'
    ],
    parameters: [
      { name: 'industry', type: 'string', required: true },
    ],
  },
  
  // Legal/Compliance
  {
    name: 'legal',
    category: 'utility',
    description: 'Add legal compliance notices',
    syntax: '/legal [gdpr|ccpa|cookies]',
    examples: [
      '/legal gdpr',
      '/legal cookies'
    ],
    parameters: [
      { name: 'type', type: 'enum', required: true, options: ['gdpr', 'ccpa', 'cookies', 'privacy', 'terms'] },
    ],
  },
  
  // Figma Design Import
  {
    name: 'figma',
    category: 'design',
    description: 'Import and recreate design from Figma URL',
    syntax: '/figma [figma-url]',
    examples: [
      '/figma https://www.figma.com/file/...',
      '/figma https://www.figma.com/design/...'
    ],
    parameters: [
      { name: 'url', type: 'string', required: true },
    ],
  },
  
  // Smart Design Inspiration (formerly Clone)
  {
    name: 'clone',
    category: 'design',
    description: 'Clone your own sites at 100% fidelity, or reimagine external sites with 25%+ originality transformation',
    syntax: '/clone [url]',
    examples: [
      '/clone stripe.com',
      '/clone https://linear.app',
      '/clone mysite.com (owned = full fidelity)'
    ],
    parameters: [
      { name: 'url', type: 'string', required: true },
      { name: 'disclaimer', type: 'string', required: false, default: 'Your sites: 100% fidelity. External sites: 25%+ transformation.' },
    ],
  },
  
  // Screenshot to Code
  {
    name: 'screenshot',
    category: 'design',
    description: 'Recreate design from uploaded screenshot',
    syntax: '/screenshot',
    examples: ['/screenshot'],
  },
  
  // Dark Mode
  {
    name: 'darkmode',
    category: 'design',
    description: 'Add or toggle dark mode support',
    syntax: '/darkmode [add|toggle|remove]',
    examples: [
      '/darkmode add',
      '/darkmode toggle'
    ],
    parameters: [
      { name: 'action', type: 'enum', required: false, options: ['add', 'toggle', 'remove'], default: 'add' },
    ],
  },
  
  // Sitemap
  {
    name: 'sitemap',
    category: 'utility',
    description: 'Generate XML sitemap',
    syntax: '/sitemap',
    examples: ['/sitemap'],
  },
  
  // Robots.txt
  {
    name: 'robots',
    category: 'utility',
    description: 'Generate or update robots.txt',
    syntax: '/robots',
    examples: ['/robots'],
  },
  
  // Meta Tags
  {
    name: 'meta',
    category: 'content',
    description: 'Generate meta tags for SEO',
    syntax: '/meta [title] [description]',
    examples: [
      '/meta "My Awesome Site" "The best site ever"',
      '/meta'
    ],
  },
  
  // OG Tags
  {
    name: 'og',
    category: 'content',
    description: 'Generate Open Graph tags for social sharing',
    syntax: '/og [title] [description] [image]',
    examples: [
      '/og "Share Title" "Description for social"',
      '/og'
    ],
  },
  
  // Favicon
  {
    name: 'favicon',
    category: 'content',
    description: 'Generate or update favicon',
    syntax: '/favicon [emoji or description]',
    examples: [
      '/favicon 🚀',
      '/favicon blue gradient logo'
    ],
  },
  
  // Minify
  {
    name: 'minify',
    category: 'utility',
    description: 'Minify HTML, CSS, and JS',
    syntax: '/minify [html|css|js|all]',
    examples: [
      '/minify all',
      '/minify css'
    ],
    parameters: [
      { name: 'target', type: 'enum', required: false, options: ['html', 'css', 'js', 'all'], default: 'all' },
    ],
  },
  
  // Embed
  {
    name: 'embed',
    category: 'content',
    description: 'Embed external content',
    syntax: '/embed [youtube|twitter|map|form] [url]',
    examples: [
      '/embed youtube https://youtube.com/watch?v=...',
      '/embed map "New York City"'
    ],
    parameters: [
      { name: 'type', type: 'enum', required: true, options: ['youtube', 'twitter', 'map', 'form', 'codepen'] },
      { name: 'source', type: 'string', required: true },
    ],
  },
];

// Admin-only commands (godmode)
export const ADMIN_COMMANDS: SlashCommand[] = [
  // Create new page
  {
    name: 'new',
    category: 'admin',
    description: 'Create new content (page, component, site)',
    syntax: '/new [page|component|site] [name]',
    examples: [
      '/new page landing',
      '/new component hero-section',
      '/new site crypto-exchange'
    ],
    parameters: [
      { name: 'type', type: 'enum', required: true, options: ['page', 'component', 'site'] },
      { name: 'name', type: 'string', required: true },
    ],
  },
  
  // Publish content
  {
    name: 'publish',
    category: 'admin',
    description: 'Publish current content to destination',
    syntax: '/publish [library|marketplace|deploy]',
    examples: [
      '/publish library',
      '/publish marketplace',
      '/publish deploy'
    ],
    parameters: [
      { name: 'destination', type: 'enum', required: false, options: ['library', 'marketplace', 'deploy'], default: 'library' },
    ],
  },
  
  // Add to library
  {
    name: 'lib-add',
    category: 'admin',
    description: 'Add current creation to admin library',
    syntax: '/lib-add [name] [category]',
    examples: [
      '/lib-add hero-gradient hero',
      '/lib-add pricing-cards pricing'
    ],
    parameters: [
      { name: 'name', type: 'string', required: true },
      { name: 'category', type: 'string', required: false },
    ],
  },
  
  // Generate AI image
  {
    name: 'img',
    category: 'admin',
    description: 'Generate AI image with style',
    syntax: '/img [style] [prompt]',
    examples: [
      '/img hero futuristic city skyline at sunset',
      '/img icon minimalist rocket icon',
      '/img bg abstract gradient mesh'
    ],
    parameters: [
      { name: 'style', type: 'enum', required: false, options: ['hero', 'icon', 'background', 'illustration', 'photo'], default: 'illustration' },
      { name: 'prompt', type: 'string', required: true },
    ],
  },
  
  // Factory - bulk variants
  {
    name: 'factory',
    category: 'admin',
    description: 'Generate multiple template variations',
    syntax: '/factory [count]',
    examples: [
      '/factory 3',
      '/factory 5'
    ],
    parameters: [
      { name: 'count', type: 'number', required: false, default: 3 },
    ],
  },
  
  // Full-fidelity clone for owned sites
  {
    name: 'godclone',
    category: 'admin',
    description: 'Full 100% fidelity clone for sites you own. External sites still require 25%+ transformation for legal safety.',
    syntax: '/godclone [url]',
    examples: [
      '/godclone myownsite.com (100% fidelity)',
      '/godclone client-site.com (with documented permission)'
    ],
    parameters: [
      { name: 'url', type: 'string', required: true },
      { name: 'disclaimer', type: 'string', required: false, default: 'Owned sites: 100% fidelity. External sites: 25%+ originality transformation.' },
    ],
  },
];

// Combine all commands
export const ALL_COMMANDS: SlashCommand[] = [...SLASH_COMMANDS, ...ADVANCED_COMMANDS];

// All commands including admin
export const ALL_COMMANDS_WITH_ADMIN: SlashCommand[] = [...ALL_COMMANDS, ...ADMIN_COMMANDS];

// Command shortcuts/aliases
export const COMMAND_ALIASES: Record<string, string> = {
  'h': 'hero',
  'n': 'nav',
  'c': 'card',
  'f': 'features',
  'p': 'pricing',
  't': 'testimonials',
  'ft': 'footer',
  'fm': 'form',
  'u': 'undo',
  'r': 'redo',
  's': 'save',
  'pub': 'publish',
  'lib': 'library',
  'var': 'variant',
  'dm': 'darkmode',
  'a11y': 'wcag',
  'cp': 'clone',
};

// Resolve alias to full command
export function resolveAlias(input: string): string {
  if (!input.startsWith('/')) return input;
  
  const parts = input.split(/\s+/);
  const commandPart = parts[0].slice(1).toLowerCase();
  
  if (COMMAND_ALIASES[commandPart]) {
    parts[0] = '/' + COMMAND_ALIASES[commandPart];
    return parts.join(' ');
  }
  
  return input;
}
