/**
 * JavaScript Sanitizer for Edge Functions
 * Server-side validation and sanitization of user JavaScript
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
  
  // External resource loading
  { pattern: /\bimportScripts\s*\(/gi, name: 'importScripts()', severity: 'high' },
  
  // Prototype pollution
  { pattern: /__proto__/gi, name: '__proto__ access', severity: 'high' },
  { pattern: /Object\s*\.\s*prototype/gi, name: 'Object.prototype modification', severity: 'high' },
];

interface SecurityFinding {
  pattern: string;
  name: string;
  severity: 'low' | 'medium' | 'high' | 'critical';
}

interface SanitizeResult {
  sanitized: string;
  findings: SecurityFinding[];
  blocked: boolean;
  message?: string;
}

/**
 * Analyze and sanitize JavaScript code
 */
export function sanitizeJavaScript(js: string): SanitizeResult {
  if (!js || js.trim() === '') {
    return { sanitized: '', findings: [], blocked: false };
  }
  
  const findings: SecurityFinding[] = [];
  
  // Detect dangerous patterns
  for (const { pattern, name, severity } of DANGEROUS_PATTERNS) {
    const regex = new RegExp(pattern.source, pattern.flags);
    const matches = js.matchAll(regex);
    for (const match of matches) {
      findings.push({
        pattern: match[0],
        name,
        severity: severity as SecurityFinding['severity'],
      });
    }
  }
  
  // Check for critical issues that should block execution entirely
  const criticalFindings = findings.filter(f => f.severity === 'critical');
  if (criticalFindings.length > 0) {
    return {
      sanitized: `// Code blocked due to security violations\nconsole.warn("This code was blocked for security reasons: ${criticalFindings.map(f => f.name).join(', ')}");`,
      findings,
      blocked: true,
      message: `Blocked due to: ${criticalFindings.map(f => f.name).join(', ')}`,
    };
  }
  
  let sanitized = js;
  
  // Remove high-severity patterns
  for (const { pattern, name, severity } of DANGEROUS_PATTERNS) {
    if (severity === 'high' || severity === 'critical') {
      const regex = new RegExp(pattern.source, pattern.flags);
      sanitized = sanitized.replace(regex, `/* [BLOCKED: ${name}] */`);
    }
  }
  
  return {
    sanitized,
    findings,
    blocked: false,
  };
}

/**
 * Generate Content Security Policy for published HTML
 */
export function generateCSP(): string {
  const directives = [
    "default-src 'self'",
    "script-src 'self' 'unsafe-inline'",
    "style-src 'self' 'unsafe-inline' https://fonts.googleapis.com",
    "font-src 'self' https://fonts.gstatic.com",
    "img-src 'self' data: blob: https://images.unsplash.com https://source.unsplash.com https:",
    "connect-src 'self'",
    "frame-ancestors 'self'",
    "base-uri 'self'",
    "form-action 'self'",
  ];
  
  return directives.join('; ');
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
