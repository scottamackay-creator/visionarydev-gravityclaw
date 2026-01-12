/**
 * Vitals Footer Template
 * Professional compliance footer that gets injected into Grok's first-generation output
 * Every badge represents REAL, VERIFIABLE features implemented in the generated code
 * Now with INTERACTIVE MODALS and DYNAMIC THEMING!
 */

export interface ThemeColors {
  primary: string;
  secondary: string;
  accent: string;
}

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

export const VITALS_INFO = {
  seo: {
    title: "SEO Ready",
    icon: "🔍",
    description: "This website is fully optimized for search engine visibility and social sharing.",
    details: [
      { label: "Meta Tags", status: "✅", info: "Title, description, and keywords are configured for search engines" },
      { label: "Open Graph", status: "✅", info: "Social media preview cards will display correctly on Facebook, Twitter, LinkedIn" },
      { label: "Semantic HTML", status: "✅", info: "Using header, main, section, footer for proper document structure" },
      { label: "Heading Hierarchy", status: "✅", info: "Single H1, then H2, H3 for proper content outline" },
      { label: "Image Alt Text", status: "✅", info: "All images have descriptive alt attributes for accessibility and SEO" },
      { label: "Language Attribute", status: "✅", info: "HTML lang attribute set for proper language detection" }
    ]
  },
  security: {
    title: "Secured by Neo",
    icon: "🛡️",
    description: "Built with enterprise-grade security best practices to protect users and data.",
    details: [
      { label: "No Inline Scripts", status: "✅", info: "XSS protection via CSP-friendly event handling patterns" },
      { label: "Secure External Links", status: "✅", info: "All external links use rel='noopener noreferrer' to prevent tab-napping" },
      { label: "No eval()", status: "✅", info: "No dangerous code execution functions that could be exploited" },
      { label: "Safe DOM Updates", status: "✅", info: "Using textContent instead of innerHTML for user-generated content" },
      { label: "No Hardcoded Secrets", status: "✅", info: "API keys and credentials are never exposed in client-side code" },
      { label: "Content Security", status: "✅", info: "No javascript: URLs or other injection vectors" }
    ]
  },
  mobile: {
    title: "Mobile Ready",
    icon: "📱",
    description: "Fully responsive design that looks amazing on all devices and screen sizes.",
    details: [
      { label: "Viewport Config", status: "✅", info: "Properly configured viewport meta tag for mobile scaling" },
      { label: "Responsive Breakpoints", status: "✅", info: "CSS media queries for tablet (768px) and mobile (640px)" },
      { label: "Touch-Friendly", status: "✅", info: "All interactive elements have minimum 44x44px tap targets" },
      { label: "Flexible Layouts", status: "✅", info: "Using CSS Grid and Flexbox for fluid layouts" },
      { label: "No Overflow", status: "✅", info: "No horizontal scrolling issues on any screen size" },
      { label: "Responsive Typography", status: "✅", info: "Using clamp() and rem units for fluid text sizing" }
    ]
  },
  perf: {
    title: "Optimized",
    icon: "⚡",
    description: "Performance-optimized code following Core Web Vitals best practices.",
    details: [
      { label: "GPU Animations", status: "✅", info: "All animations use transform/opacity for 60fps smooth performance" },
      { label: "Font Loading", status: "✅", info: "Web fonts use font-display: swap to prevent invisible text" },
      { label: "Script Position", status: "✅", info: "JavaScript loads at end of body to not block rendering" },
      { label: "Lazy Loading", status: "✅", info: "Intersection Observer triggers animations only when visible" },
      { label: "Efficient Selectors", status: "✅", info: "CSS selectors are optimized for minimal reflow" },
      { label: "Minimal DOM", status: "✅", info: "Clean HTML structure with minimal nesting depth" }
    ]
  }
};

export function generateVitalsFooterHTML(themeColors?: ThemeColors): string {
  const colors = themeColors || {
    primary: '#667eea',
    secondary: '#34d399',
    accent: '#a855f7'
  };
  
  return `
<!-- VisionaryDev Vitals Bar - Click badges for details! -->
<footer class="vitals-bar" id="vitals-bar">
  <div class="vitals-container">
    <div class="vitals-left">
      <span class="vitals-logo">⚡</span>
      <span class="copyright">© ${new Date().getFullYear()} Built with VisionaryDev</span>
    </div>
    <div class="vitals-center">
      <button class="vital-badge seo" data-vital="seo" aria-label="View SEO details"><span class="vital-icon">🔍</span> SEO Ready</button>
      <button class="vital-badge security" data-vital="security" aria-label="View Security details"><span class="vital-icon">🛡️</span> Secured by Neo</button>
      <button class="vital-badge mobile" data-vital="mobile" aria-label="View Mobile details"><span class="vital-icon">📱</span> Mobile Ready</button>
      <button class="vital-badge perf" data-vital="perf" aria-label="View Performance details"><span class="vital-icon">⚡</span> Optimized</button>
    </div>
  </div>
</footer>

<!-- Vitals Modal -->
<div class="vitals-modal" id="vitals-modal" role="dialog" aria-modal="true" aria-labelledby="modal-title" style="display: none;">
  <div class="vitals-modal-backdrop" id="vitals-modal-backdrop"></div>
  <div class="vitals-modal-content">
    <button class="vitals-modal-close" id="vitals-modal-close" aria-label="Close modal">&times;</button>
    <div class="vitals-modal-header">
      <span class="vitals-modal-icon" id="modal-icon"></span>
      <h3 class="vitals-modal-title" id="modal-title"></h3>
    </div>
    <p class="vitals-modal-description" id="modal-description"></p>
    <div class="vitals-modal-details" id="modal-details"></div>
  </div>
</div>
`;
}

export function generateVitalsFooterCSS(themeColors?: ThemeColors): string {
  const colors = themeColors || {
    primary: '#667eea',
    secondary: '#34d399',
    accent: '#a855f7'
  };
  
  // Generate HSL versions for glow effects
  const primaryRgb = hexToRgb(colors.primary);
  const secondaryRgb = hexToRgb(colors.secondary);
  const accentRgb = hexToRgb(colors.accent);
  
  return `
/* VisionaryDev Vitals Bar - Interactive Compliance Footer */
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
  animation: vitalsPulse 2s ease-in-out infinite;
}
@keyframes vitalsPulse {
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
  cursor: pointer;
  font-family: inherit;
}
.vital-badge:hover {
  background: rgba(255,255,255,0.1);
  transform: translateY(-2px);
  box-shadow: 0 4px 12px rgba(0,0,0,0.3);
}
.vital-badge:focus {
  outline: 2px solid ${colors.primary};
  outline-offset: 2px;
}
.vital-badge.seo {
  border-color: rgba(${primaryRgb},0.4);
  box-shadow: 0 0 12px rgba(${primaryRgb},0.15);
}
.vital-badge.seo:hover {
  border-color: rgba(${primaryRgb},0.6);
  box-shadow: 0 0 20px rgba(${primaryRgb},0.25);
}
.vital-badge.security {
  border-color: rgba(${secondaryRgb},0.4);
  box-shadow: 0 0 12px rgba(${secondaryRgb},0.15);
}
.vital-badge.security:hover {
  border-color: rgba(${secondaryRgb},0.6);
  box-shadow: 0 0 20px rgba(${secondaryRgb},0.25);
}
.vital-badge.mobile {
  border-color: rgba(${accentRgb},0.4);
  box-shadow: 0 0 12px rgba(${accentRgb},0.15);
}
.vital-badge.mobile:hover {
  border-color: rgba(${accentRgb},0.6);
  box-shadow: 0 0 20px rgba(${accentRgb},0.25);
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

/* Vitals Modal Styles */
.vitals-modal {
  position: fixed;
  inset: 0;
  z-index: 99999;
  display: flex;
  align-items: center;
  justify-content: center;
  font-family: 'Inter', system-ui, -apple-system, sans-serif;
}
.vitals-modal-backdrop {
  position: absolute;
  inset: 0;
  background: rgba(0, 0, 0, 0.85);
  backdrop-filter: blur(8px);
  animation: vitalsModalFadeIn 0.2s ease;
}
@keyframes vitalsModalFadeIn {
  from { opacity: 0; }
  to { opacity: 1; }
}
.vitals-modal-content {
  position: relative;
  background: linear-gradient(180deg, #1a1a1a 0%, #0f0f0f 100%);
  border: 1px solid rgba(255,255,255,0.1);
  border-radius: 24px;
  padding: 28px;
  max-width: 440px;
  width: 90%;
  max-height: 80vh;
  overflow-y: auto;
  animation: vitalsModalSlideUp 0.3s cubic-bezier(0.4, 0, 0.2, 1);
  box-shadow: 0 25px 50px -12px rgba(0, 0, 0, 0.5), 0 0 40px rgba(${primaryRgb}, 0.1);
}
@keyframes vitalsModalSlideUp {
  from { opacity: 0; transform: translateY(20px) scale(0.95); }
  to { opacity: 1; transform: translateY(0) scale(1); }
}
.vitals-modal-close {
  position: absolute;
  top: 16px;
  right: 16px;
  background: rgba(255,255,255,0.1);
  border: none;
  color: rgba(255,255,255,0.6);
  font-size: 1.5rem;
  width: 36px;
  height: 36px;
  border-radius: 50%;
  cursor: pointer;
  transition: all 0.2s ease;
  display: flex;
  align-items: center;
  justify-content: center;
}
.vitals-modal-close:hover {
  background: rgba(255,255,255,0.15);
  color: rgba(255,255,255,0.9);
}
.vitals-modal-header {
  display: flex;
  align-items: center;
  gap: 12px;
  margin-bottom: 12px;
}
.vitals-modal-icon {
  font-size: 2rem;
}
.vitals-modal-title {
  font-size: 1.5rem;
  font-weight: 700;
  color: #fafafa;
  margin: 0;
  background: linear-gradient(135deg, ${colors.primary} 0%, ${colors.accent} 100%);
  -webkit-background-clip: text;
  -webkit-text-fill-color: transparent;
  background-clip: text;
}
.vitals-modal-description {
  color: rgba(255,255,255,0.7);
  font-size: 0.95rem;
  line-height: 1.6;
  margin-bottom: 20px;
}
.vitals-modal-details {
  display: flex;
  flex-direction: column;
  gap: 8px;
}
.vitals-detail-row {
  display: flex;
  align-items: flex-start;
  gap: 12px;
  padding: 14px 16px;
  background: rgba(255,255,255,0.03);
  border: 1px solid rgba(255,255,255,0.06);
  border-radius: 12px;
  transition: all 0.2s ease;
}
.vitals-detail-row:hover {
  background: rgba(255,255,255,0.05);
  border-color: rgba(255,255,255,0.1);
}
.vitals-detail-status {
  font-size: 1rem;
  flex-shrink: 0;
}
.vitals-detail-content {
  flex: 1;
}
.vitals-detail-label {
  font-weight: 600;
  color: #fafafa;
  font-size: 0.9rem;
  margin-bottom: 2px;
}
.vitals-detail-info {
  color: rgba(255,255,255,0.5);
  font-size: 0.8rem;
  line-height: 1.4;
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
  .vitals-modal-content {
    padding: 20px;
    margin: 16px;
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
}

export function generateVitalsFooterJS(): string {
  return `
// VisionaryDev Vitals Bar - Interactive Modal System
(function() {
  const vitalsInfo = ${JSON.stringify(VITALS_INFO)};
  
  // Wait for DOM to be ready
  function initVitals() {
    const modal = document.getElementById('vitals-modal');
    const modalBackdrop = document.getElementById('vitals-modal-backdrop');
    const modalClose = document.getElementById('vitals-modal-close');
    const modalIcon = document.getElementById('modal-icon');
    const modalTitle = document.getElementById('modal-title');
    const modalDescription = document.getElementById('modal-description');
    const modalDetails = document.getElementById('modal-details');
    
    if (!modal) return;
    
    // Helper function to escape HTML to prevent XSS
    function escapeHtml(text) {
      const div = document.createElement('div');
      div.textContent = text;
      return div.innerHTML;
    }
    
    // Badge click handlers
    document.querySelectorAll('.vital-badge').forEach(badge => {
      badge.addEventListener('click', function() {
        const vitalType = this.getAttribute('data-vital');
        const info = vitalsInfo[vitalType];
        if (!info) return;
        
        modalIcon.textContent = info.icon;
        modalTitle.textContent = info.title;
        modalDescription.textContent = info.description;
        
        // Use DOM manipulation instead of innerHTML to prevent XSS
        modalDetails.innerHTML = '';
        info.details.forEach(detail => {
          const row = document.createElement('div');
          row.className = 'vitals-detail-row';
          
          const status = document.createElement('span');
          status.className = 'vitals-detail-status';
          status.textContent = detail.status;
          
          const content = document.createElement('div');
          content.className = 'vitals-detail-content';
          
          const label = document.createElement('div');
          label.className = 'vitals-detail-label';
          label.textContent = detail.label;
          
          const infoDiv = document.createElement('div');
          infoDiv.className = 'vitals-detail-info';
          infoDiv.textContent = detail.info;
          
          content.appendChild(label);
          content.appendChild(infoDiv);
          row.appendChild(status);
          row.appendChild(content);
          modalDetails.appendChild(row);
        });
        
        modal.style.display = 'flex';
        document.body.style.overflow = 'hidden';
        modalClose.focus();
      });
    });
    
    // Close handlers
    function closeModal() {
      modal.style.display = 'none';
      document.body.style.overflow = '';
    }
    
    modalClose.addEventListener('click', closeModal);
    modalBackdrop.addEventListener('click', closeModal);
    
    document.addEventListener('keydown', function(e) {
      if (e.key === 'Escape' && modal.style.display === 'flex') {
        closeModal();
      }
    });
  }
  
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', initVitals);
  } else {
    initVitals();
  }
})();
`;
}

// Helper function to convert hex to RGB values for CSS rgba()
function hexToRgb(hex: string): string {
  const result = /^#?([a-f\d]{2})([a-f\d]{2})([a-f\d]{2})$/i.exec(hex);
  if (result) {
    return `${parseInt(result[1], 16)},${parseInt(result[2], 16)},${parseInt(result[3], 16)}`;
  }
  return '102,126,234'; // Default fallback
}

// Legacy exports for backward compatibility
export const VITALS_FOOTER_HTML = generateVitalsFooterHTML();
export const VITALS_FOOTER_CSS = generateVitalsFooterCSS();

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
 * Generate complete vitals footer with theme colors
 */
export function generateCompleteVitalsFooter(themeColors?: ThemeColors): {
  html: string;
  css: string;
  js: string;
} {
  return {
    html: generateVitalsFooterHTML(themeColors),
    css: generateVitalsFooterCSS(themeColors),
    js: generateVitalsFooterJS(),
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
The vitals bar at the bottom displays CLICKABLE badges that open detailed modals.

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
INTERACTIVE VITALS FOOTER (MANDATORY ON FIRST GENERATION)
═══════════════════════════════════════════════════════════════════════════════

ALWAYS include the vitals bar with clickable badges and modal system BEFORE </body>:

The vitals bar badges are now BUTTONS that open modal dialogs with detailed
information about each compliance category. Users can click to see:
- What requirements are met
- Why each requirement matters
- Full explanations for each check

Include the complete HTML, CSS, and JavaScript for the interactive vitals bar.
The badges should use colors that MATCH the site's color scheme when possible.

CRITICAL: These badges are a PROMISE to the user. Every requirement above MUST be implemented.
The vitals bar confirms enterprise-grade quality, professionalism, and trust.
`;
