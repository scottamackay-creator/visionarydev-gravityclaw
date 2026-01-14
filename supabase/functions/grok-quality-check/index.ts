import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

interface QualityCheckRequest {
  projectId: string;
  html: string;
  css?: string;
  js?: string;
}

interface Issue {
  type: 'error' | 'warning' | 'info';
  category: 'accessibility' | 'performance' | 'seo' | 'mobile' | 'best_practice';
  message: string;
  element?: string;
  autoFixable: boolean;
  fix?: string;
}

// Accessibility checks
function checkAccessibility(html: string): Issue[] {
  const issues: Issue[] = [];

  // Check for images without alt text
  const imgMatches = html.match(/<img[^>]*>/gi) || [];
  for (const img of imgMatches) {
    if (!img.includes('alt=') || img.includes('alt=""') || img.includes("alt=''")) {
      issues.push({
        type: 'error',
        category: 'accessibility',
        message: 'Image missing alt text',
        element: img.slice(0, 100),
        autoFixable: true,
        fix: 'Add descriptive alt text to image',
      });
    }
  }

  // Check for buttons without accessible text
  const buttonMatches = html.match(/<button[^>]*>[\s\S]*?<\/button>/gi) || [];
  for (const btn of buttonMatches) {
    if (!btn.includes('aria-label') && /<button[^>]*>\s*<\/button>/.test(btn)) {
      issues.push({
        type: 'error',
        category: 'accessibility',
        message: 'Button has no accessible text',
        element: btn.slice(0, 100),
        autoFixable: true,
        fix: 'Add text content or aria-label to button',
      });
    }
  }

  // Check for form inputs without labels
  const inputMatches = html.match(/<input[^>]*>/gi) || [];
  for (const input of inputMatches) {
    if (!input.includes('aria-label') && !input.includes('id=')) {
      issues.push({
        type: 'warning',
        category: 'accessibility',
        message: 'Form input may be missing a label',
        element: input.slice(0, 100),
        autoFixable: true,
        fix: 'Add aria-label or associate with a <label> element',
      });
    }
  }

  // Check for color contrast (basic check)
  const lowContrastPatterns = [
    /color:\s*#[a-fA-F0-9]{6}.*background.*#[a-fA-F0-9]{6}/gi,
  ];

  // Check for heading hierarchy
  const headings = html.match(/<h[1-6][^>]*>/gi) || [];
  let lastLevel = 0;
  for (const h of headings) {
    const level = parseInt(h[2]);
    if (level > lastLevel + 1 && lastLevel > 0) {
      issues.push({
        type: 'warning',
        category: 'accessibility',
        message: `Heading hierarchy skip from h${lastLevel} to h${level}`,
        element: h,
        autoFixable: true,
        fix: `Use h${lastLevel + 1} instead of h${level}`,
      });
    }
    lastLevel = level;
  }

  // Check for skip link
  if (!html.includes('skip') && !html.includes('#main') && !html.includes('#content')) {
    issues.push({
      type: 'info',
      category: 'accessibility',
      message: 'Consider adding a skip navigation link',
      autoFixable: true,
      fix: 'Add <a href="#main" class="skip-link">Skip to main content</a>',
    });
  }

  return issues;
}

// Performance checks
function checkPerformance(html: string, css?: string, js?: string): Issue[] {
  const issues: Issue[] = [];

  // Check for large inline styles
  const inlineStyles = html.match(/style="[^"]{200,}"/gi) || [];
  if (inlineStyles.length > 0) {
    issues.push({
      type: 'warning',
      category: 'performance',
      message: `${inlineStyles.length} elements with large inline styles`,
      autoFixable: true,
      fix: 'Move styles to CSS classes for better caching',
    });
  }

  // Check for unoptimized images
  const imgMatches = html.match(/<img[^>]*>/gi) || [];
  for (const img of imgMatches) {
    if (!img.includes('loading=')) {
      issues.push({
        type: 'info',
        category: 'performance',
        message: 'Image could benefit from lazy loading',
        element: img.slice(0, 100),
        autoFixable: true,
        fix: 'Add loading="lazy" to image',
      });
    }
    if (!img.includes('width=') || !img.includes('height=')) {
      issues.push({
        type: 'warning',
        category: 'performance',
        message: 'Image missing width/height (causes layout shift)',
        element: img.slice(0, 100),
        autoFixable: true,
        fix: 'Add explicit width and height to prevent CLS',
      });
    }
  }

  // Check CSS for expensive properties
  if (css) {
    if (css.includes('filter:') && css.includes('blur')) {
      issues.push({
        type: 'info',
        category: 'performance',
        message: 'Blur filters can impact performance on low-end devices',
        autoFixable: false,
      });
    }
    if ((css.match(/box-shadow/g) || []).length > 10) {
      issues.push({
        type: 'info',
        category: 'performance',
        message: 'Many box-shadows detected, consider consolidating',
        autoFixable: false,
      });
    }
  }

  // Check JS for potential issues
  if (js) {
    if (js.includes('document.write')) {
      issues.push({
        type: 'error',
        category: 'performance',
        message: 'document.write blocks page rendering',
        autoFixable: true,
        fix: 'Replace with DOM manipulation methods',
      });
    }
    if (!js.includes('defer') && !js.includes('async')) {
      issues.push({
        type: 'info',
        category: 'performance',
        message: 'Consider using async/defer for script loading',
        autoFixable: true,
      });
    }
  }

  return issues;
}

// SEO checks
function checkSEO(html: string): Issue[] {
  const issues: Issue[] = [];

  // Check for meta tags
  if (!html.includes('<title>')) {
    issues.push({
      type: 'error',
      category: 'seo',
      message: 'Missing page title',
      autoFixable: true,
      fix: 'Add <title>Page Title</title> in <head>',
    });
  }

  if (!html.includes('meta name="description"')) {
    issues.push({
      type: 'error',
      category: 'seo',
      message: 'Missing meta description',
      autoFixable: true,
      fix: 'Add <meta name="description" content="...">',
    });
  }

  if (!html.includes('og:')) {
    issues.push({
      type: 'warning',
      category: 'seo',
      message: 'Missing Open Graph tags',
      autoFixable: true,
      fix: 'Add og:title, og:description, og:image meta tags',
    });
  }

  // Check for semantic HTML
  const semanticTags = ['<header', '<main', '<footer', '<nav', '<article', '<section'];
  const missingTags = semanticTags.filter(tag => !html.includes(tag));
  if (missingTags.length > 3) {
    issues.push({
      type: 'info',
      category: 'seo',
      message: 'Consider using more semantic HTML elements',
      autoFixable: true,
      fix: `Add semantic tags: ${missingTags.join(', ')}`,
    });
  }

  // Check for h1
  if (!html.includes('<h1')) {
    issues.push({
      type: 'error',
      category: 'seo',
      message: 'Missing H1 heading',
      autoFixable: true,
      fix: 'Add exactly one H1 heading to the page',
    });
  }

  // Check for multiple h1s
  const h1Count = (html.match(/<h1/g) || []).length;
  if (h1Count > 1) {
    issues.push({
      type: 'warning',
      category: 'seo',
      message: `Multiple H1 headings (${h1Count}) - should have only one`,
      autoFixable: true,
      fix: 'Keep only the main H1, change others to H2',
    });
  }

  return issues;
}

// Mobile responsiveness checks
function checkMobile(html: string, css?: string): Issue[] {
  const issues: Issue[] = [];

  // Check viewport meta
  if (!html.includes('viewport')) {
    issues.push({
      type: 'error',
      category: 'mobile',
      message: 'Missing viewport meta tag',
      autoFixable: true,
      fix: 'Add <meta name="viewport" content="width=device-width, initial-scale=1">',
    });
  }

  // Check for responsive images
  const imgMatches = html.match(/<img[^>]*>/gi) || [];
  for (const img of imgMatches) {
    if (!img.includes('max-width') && !img.includes('w-full') && !img.includes('srcset')) {
      issues.push({
        type: 'info',
        category: 'mobile',
        message: 'Image may not be responsive',
        element: img.slice(0, 100),
        autoFixable: true,
        fix: 'Add max-width: 100% or use responsive classes',
      });
    }
  }

  // Check CSS for fixed widths
  if (css) {
    const fixedWidths = css.match(/width:\s*\d{4,}px/g) || [];
    if (fixedWidths.length > 0) {
      issues.push({
        type: 'warning',
        category: 'mobile',
        message: `${fixedWidths.length} elements with large fixed widths`,
        autoFixable: true,
        fix: 'Use max-width or percentage-based widths',
      });
    }
  }

  // Check for touch target sizes
  const smallButtons = html.match(/<button[^>]*class="[^"]*(?:p-1|py-1|px-1)[^"]*"/gi) || [];
  if (smallButtons.length > 0) {
    issues.push({
      type: 'warning',
      category: 'mobile',
      message: 'Some touch targets may be too small (44x44px minimum recommended)',
      autoFixable: true,
      fix: 'Increase padding on interactive elements',
    });
  }

  return issues;
}

// Best practices checks
function checkBestPractices(html: string, css?: string): Issue[] {
  const issues: Issue[] = [];

  // Check for inline event handlers
  if (/on\w+="/i.test(html)) {
    issues.push({
      type: 'warning',
      category: 'best_practice',
      message: 'Inline event handlers detected',
      autoFixable: true,
      fix: 'Use addEventListener or framework event binding',
    });
  }

  // Check for deprecated HTML
  const deprecatedTags = ['<center', '<font', '<marquee', '<blink'];
  for (const tag of deprecatedTags) {
    if (html.includes(tag)) {
      issues.push({
        type: 'error',
        category: 'best_practice',
        message: `Deprecated HTML element: ${tag.slice(1)}>`,
        autoFixable: true,
        fix: 'Use modern CSS for styling',
      });
    }
  }

  // Check for HTTP links
  if (html.includes('http://') && !html.includes('localhost')) {
    issues.push({
      type: 'warning',
      category: 'best_practice',
      message: 'Non-secure HTTP links detected',
      autoFixable: true,
      fix: 'Use HTTPS for all external resources',
    });
  }

  return issues;
}

// Calculate score from issues
function calculateScore(issues: Issue[], category: string): number {
  const categoryIssues = issues.filter(i => i.category === category);
  const errors = categoryIssues.filter(i => i.type === 'error').length;
  const warnings = categoryIssues.filter(i => i.type === 'warning').length;
  const infos = categoryIssues.filter(i => i.type === 'info').length;

  const score = Math.max(0, 100 - (errors * 15) - (warnings * 5) - (infos * 2));
  return Math.round(score);
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const supabaseUrl = Deno.env.get("SUPABASE_URL")!;
    const supabaseServiceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
    const supabase = createClient(supabaseUrl, supabaseServiceKey);

    const startTime = Date.now();
    const { projectId, html, css, js }: QualityCheckRequest = await req.json();

    // Run all checks
    const allIssues: Issue[] = [
      ...checkAccessibility(html),
      ...checkPerformance(html, css, js),
      ...checkSEO(html),
      ...checkMobile(html, css),
      ...checkBestPractices(html, css),
    ];

    // Calculate scores
    const accessibilityScore = calculateScore(allIssues, 'accessibility');
    const performanceScore = calculateScore(allIssues, 'performance');
    const seoScore = calculateScore(allIssues, 'seo');
    const mobileScore = calculateScore(allIssues, 'mobile');
    const bestPracticesScore = calculateScore(allIssues, 'best_practice');

    const overallScore = Math.round(
      (accessibilityScore + performanceScore + seoScore + mobileScore + bestPracticesScore) / 5
    );

    const errors = allIssues.filter(i => i.type === 'error');
    const warnings = allIssues.filter(i => i.type === 'warning');
    const suggestions = allIssues.filter(i => i.type === 'info');
    const autoFixableCount = allIssues.filter(i => i.autoFixable).length;

    const checkDuration = Date.now() - startTime;

    // Store results
    await supabase
      .from('grok_quality_checks')
      .insert({
        project_id: projectId,
        overall_score: overallScore,
        accessibility_score: accessibilityScore,
        performance_score: performanceScore,
        mobile_score: mobileScore,
        best_practices_score: bestPracticesScore,
        seo_score: seoScore,
        issues: errors,
        warnings: warnings,
        suggestions: suggestions,
        auto_fixable_count: autoFixableCount,
        check_duration_ms: checkDuration,
      });

    return new Response(
      JSON.stringify({
        overallScore,
        scores: {
          accessibility: accessibilityScore,
          performance: performanceScore,
          seo: seoScore,
          mobile: mobileScore,
          bestPractices: bestPracticesScore,
        },
        issues: errors,
        warnings,
        suggestions,
        autoFixableCount,
        totalIssues: allIssues.length,
        checkDurationMs: checkDuration,
      }),
      { headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );

  } catch (error) {
    console.error('Error in grok-quality-check:', error);
    return new Response(
      JSON.stringify({ error: error instanceof Error ? error.message : 'Unknown error' }),
      { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  }
});
