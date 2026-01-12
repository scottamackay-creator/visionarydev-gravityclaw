/**
 * Code Builder Utility
 * Combines HTML, CSS, and JS blocks into a complete, renderable HTML document
 */

export interface CodeBlocks {
  html?: string;
  css?: string;
  js?: string;
}

export interface ExtractedCode {
  blocks: CodeBlocks;
  hasValidPreview: boolean;
  combinedHtml: string;
}

/**
 * Extract code blocks from a message content
 * Searches for ```html```, ```css```, ```js```/```javascript``` blocks
 * Improved regex patterns to handle various code block formats
 */
export function extractCodeBlocks(content: string): CodeBlocks {
  const blocks: CodeBlocks = {};
  
  // More robust patterns for code blocks
  // Handle: ```html, ```HTML, ``` html, ```html\n, etc.
  const htmlPatterns = [
    /```\s*(?:html?|htm)\s*\n?([\s\S]*?)```/i,
    /```\s*(?:html?|htm)\s*\r?\n([\s\S]*?)```/i,
  ];
  
  for (const pattern of htmlPatterns) {
    const match = content.match(pattern);
    if (match && match[1]?.trim()) {
      blocks.html = match[1].trim();
      break;
    }
  }
  
  // Extract CSS block
  const cssPatterns = [
    /```\s*css\s*\n?([\s\S]*?)```/i,
    /```\s*css\s*\r?\n([\s\S]*?)```/i,
  ];
  
  for (const pattern of cssPatterns) {
    const match = content.match(pattern);
    if (match && match[1]?.trim()) {
      blocks.css = match[1].trim();
      break;
    }
  }
  
  // Extract JS block
  const jsPatterns = [
    /```\s*(?:js|javascript|typescript)\s*\n?([\s\S]*?)```/i,
    /```\s*(?:js|javascript|typescript)\s*\r?\n([\s\S]*?)```/i,
  ];
  
  for (const pattern of jsPatterns) {
    const match = content.match(pattern);
    if (match && match[1]?.trim()) {
      blocks.js = match[1].trim();
      break;
    }
  }
  
  // If no explicit HTML block, try to find inline HTML document
  if (!blocks.html) {
    // Match complete HTML documents
    const docTypeMatch = content.match(/<!DOCTYPE\s+html[^>]*>[\s\S]*?<\/html>/i);
    if (docTypeMatch) {
      blocks.html = docTypeMatch[0];
    }
  }
  
  // Try matching <html>...</html> without DOCTYPE
  if (!blocks.html) {
    const htmlTagMatch = content.match(/<html[^>]*>[\s\S]*?<\/html>/i);
    if (htmlTagMatch) {
      blocks.html = htmlTagMatch[0];
    }
  }
  
  // Try generic code blocks that contain HTML-like content
  if (!blocks.html) {
    const genericMatch = content.match(/```\s*\n?([\s\S]*?)```/);
    if (genericMatch) {
      const code = genericMatch[1].trim();
      // Check for HTML indicators
      if (code.includes('<!DOCTYPE') || 
          code.includes('<html') || 
          code.includes('<body') ||
          code.includes('<head') ||
          (code.startsWith('<') && code.includes('</'))) {
        blocks.html = code;
      }
    }
  }
  
  // Last resort: look for substantial HTML content outside code blocks
  if (!blocks.html) {
    // Look for body content with multiple tags
    const bodyMatch = content.match(/<body[^>]*>([\s\S]*?)<\/body>/i);
    if (bodyMatch && bodyMatch[0].length > 100) {
      blocks.html = bodyMatch[0];
    }
  }
  
  return blocks;
}

/**
 * Check if HTML is a complete document or a fragment
 */
function isCompleteHtmlDocument(html: string): boolean {
  const lowerHtml = html.toLowerCase();
  return lowerHtml.includes('<!doctype') || lowerHtml.includes('<html');
}

/**
 * Combine separate HTML, CSS, and JS blocks into a single complete HTML document
 */
export function combineCodeBlocks(blocks: CodeBlocks): string {
  const { html, css, js } = blocks;
  
  if (!html) {
    return '';
  }
  
  // If HTML is already complete and no separate CSS/JS, return as-is
  if (isCompleteHtmlDocument(html) && !css && !js) {
    return html;
  }
  
  // If HTML is complete, inject CSS and JS into it
  if (isCompleteHtmlDocument(html)) {
    let result = html;
    
    // Inject CSS before </head> or at the start of <body>
    if (css) {
      const styleTag = `<style>\n${css}\n</style>`;
      if (result.includes('</head>')) {
        result = result.replace('</head>', `${styleTag}\n</head>`);
      } else if (result.includes('<body')) {
        result = result.replace(/<body[^>]*>/, (match) => `${match}\n${styleTag}`);
      }
    }
    
    // Inject JS before </body>
    if (js) {
      const scriptTag = `<script>\n${js}\n</script>`;
      if (result.includes('</body>')) {
        result = result.replace('</body>', `${scriptTag}\n</body>`);
      } else {
        result += `\n${scriptTag}`;
      }
    }
    
    return result;
  }
  
  // HTML is a fragment - build complete document
  return buildFullHtml(html, css || '', js || '');
}

/**
 * Build a complete HTML document from fragments
 */
export function buildFullHtml(
  html: string,
  css: string = '',
  js: string = '',
  title: string = 'Preview'
): string {
  // Check if html already contains complete structure
  if (isCompleteHtmlDocument(html)) {
    // If it's complete, just inject any additional CSS/JS
    let result = html;
    
    if (css && !result.includes(css)) {
      const styleTag = `<style>\n${css}\n</style>`;
      if (result.includes('</head>')) {
        result = result.replace('</head>', `${styleTag}\n</head>`);
      }
    }
    
    if (js && !result.includes(js)) {
      const scriptTag = `<script>\n${js}\n</script>`;
      if (result.includes('</body>')) {
        result = result.replace('</body>', `${scriptTag}\n</body>`);
      }
    }
    
    return result;
  }
  
  // Build from scratch
  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>${escapeHtml(title)}</title>
  <link href="https://fonts.googleapis.com/css2?family=Inter:wght@300;400;500;600;700;800;900&display=swap" rel="stylesheet">
  <style>
    * { margin: 0; padding: 0; box-sizing: border-box; }
    html { scroll-behavior: smooth; }
    body { 
      font-family: 'Inter', system-ui, -apple-system, sans-serif;
      background: #0a0a0a;
      color: #fafafa;
      line-height: 1.6;
      overflow-x: hidden;
      min-height: 100vh;
    }
    ${css}
  </style>
</head>
<body>
  ${html}
  ${js ? `<script>\n${js}\n</script>` : ''}
</body>
</html>`;
}

/**
 * Escape HTML special characters
 */
export function escapeHtml(text: string): string {
  return text
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#039;');
}

/**
 * Extract preview content from an AI message
 * Returns the combined HTML ready for iframe display
 */
export function extractPreviewContent(content: string): ExtractedCode {
  const blocks = extractCodeBlocks(content);
  const combinedHtml = combineCodeBlocks(blocks);
  
  // Determine if we have a valid preview
  const hasValidPreview = Boolean(
    combinedHtml && 
    (combinedHtml.includes('<!DOCTYPE') || 
     combinedHtml.includes('<html') ||
     combinedHtml.includes('<body') ||
     combinedHtml.length > 100)
  );
  
  return {
    blocks,
    hasValidPreview,
    combinedHtml,
  };
}

/**
 * Detect if an AI response needs a reprompt for preview
 * Returns true if the message seems like it should have code but doesn't
 */
export function needsPreviewReprompt(content: string, hasValidPreview: boolean): boolean {
  if (hasValidPreview) return false;
  
  // Keywords that suggest code was expected
  const codeExpectedPatterns = [
    /here'?s?\s+(the\s+)?(code|html|website|page|site)/i,
    /i'?ve?\s+(created|built|made|generated)/i,
    /check\s+(out|it)/i,
    /copy\s+(the\s+)?code/i,
    /save\s+(as|it)/i,
    /open\s+in\s+browser/i,
    /double[- ]click/i,
    /text\s*editor/i,
    /notepad/i,
    /index\.html/i,
  ];
  
  return codeExpectedPatterns.some(pattern => pattern.test(content));
}

/**
 * Detect if the AI is asking for an API key
 */
export function detectApiKeyRequest(content: string): { needed: boolean; service?: string } {
  const patterns = [
    /you'?ll?\s+need\s+(to\s+)?(add|provide|get|set\s*up)\s+(your\s+)?(\w+)\s+(api\s*)?key/i,
    /requires?\s+a[n]?\s+(\w+)\s+api\s*key/i,
    /add\s+your\s+(\w+)\s+api\s*key/i,
    /set\s+up\s+(the\s+)?(\w+)\s+api/i,
    /(\w+)\s+api\s*key\s+is\s+(required|needed)/i,
  ];
  
  for (const pattern of patterns) {
    const match = content.match(pattern);
    if (match) {
      // Extract the service name from the match
      const service = match[4] || match[1] || match[2];
      if (service && service.toLowerCase() !== 'an' && service.toLowerCase() !== 'the') {
        return { needed: true, service: service.toUpperCase() };
      }
      return { needed: true };
    }
  }
  
  return { needed: false };
}

/**
 * Compliance validation result
 */
export interface ComplianceResult {
  passed: boolean;
  missing: string[];
  score: number;
}

export interface FullComplianceReport {
  seo: ComplianceResult;
  security: ComplianceResult;
  mobile: ComplianceResult;
  performance: ComplianceResult;
  overallScore: number;
  isCompliant: boolean;
}

/**
 * Validate HTML content against VisionaryDev compliance requirements
 * Used to verify vitals badges are accurate
 */
export function validateCompliance(html: string): FullComplianceReport {
  const lowerHtml = html.toLowerCase();
  
  // SEO Compliance
  const seoMissing: string[] = [];
  if (!lowerHtml.includes('<!doctype html>')) seoMissing.push('DOCTYPE declaration');
  if (!/<html[^>]*lang=/i.test(html)) seoMissing.push('html lang attribute');
  if (!lowerHtml.includes('<meta charset')) seoMissing.push('charset meta tag');
  if (!/<title>[^<]+<\/title>/i.test(html)) seoMissing.push('title tag');
  if (!/<meta[^>]*name=["']description["'][^>]*>/i.test(html)) seoMissing.push('meta description');
  if (!/<meta[^>]*property=["']og:title["'][^>]*>/i.test(html)) seoMissing.push('Open Graph tags');
  if (!/<header|<main|<section|<article/i.test(html)) seoMissing.push('semantic HTML');
  
  const seoScore = Math.max(0, 100 - (seoMissing.length * 15));
  
  // Security Compliance
  const securityIssues: string[] = [];
  if (/\s+on\w+\s*=/i.test(html)) securityIssues.push('inline event handlers detected');
  if (/eval\s*\(/i.test(html)) securityIssues.push('eval() usage detected');
  if (/document\.write\s*\(/i.test(html)) securityIssues.push('document.write() usage');
  if (/javascript:/i.test(html)) securityIssues.push('javascript: URLs detected');
  if (/<a[^>]*target=["']_blank["'][^>]*(?!rel=["'][^"']*noopener)/i.test(html)) {
    securityIssues.push('external links missing noopener');
  }
  
  const securityScore = Math.max(0, 100 - (securityIssues.length * 20));
  
  // Mobile Compliance
  const mobileMissing: string[] = [];
  if (!/<meta[^>]*name=["']viewport["'][^>]*>/i.test(html)) mobileMissing.push('viewport meta tag');
  if (!/@media/i.test(html)) mobileMissing.push('responsive breakpoints');
  if (!/display\s*:\s*(?:flex|grid)/i.test(html)) mobileMissing.push('flexible layouts');
  
  const mobileScore = Math.max(0, 100 - (mobileMissing.length * 25));
  
  // Performance Compliance
  const perfIssues: string[] = [];
  if (/<script[^>]*>[\s\S]*<\/script>[\s\S]*<\/head>/i.test(html)) {
    perfIssues.push('scripts in head without defer');
  }
  if (/animation[^}]*(?:top|left|right|bottom|width|height)\s*:/i.test(html)) {
    perfIssues.push('non-GPU animations');
  }
  
  const perfScore = Math.max(0, 100 - (perfIssues.length * 15));
  
  const overallScore = Math.round((seoScore + securityScore + mobileScore + perfScore) / 4);
  
  return {
    seo: { passed: seoMissing.length === 0, missing: seoMissing, score: seoScore },
    security: { passed: securityIssues.length === 0, missing: securityIssues, score: securityScore },
    mobile: { passed: mobileMissing.length === 0, missing: mobileMissing, score: mobileScore },
    performance: { passed: perfIssues.length === 0, missing: perfIssues, score: perfScore },
    overallScore,
    isCompliant: overallScore >= 80,
  };
}

/**
 * Check if vitals footer is present in HTML
 */
export function hasVitalsFooter(html: string): boolean {
  return /class=["']vitals-bar["']/i.test(html) || /Built with VisionaryDev/i.test(html);
}

/**
 * Inject vitals footer into HTML if missing
 */
export function injectVitalsFooter(html: string): string {
  if (hasVitalsFooter(html)) {
    return html;
  }
  
  const vitalsFooterHtml = `
<!-- VisionaryDev Vitals Bar -->
<footer class="vitals-bar">
  <div class="vitals-container">
    <div class="vitals-left">
      <span class="vitals-logo">⚡</span>
      <span class="copyright">© ${new Date().getFullYear()} Built with VisionaryDev</span>
    </div>
    <div class="vitals-center">
      <span class="vital-badge seo"><span class="vital-icon">🔍</span> SEO Ready</span>
      <span class="vital-badge security"><span class="vital-icon">🛡️</span> Secured by Neo</span>
      <span class="vital-badge mobile"><span class="vital-icon">📱</span> Mobile Ready</span>
      <span class="vital-badge perf"><span class="vital-icon">⚡</span> Optimized</span>
    </div>
  </div>
</footer>`;

  const vitalsFooterCss = `
/* VisionaryDev Vitals Bar */
.vitals-bar {
  position: fixed;
  bottom: 0;
  left: 0;
  right: 0;
  background: linear-gradient(180deg, transparent 0%, rgba(10,10,10,0.98) 30%);
  backdrop-filter: blur(12px);
  -webkit-backdrop-filter: blur(12px);
  padding: 16px 24px;
  border-top: 1px solid rgba(255,255,255,0.08);
  z-index: 9999;
  font-family: 'Inter', system-ui, sans-serif;
}
.vitals-container {
  max-width: 1280px;
  margin: 0 auto;
  display: flex;
  align-items: center;
  justify-content: space-between;
  flex-wrap: wrap;
  gap: 12px;
}
.vitals-left { display: flex; align-items: center; gap: 8px; }
.vitals-logo { font-size: 1.2rem; }
.copyright { color: rgba(255,255,255,0.6); font-size: 0.85rem; }
.vitals-center { display: flex; align-items: center; gap: 12px; flex-wrap: wrap; }
.vital-badge {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  padding: 6px 14px;
  background: rgba(255,255,255,0.06);
  border: 1px solid rgba(255,255,255,0.1);
  border-radius: 20px;
  font-size: 0.75rem;
  font-weight: 500;
  color: rgba(255,255,255,0.85);
  transition: all 0.3s ease;
}
.vital-badge:hover { background: rgba(255,255,255,0.1); transform: translateY(-2px); }
.vital-badge.seo { border-color: rgba(59,130,246,0.4); box-shadow: 0 0 12px rgba(59,130,246,0.15); }
.vital-badge.security { border-color: rgba(34,197,94,0.4); box-shadow: 0 0 12px rgba(34,197,94,0.15); }
.vital-badge.mobile { border-color: rgba(168,85,247,0.4); box-shadow: 0 0 12px rgba(168,85,247,0.15); }
.vital-badge.perf { border-color: rgba(251,191,36,0.4); box-shadow: 0 0 12px rgba(251,191,36,0.15); }
.vital-icon { font-size: 0.9rem; }
@media (max-width: 768px) {
  .vitals-container { justify-content: center; text-align: center; }
  .vitals-left { width: 100%; justify-content: center; margin-bottom: 8px; }
  .vitals-center { justify-content: center; gap: 8px; }
  .vital-badge { font-size: 0.7rem; padding: 5px 10px; }
}`;

  // Inject CSS into head
  let result = html;
  if (result.includes('</style>')) {
    result = result.replace('</style>', `${vitalsFooterCss}\n</style>`);
  } else if (result.includes('</head>')) {
    result = result.replace('</head>', `<style>${vitalsFooterCss}</style>\n</head>`);
  }
  
  // Inject footer before </body>
  if (result.includes('</body>')) {
    result = result.replace('</body>', `${vitalsFooterHtml}\n</body>`);
  } else {
    result += vitalsFooterHtml;
  }
  
  return result;
}
