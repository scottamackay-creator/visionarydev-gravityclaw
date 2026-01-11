/**
 * Vitals Footer Template
 * Professional compliance footer that gets injected into Grok's first-generation output
 * Every badge represents REAL, VERIFIABLE features implemented in the generated code
 */

export const VITALS_REQUIREMENTS = {
  seo: {
    badge: "🔍 SEO Ready",
    requirements: [
      '<!DOCTYPE html> declaration',
      '<html lang="en"> attribute',
      '<meta charset="UTF-8">',
      '<meta name="viewport">',
      '<title> tag with descriptive content',
      '<meta name="description"> with 150-160 chars',
      'Open Graph tags (og:title, og:description, og:image)',
      'Semantic HTML (header, main, section, footer)',
      'Heading hierarchy (h1 → h2 → h3)',
      'Alt text on all images',
    ]
  },
  security: {
    badge: "🛡️ Secured by Neo",
    requirements: [
      'No inline event handlers (onclick, onload) - use addEventListener',
      'No eval() or Function() constructors',
      'No document.write()',
      'No innerHTML with user input (use textContent)',
      'CSP-friendly patterns',
      'No hardcoded credentials or API keys',
      'Secure external links (rel="noopener noreferrer")',
      'No javascript: URLs',
    ]
  },
  mobile: {
    badge: "📱 Mobile Ready",
    requirements: [
      '<meta name="viewport" content="width=device-width, initial-scale=1.0">',
      'Responsive CSS with @media queries',
      'Mobile breakpoints (max-width: 768px, 640px)',
      'Touch-friendly tap targets (min 44x44px)',
      'No horizontal overflow',
      'Flexible layouts (flexbox, grid)',
      'Responsive typography (clamp(), rem units)',
    ]
  },
  performance: {
    badge: "⚡ Optimized",
    requirements: [
      'CSS in <head>, JS before </body>',
      'CSS animations use transform/opacity (GPU accelerated)',
      'Minimal DOM depth',
      'Intersection Observer for lazy effects',
      'Efficient selectors (no deep nesting)',
      'font-display: swap for web fonts',
    ]
  },
  copyright: {
    badge: `© ${new Date().getFullYear()} Built with VisionaryDev`,
    requirements: [
      'Dynamic year in copyright',
      'VisionaryDev attribution',
    ]
  }
};

export const VITALS_FOOTER_HTML = `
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
</footer>
`;

export const VITALS_FOOTER_CSS = `
/* VisionaryDev Vitals Bar - Professional Compliance Footer */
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
  font-family: 'Inter', system-ui, -apple-system, sans-serif;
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
.vitals-left {
  display: flex;
  align-items: center;
  gap: 8px;
}
.vitals-logo {
  font-size: 1.2rem;
  animation: pulse 2s ease-in-out infinite;
}
@keyframes pulse {
  0%, 100% { opacity: 1; transform: scale(1); }
  50% { opacity: 0.8; transform: scale(1.1); }
}
.copyright {
  color: rgba(255,255,255,0.6);
  font-size: 0.85rem;
  letter-spacing: -0.01em;
}
.vitals-center {
  display: flex;
  align-items: center;
  gap: 12px;
  flex-wrap: wrap;
}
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
  transition: all 0.3s cubic-bezier(0.4, 0, 0.2, 1);
  cursor: default;
}
.vital-badge:hover {
  background: rgba(255,255,255,0.1);
  transform: translateY(-2px);
  box-shadow: 0 4px 12px rgba(0,0,0,0.3);
}
.vital-badge.seo {
  border-color: rgba(59,130,246,0.4);
  box-shadow: 0 0 12px rgba(59,130,246,0.15);
}
.vital-badge.seo:hover {
  border-color: rgba(59,130,246,0.6);
  box-shadow: 0 0 20px rgba(59,130,246,0.25);
}
.vital-badge.security {
  border-color: rgba(34,197,94,0.4);
  box-shadow: 0 0 12px rgba(34,197,94,0.15);
}
.vital-badge.security:hover {
  border-color: rgba(34,197,94,0.6);
  box-shadow: 0 0 20px rgba(34,197,94,0.25);
}
.vital-badge.mobile {
  border-color: rgba(168,85,247,0.4);
  box-shadow: 0 0 12px rgba(168,85,247,0.15);
}
.vital-badge.mobile:hover {
  border-color: rgba(168,85,247,0.6);
  box-shadow: 0 0 20px rgba(168,85,247,0.25);
}
.vital-badge.perf {
  border-color: rgba(251,191,36,0.4);
  box-shadow: 0 0 12px rgba(251,191,36,0.15);
}
.vital-badge.perf:hover {
  border-color: rgba(251,191,36,0.6);
  box-shadow: 0 0 20px rgba(251,191,36,0.25);
}
.vital-icon {
  font-size: 0.9rem;
}

/* Responsive Design */
@media (max-width: 768px) {
  .vitals-bar {
    padding: 12px 16px;
  }
  .vitals-container {
    justify-content: center;
    text-align: center;
  }
  .vitals-left {
    width: 100%;
    justify-content: center;
    margin-bottom: 8px;
  }
  .vitals-center {
    justify-content: center;
    gap: 8px;
  }
  .vital-badge {
    font-size: 0.7rem;
    padding: 5px 10px;
  }
}
@media (max-width: 480px) {
  .vital-badge {
    font-size: 0.65rem;
    padding: 4px 8px;
  }
  .vital-icon {
    font-size: 0.8rem;
  }
  .copyright {
    font-size: 0.75rem;
  }
}
`;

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
 * Validate HTML content against compliance requirements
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
  if (!/(display\s*:\s*swap|&display=swap)/i.test(html)) {
    // Only flag if using Google Fonts
    if (/fonts\.googleapis\.com/i.test(html)) {
      perfIssues.push('fonts without display swap');
    }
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
 * Get the compliance instruction for Grok's system prompt
 */
export const COMPLIANCE_INSTRUCTION = `
═══════════════════════════════════════════════════════════════════════════════
MANDATORY COMPLIANCE - EVERY OUTPUT MUST INCLUDE (NON-NEGOTIABLE)
═══════════════════════════════════════════════════════════════════════════════

Every website you generate MUST pass all compliance checks. These are not optional.
The vitals bar at the bottom displays badges that MUST BE TRUE.

🔍 SEO READY - MANDATORY REQUIREMENTS:
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
1. <html lang="en"> - Language attribute REQUIRED
2. <title>Descriptive Title - Site Name</title> - Unique, descriptive title
3. <meta name="description" content="150-160 character description of the page">
4. <meta name="keywords" content="relevant, comma, separated, keywords">
5. Open Graph tags for social sharing:
   <meta property="og:title" content="...">
   <meta property="og:description" content="...">
   <meta property="og:image" content="https://placehold.co/1200x630/1a1a1a/fafafa?text=Preview">
   <meta property="og:type" content="website">
6. Semantic HTML structure:
   - <header> for navigation/branding
   - <main> for primary content
   - <section> for content blocks
   - <article> for standalone content
   - <footer> for footer
7. Proper heading hierarchy: Only ONE <h1>, then <h2>, <h3> etc.
8. Alt text on ALL images: <img alt="Descriptive text">

🛡️ SECURED BY NEO - MANDATORY SECURITY PRACTICES:
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
1. NO inline event handlers:
   ❌ <button onclick="doSomething()">
   ✅ element.addEventListener('click', handler)
   
2. NO eval() or Function() constructors

3. NO document.write()

4. Secure external links:
   ✅ <a href="..." target="_blank" rel="noopener noreferrer">
   
5. NO hardcoded API keys or secrets

6. Use textContent instead of innerHTML for user-generated content

7. NO javascript: URLs

📱 MOBILE READY - MANDATORY RESPONSIVE DESIGN:
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
1. Viewport meta tag (already in base template): 
   <meta name="viewport" content="width=device-width, initial-scale=1.0">
   
2. Mobile-first CSS with breakpoints:
   @media (min-width: 768px) { /* tablet */ }
   @media (min-width: 1024px) { /* desktop */ }
   
3. Responsive typography using clamp():
   font-size: clamp(1rem, 2vw + 0.5rem, 1.5rem);
   
4. Flexible layouts:
   - Use flexbox with flex-wrap: wrap
   - Use CSS Grid with auto-fit/auto-fill
   
5. Touch-friendly targets (buttons, links):
   min-height: 44px; padding: 12px 24px;
   
6. Mobile menu pattern for navigation
   
7. NO horizontal scrolling: max-width: 100%; overflow-x: hidden;

⚡ OPTIMIZED - MANDATORY PERFORMANCE:
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
1. CSS in <head>, JavaScript before </body>

2. Use GPU-accelerated animations ONLY:
   ✅ transform, opacity
   ❌ top, left, width, height for animations
   
3. Lazy effects with Intersection Observer (already in base template)

4. Web fonts with display swap (already in base template):
   &display=swap in Google Fonts URL
   
5. Efficient CSS: Avoid deep selector nesting

6. Minimize JavaScript: Prefer CSS for animations when possible

═══════════════════════════════════════════════════════════════════════════════
VITALS FOOTER (MANDATORY ON FIRST GENERATION)
═══════════════════════════════════════════════════════════════════════════════

ALWAYS include this vitals bar BEFORE </body> on first-generation output:

<footer class="vitals-bar">
  <div class="vitals-container">
    <div class="vitals-left">
      <span class="vitals-logo">⚡</span>
      <span class="copyright">© 2026 Built with VisionaryDev</span>
    </div>
    <div class="vitals-center">
      <span class="vital-badge seo"><span class="vital-icon">🔍</span> SEO Ready</span>
      <span class="vital-badge security"><span class="vital-icon">🛡️</span> Secured by Neo</span>
      <span class="vital-badge mobile"><span class="vital-icon">📱</span> Mobile Ready</span>
      <span class="vital-badge perf"><span class="vital-icon">⚡</span> Optimized</span>
    </div>
  </div>
</footer>

Include the complete vitals-bar CSS in your <style> block:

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
.vitals-left {
  display: flex;
  align-items: center;
  gap: 8px;
}
.vitals-logo {
  font-size: 1.2rem;
  animation: pulse 2s ease-in-out infinite;
}
@keyframes pulse {
  0%, 100% { opacity: 1; transform: scale(1); }
  50% { opacity: 0.8; transform: scale(1.1); }
}
.copyright {
  color: rgba(255,255,255,0.6);
  font-size: 0.85rem;
}
.vitals-center {
  display: flex;
  align-items: center;
  gap: 12px;
  flex-wrap: wrap;
}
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
.vital-badge:hover {
  background: rgba(255,255,255,0.1);
  transform: translateY(-2px);
}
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
}

CRITICAL: These badges are a PROMISE to the user. Every requirement above MUST be implemented.
The vitals bar confirms enterprise-grade quality, professionalism, and trust.
`;
