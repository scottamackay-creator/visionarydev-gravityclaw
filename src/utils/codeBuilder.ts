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
 */
export function extractCodeBlocks(content: string): CodeBlocks {
  const blocks: CodeBlocks = {};
  
  // Extract HTML block
  const htmlMatch = content.match(/```(?:html?|htm)\s*([\s\S]*?)```/i);
  if (htmlMatch) {
    blocks.html = htmlMatch[1].trim();
  }
  
  // Extract CSS block
  const cssMatch = content.match(/```css\s*([\s\S]*?)```/i);
  if (cssMatch) {
    blocks.css = cssMatch[1].trim();
  }
  
  // Extract JS block
  const jsMatch = content.match(/```(?:js|javascript)\s*([\s\S]*?)```/i);
  if (jsMatch) {
    blocks.js = jsMatch[1].trim();
  }
  
  // If no explicit HTML block, try to find inline HTML document
  if (!blocks.html) {
    const inlineHtmlMatch = content.match(/<!DOCTYPE[\s\S]*?<\/html>/i);
    if (inlineHtmlMatch) {
      blocks.html = inlineHtmlMatch[0];
    }
  }
  
  // Try generic code blocks that contain HTML-like content
  if (!blocks.html) {
    const genericMatch = content.match(/```(?:\w*)\s*([\s\S]*?)```/);
    if (genericMatch) {
      const code = genericMatch[1].trim();
      if (code.includes('<!DOCTYPE') || code.includes('<html') || 
          (code.startsWith('<') && code.includes('</'))) {
        blocks.html = code;
      }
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
