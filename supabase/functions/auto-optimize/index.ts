import "https://deno.land/x/xhr@0.1.0/mod.ts";
import { serve } from "https://deno.land/std@0.168.0/http/server.ts";

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

interface OptimizeRequest {
  html?: string;
  css?: string;
  js?: string;
  type: 'performance' | 'accessibility' | 'seo' | 'security' | 'all';
}

interface Optimization {
  category: string;
  severity: 'critical' | 'warning' | 'info';
  title: string;
  description: string;
  fix?: string;
  impact: string;
}

function analyzePerformance(html: string, css: string, js: string): Optimization[] {
  const optimizations: Optimization[] = [];

  // Check for inline styles
  const inlineStyleCount = (html.match(/style="/g) || []).length;
  if (inlineStyleCount > 5) {
    optimizations.push({
      category: 'performance',
      severity: 'warning',
      title: 'Excessive inline styles',
      description: `Found ${inlineStyleCount} inline styles. Consider moving to CSS classes.`,
      impact: 'Reduces HTML size and enables caching',
      fix: 'Extract inline styles to CSS classes'
    });
  }

  // Check for large images without lazy loading
  const imgWithoutLazy = (html.match(/<img(?![^>]*loading=)/g) || []).length;
  if (imgWithoutLazy > 0) {
    optimizations.push({
      category: 'performance',
      severity: 'warning',
      title: 'Images without lazy loading',
      description: `${imgWithoutLazy} images could benefit from lazy loading`,
      impact: 'Faster initial page load',
      fix: 'Add loading="lazy" to images below the fold'
    });
  }

  // Check for unused CSS selectors (basic check)
  const cssSelectors = css.match(/[.#][a-zA-Z][a-zA-Z0-9_-]*/g) || [];
  const uniqueSelectors = [...new Set(cssSelectors)];
  if (uniqueSelectors.length > 100) {
    optimizations.push({
      category: 'performance',
      severity: 'info',
      title: 'Large CSS file',
      description: `Found ${uniqueSelectors.length} unique selectors. Consider code splitting.`,
      impact: 'Reduced CSS bundle size'
    });
  }

  // Check for console.log in JS
  const consoleLogs = (js.match(/console\.(log|debug|info)/g) || []).length;
  if (consoleLogs > 0) {
    optimizations.push({
      category: 'performance',
      severity: 'info',
      title: 'Console statements in production',
      description: `Found ${consoleLogs} console statements`,
      impact: 'Cleaner production code',
      fix: 'Remove or conditionally disable console statements'
    });
  }

  return optimizations;
}

function analyzeAccessibility(html: string): Optimization[] {
  const optimizations: Optimization[] = [];

  // Check for images without alt
  const imgWithoutAlt = (html.match(/<img(?![^>]*alt=)/g) || []).length;
  if (imgWithoutAlt > 0) {
    optimizations.push({
      category: 'accessibility',
      severity: 'critical',
      title: 'Images missing alt text',
      description: `${imgWithoutAlt} images lack alt attributes`,
      impact: 'Screen reader users cannot understand images',
      fix: 'Add descriptive alt text to all images'
    });
  }

  // Check for buttons without accessible names
  const buttonsWithoutLabel = (html.match(/<button(?![^>]*(aria-label|title))[^>]*><(svg|i|span class="icon)/g) || []).length;
  if (buttonsWithoutLabel > 0) {
    optimizations.push({
      category: 'accessibility',
      severity: 'critical',
      title: 'Icon buttons without labels',
      description: `${buttonsWithoutLabel} icon buttons lack accessible names`,
      impact: 'Screen reader users cannot understand button purpose',
      fix: 'Add aria-label to icon-only buttons'
    });
  }

  // Check for form inputs without labels
  const inputsWithoutLabel = (html.match(/<input(?![^>]*aria-label)[^>]*(?<!<label[^>]*>)$/gm) || []).length;
  if (inputsWithoutLabel > 0) {
    optimizations.push({
      category: 'accessibility',
      severity: 'warning',
      title: 'Form inputs may lack labels',
      description: 'Some inputs might not have associated labels',
      impact: 'Form fields harder to understand',
      fix: 'Associate labels with inputs using for/id or aria-label'
    });
  }

  // Check for color contrast (basic - just flags potential issues)
  const lowContrastPatterns = ['text-gray-400', 'text-muted', 'opacity-50'];
  const potentialContrastIssues = lowContrastPatterns.filter(p => html.includes(p)).length;
  if (potentialContrastIssues > 0) {
    optimizations.push({
      category: 'accessibility',
      severity: 'info',
      title: 'Potential color contrast issues',
      description: 'Some text may have insufficient contrast',
      impact: 'Harder to read for users with visual impairments',
      fix: 'Verify color contrast ratios meet WCAG guidelines'
    });
  }

  // Check for heading hierarchy
  const headings = html.match(/<h[1-6]/g) || [];
  const headingLevels = headings.map(h => parseInt(h.charAt(2)));
  let hasSkippedLevel = false;
  for (let i = 1; i < headingLevels.length; i++) {
    if (headingLevels[i] - headingLevels[i-1] > 1) {
      hasSkippedLevel = true;
      break;
    }
  }
  if (hasSkippedLevel) {
    optimizations.push({
      category: 'accessibility',
      severity: 'warning',
      title: 'Heading hierarchy issues',
      description: 'Headings skip levels (e.g., h1 to h3)',
      impact: 'Confusing navigation for screen readers',
      fix: 'Use sequential heading levels'
    });
  }

  return optimizations;
}

function analyzeSEO(html: string): Optimization[] {
  const optimizations: Optimization[] = [];

  // Check for meta description
  if (!html.includes('meta name="description"')) {
    optimizations.push({
      category: 'seo',
      severity: 'critical',
      title: 'Missing meta description',
      description: 'Page lacks a meta description',
      impact: 'Poor search result snippets',
      fix: 'Add <meta name="description" content="...">'
    });
  }

  // Check for title tag
  if (!html.includes('<title>') || html.includes('<title></title>')) {
    optimizations.push({
      category: 'seo',
      severity: 'critical',
      title: 'Missing or empty title tag',
      description: 'Page lacks a proper title',
      impact: 'Poor search rankings and unclear browser tabs',
      fix: 'Add descriptive <title> tag'
    });
  }

  // Check for canonical URL
  if (!html.includes('rel="canonical"')) {
    optimizations.push({
      category: 'seo',
      severity: 'warning',
      title: 'Missing canonical URL',
      description: 'No canonical URL specified',
      impact: 'Potential duplicate content issues',
      fix: 'Add <link rel="canonical" href="...">'
    });
  }

  // Check for Open Graph tags
  if (!html.includes('og:title') || !html.includes('og:description')) {
    optimizations.push({
      category: 'seo',
      severity: 'info',
      title: 'Missing Open Graph tags',
      description: 'Social media previews may not display correctly',
      impact: 'Poor social media sharing appearance',
      fix: 'Add og:title, og:description, og:image meta tags'
    });
  }

  // Check for structured data
  if (!html.includes('application/ld+json')) {
    optimizations.push({
      category: 'seo',
      severity: 'info',
      title: 'Missing structured data',
      description: 'No JSON-LD structured data found',
      impact: 'Missing rich snippets in search results',
      fix: 'Add JSON-LD schema markup'
    });
  }

  return optimizations;
}

function analyzeSecurity(html: string, js: string): Optimization[] {
  const optimizations: Optimization[] = [];

  // Check for inline scripts
  const inlineScripts = (html.match(/<script(?![^>]*src=)[^>]*>/g) || []).length;
  if (inlineScripts > 2) {
    optimizations.push({
      category: 'security',
      severity: 'warning',
      title: 'Multiple inline scripts',
      description: `${inlineScripts} inline scripts found`,
      impact: 'CSP configuration more difficult',
      fix: 'Move scripts to external files'
    });
  }

  // Check for dangerous patterns in JS
  const dangerousPatterns = [
    { pattern: /eval\s*\(/g, name: 'eval()' },
    { pattern: /innerHTML\s*=/g, name: 'innerHTML assignment' },
    { pattern: /document\.write/g, name: 'document.write()' },
  ];

  for (const { pattern, name } of dangerousPatterns) {
    const matches = (js.match(pattern) || []).length;
    if (matches > 0) {
      optimizations.push({
        category: 'security',
        severity: 'critical',
        title: `Potentially unsafe: ${name}`,
        description: `Found ${matches} uses of ${name}`,
        impact: 'XSS vulnerability risk',
        fix: `Replace ${name} with safer alternatives`
      });
    }
  }

  // Check for external resources without integrity
  const externalWithoutIntegrity = (html.match(/<(script|link)[^>]*src=[^>]*(?!integrity)[^>]*>/g) || []).length;
  if (externalWithoutIntegrity > 0) {
    optimizations.push({
      category: 'security',
      severity: 'info',
      title: 'External resources without SRI',
      description: 'External scripts/styles lack integrity checks',
      impact: 'Vulnerable to CDN compromises',
      fix: 'Add integrity and crossorigin attributes'
    });
  }

  return optimizations;
}

serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const { html = '', css = '', js = '', type = 'all' } = await req.json() as OptimizeRequest;

    let optimizations: Optimization[] = [];

    if (type === 'all' || type === 'performance') {
      optimizations.push(...analyzePerformance(html, css, js));
    }
    if (type === 'all' || type === 'accessibility') {
      optimizations.push(...analyzeAccessibility(html));
    }
    if (type === 'all' || type === 'seo') {
      optimizations.push(...analyzeSEO(html));
    }
    if (type === 'all' || type === 'security') {
      optimizations.push(...analyzeSecurity(html, js));
    }

    // Sort by severity
    const severityOrder = { critical: 0, warning: 1, info: 2 };
    optimizations.sort((a, b) => severityOrder[a.severity] - severityOrder[b.severity]);

    // Calculate scores
    const scores = {
      performance: 100 - optimizations.filter(o => o.category === 'performance').reduce((acc, o) => 
        acc + (o.severity === 'critical' ? 20 : o.severity === 'warning' ? 10 : 5), 0),
      accessibility: 100 - optimizations.filter(o => o.category === 'accessibility').reduce((acc, o) => 
        acc + (o.severity === 'critical' ? 25 : o.severity === 'warning' ? 15 : 5), 0),
      seo: 100 - optimizations.filter(o => o.category === 'seo').reduce((acc, o) => 
        acc + (o.severity === 'critical' ? 20 : o.severity === 'warning' ? 10 : 5), 0),
      security: 100 - optimizations.filter(o => o.category === 'security').reduce((acc, o) => 
        acc + (o.severity === 'critical' ? 30 : o.severity === 'warning' ? 15 : 5), 0),
    };

    // Ensure scores don't go below 0
    Object.keys(scores).forEach(key => {
      scores[key as keyof typeof scores] = Math.max(0, scores[key as keyof typeof scores]);
    });

    const overallScore = Math.round(
      (scores.performance + scores.accessibility + scores.seo + scores.security) / 4
    );

    return new Response(
      JSON.stringify({
        success: true,
        scores: {
          overall: overallScore,
          ...scores
        },
        optimizations,
        summary: {
          critical: optimizations.filter(o => o.severity === 'critical').length,
          warnings: optimizations.filter(o => o.severity === 'warning').length,
          info: optimizations.filter(o => o.severity === 'info').length,
          total: optimizations.length
        }
      }),
      { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );
  } catch (error: unknown) {
    console.error('Auto-optimize error:', error);
    const errorMessage = error instanceof Error ? error.message : 'Unknown error';
    return new Response(
      JSON.stringify({ success: false, error: errorMessage }),
      { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );
  }
});
