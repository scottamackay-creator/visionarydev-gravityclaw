/**
 * JavaScript Sanitizer Utility
 * Detects and removes dangerous patterns from user-provided JavaScript
 * to prevent XSS attacks and malicious code execution
 */

// Dangerous patterns that should be blocked or flagged
const DANGEROUS_PATTERNS = [
  // Cookie/storage theft
  { pattern: /document\.cookie/gi, name: 'document.cookie access', severity: 'high' },
  { pattern: /localStorage\s*\.\s*(getItem|setItem|removeItem|clear)/gi, name: 'localStorage access', severity: 'medium' },
  { pattern: /sessionStorage\s*\.\s*(getItem|setItem|removeItem|clear)/gi, name: 'sessionStorage access', severity: 'medium' },
  
  // Dynamic code execution
  { pattern: /\beval\s*\(/gi, name: 'eval()', severity: 'critical' },
  { pattern: /new\s+Function\s*\(/gi, name: 'new Function()', severity: 'critical' },
  { pattern: /setTimeout\s*\(\s*["'`]/gi, name: 'setTimeout with string', severity: 'high' },
  { pattern: /setInterval\s*\(\s*["'`]/gi, name: 'setInterval with string', severity: 'high' },
  
  // Parent/opener access (iframe breakout attempts)
  { pattern: /\bparent\s*\./gi, name: 'parent frame access', severity: 'high' },
  { pattern: /\btop\s*\./gi, name: 'top frame access', severity: 'high' },
  { pattern: /\bopener\s*\./gi, name: 'opener access', severity: 'high' },
  { pattern: /window\s*\.\s*parent/gi, name: 'window.parent access', severity: 'high' },
  { pattern: /window\s*\.\s*top/gi, name: 'window.top access', severity: 'high' },
  { pattern: /window\s*\.\s*opener/gi, name: 'window.opener access', severity: 'high' },
  
  // Dangerous DOM manipulation
  { pattern: /document\s*\.\s*write\s*\(/gi, name: 'document.write()', severity: 'medium' },
  { pattern: /\.innerHTML\s*=/gi, name: 'innerHTML assignment', severity: 'low' },
  { pattern: /\.outerHTML\s*=/gi, name: 'outerHTML assignment', severity: 'low' },
  
  // External resource loading
  { pattern: /\bimportScripts\s*\(/gi, name: 'importScripts()', severity: 'high' },
  
  // Prototype pollution
  { pattern: /__proto__/gi, name: '__proto__ access', severity: 'high' },
  { pattern: /Object\s*\.\s*prototype/gi, name: 'Object.prototype modification', severity: 'high' },
  
  // WebSocket to external domains (potential data exfiltration)
  { pattern: /new\s+WebSocket\s*\(\s*["'`]wss?:\/\/(?!localhost)/gi, name: 'external WebSocket', severity: 'medium' },
];

// Patterns for external fetch/XHR that might exfiltrate data
const EXTERNAL_REQUEST_PATTERNS = [
  { pattern: /fetch\s*\(\s*["'`]https?:\/\/(?!localhost)/gi, name: 'external fetch', severity: 'medium' },
  { pattern: /XMLHttpRequest/gi, name: 'XMLHttpRequest', severity: 'low' },
];

export interface SecurityFinding {
  pattern: string;
  name: string;
  severity: 'low' | 'medium' | 'high' | 'critical';
  position?: number;
}

export interface SanitizeResult {
  sanitized: string;
  findings: SecurityFinding[];
  blocked: boolean;
  message?: string;
}

/**
 * Analyze JavaScript code for dangerous patterns
 * Returns findings without modifying the code
 */
export function analyzeJavaScript(js: string): SecurityFinding[] {
  const findings: SecurityFinding[] = [];
  
  for (const { pattern, name, severity } of DANGEROUS_PATTERNS) {
    const matches = js.matchAll(pattern);
    for (const match of matches) {
      findings.push({
        pattern: match[0],
        name,
        severity: severity as SecurityFinding['severity'],
        position: match.index,
      });
    }
  }
  
  for (const { pattern, name, severity } of EXTERNAL_REQUEST_PATTERNS) {
    const matches = js.matchAll(pattern);
    for (const match of matches) {
      findings.push({
        pattern: match[0],
        name,
        severity: severity as SecurityFinding['severity'],
        position: match.index,
      });
    }
  }
  
  return findings;
}

/**
 * Sanitize JavaScript by removing or neutralizing dangerous patterns
 * Returns sanitized code and findings
 */
export function sanitizeJavaScript(js: string): SanitizeResult {
  if (!js || js.trim() === '') {
    return { sanitized: '', findings: [], blocked: false };
  }
  
  const findings = analyzeJavaScript(js);
  
  // Check for critical issues that should block execution entirely
  const criticalFindings = findings.filter(f => f.severity === 'critical');
  if (criticalFindings.length > 0) {
    return {
      sanitized: `// Code blocked due to security violations: ${criticalFindings.map(f => f.name).join(', ')}\nconsole.warn("This code was blocked for security reasons.");`,
      findings,
      blocked: true,
      message: `Blocked due to: ${criticalFindings.map(f => f.name).join(', ')}`,
    };
  }
  
  let sanitized = js;
  
  // Remove high-severity patterns
  const highSeverityPatterns = DANGEROUS_PATTERNS.filter(p => p.severity === 'high' || p.severity === 'critical');
  for (const { pattern, name } of highSeverityPatterns) {
    sanitized = sanitized.replace(pattern, `/* [BLOCKED: ${name}] */`);
  }
  
  // Wrap remaining code in a try-catch for safety
  const hasHighFindings = findings.some(f => f.severity === 'high');
  if (hasHighFindings) {
    sanitized = `// Some patterns were sanitized for security\ntry {\n${sanitized}\n} catch(e) { console.error("Script error:", e); }`;
  }
  
  return {
    sanitized,
    findings,
    blocked: false,
  };
}

/**
 * Generate a Content Security Policy header value for published projects
 */
export function generateCSP(options?: { allowExternalImages?: boolean }): string {
  const directives = [
    "default-src 'self'",
    "script-src 'self' 'unsafe-inline'", // Allow inline scripts (user code) but no external
    "style-src 'self' 'unsafe-inline' https://fonts.googleapis.com",
    "font-src 'self' https://fonts.gstatic.com",
    options?.allowExternalImages 
      ? "img-src 'self' data: blob: https:" 
      : "img-src 'self' data: blob: https://images.unsplash.com https://source.unsplash.com",
    "connect-src 'self'", // Block external fetch/XHR by default
    "frame-ancestors 'self'", // Prevent embedding in external sites
    "base-uri 'self'",
    "form-action 'self'",
  ];
  
  return directives.join('; ');
}

/**
 * Build safe HTML with CSP meta tag and sanitized JavaScript
 */
export function buildSafeHtml(
  html: string,
  css: string,
  js: string,
  title: string,
  options?: { allowExternalImages?: boolean }
): { html: string; sanitizeResult: SanitizeResult } {
  const sanitizeResult = sanitizeJavaScript(js);
  const csp = generateCSP(options);
  
  // Escape title to prevent injection
  const safeTitle = escapeHtml(title || 'Published Project');
  
  // Check if HTML is already a complete document
  const isComplete = html.toLowerCase().includes('<!doctype') || html.toLowerCase().includes('<html');
  
  if (isComplete) {
    let enhanced = html;
    
    // Inject CSP meta tag after <head>
    if (enhanced.includes('<head>')) {
      enhanced = enhanced.replace('<head>', `<head>\n  <meta http-equiv="Content-Security-Policy" content="${csp}">`);
    } else if (enhanced.includes('<head ')) {
      enhanced = enhanced.replace(/<head[^>]*>/, (match) => `${match}\n  <meta http-equiv="Content-Security-Policy" content="${csp}">`);
    }
    
    // Inject CSS if not already present
    if (css && !enhanced.includes(css)) {
      if (enhanced.includes('</head>')) {
        enhanced = enhanced.replace('</head>', `<style>${css}</style>\n</head>`);
      }
    }
    
    // Inject sanitized JS
    if (sanitizeResult.sanitized) {
      if (enhanced.includes('</body>')) {
        enhanced = enhanced.replace('</body>', `<script>${sanitizeResult.sanitized}</script>\n</body>`);
      } else {
        enhanced += `\n<script>${sanitizeResult.sanitized}</script>`;
      }
    }
    
    return { html: enhanced, sanitizeResult };
  }
  
  // Build complete HTML document with CSP
  const fullHtml = `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <meta http-equiv="Content-Security-Policy" content="${csp}">
  <title>${safeTitle}</title>
  <style>
    * { margin: 0; padding: 0; box-sizing: border-box; }
    body { 
      font-family: system-ui, -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Oxygen, Ubuntu, sans-serif;
      line-height: 1.6;
      -webkit-font-smoothing: antialiased;
    }
    ${css}
  </style>
</head>
<body>
  ${html}
  ${sanitizeResult.sanitized ? `<script>${sanitizeResult.sanitized}</script>` : ''}
</body>
</html>`;
  
  return { html: fullHtml, sanitizeResult };
}

/**
 * Escape HTML special characters
 */
function escapeHtml(text: string): string {
  return text
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#039;');
}
