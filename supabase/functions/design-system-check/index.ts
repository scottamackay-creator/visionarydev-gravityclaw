import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

interface DesignCheckRequest {
  action: 'validate' | 'register' | 'audit' | 'export';
  css?: string;
  html?: string;
  component?: {
    name: string;
    code: string;
    category?: string;
  };
  format?: 'figma' | 'storybook' | 'json';
  projectId?: string;
}

interface DesignToken {
  name: string;
  value: string;
  type: 'color' | 'spacing' | 'typography' | 'shadow' | 'border' | 'other';
  usageCount?: number;
}

interface ValidationResult {
  score: number;
  consistent: boolean;
  issues: { type: string; message: string; fix: string }[];
  tokens: DesignToken[];
  metrics: {
    cssVariables: number;
    hardcodedColors: number;
    hardcodedSizes: number;
    tailwindClasses: number;
  };
}

function extractDesignTokens(css: string): DesignToken[] {
  const tokens: DesignToken[] = [];
  
  // Extract CSS variables
  const varMatches = css.match(/--([a-zA-Z0-9-]+):\s*([^;]+)/g) || [];
  varMatches.forEach(match => {
    const parts = match.match(/--([a-zA-Z0-9-]+):\s*(.+)/);
    if (parts) {
      const name = parts[1];
      const value = parts[2].trim();
      let type: DesignToken['type'] = 'other';
      
      if (name.includes('color') || name.includes('bg') || value.includes('hsl') || value.includes('rgb') || value.includes('#')) {
        type = 'color';
      } else if (name.includes('font') || name.includes('text') || name.includes('leading')) {
        type = 'typography';
      } else if (name.includes('space') || name.includes('gap') || name.includes('padding') || name.includes('margin')) {
        type = 'spacing';
      } else if (name.includes('shadow')) {
        type = 'shadow';
      } else if (name.includes('border') || name.includes('radius')) {
        type = 'border';
      }
      
      tokens.push({ name, value, type });
    }
  });

  return tokens;
}

function validateDesignConsistency(css: string, html?: string): ValidationResult {
  const tokens = extractDesignTokens(css);
  const issues: ValidationResult['issues'] = [];
  
  // Count various patterns
  const hardcodedColors = (css.match(/#[0-9a-fA-F]{3,6}(?![a-zA-Z0-9-]*:)/g) || []).length;
  const hardcodedRgb = (css.match(/rgb\([^)]+\)(?![^{]*--)/g) || []).length;
  const hardcodedSizes = (css.match(/(?<![a-zA-Z-])\d+px(?![a-zA-Z])/g) || []).length;
  const cssVariables = (css.match(/var\(--[^)]+\)/g) || []).length;
  const tailwindClasses = html ? (html.match(/class="[^"]*"/g) || []).length : 0;

  let score = 100;

  // Check for hardcoded colors
  const totalHardcodedColors = hardcodedColors + hardcodedRgb;
  if (totalHardcodedColors > 3) {
    issues.push({
      type: 'warning',
      message: `${totalHardcodedColors} hardcoded colors found outside CSS variables`,
      fix: 'Define colors as CSS variables (e.g., --primary: hsl(...)) and use var(--primary)'
    });
    score -= Math.min(20, totalHardcodedColors * 2);
  }

  // Check for hardcoded sizes
  if (hardcodedSizes > 10) {
    issues.push({
      type: 'info',
      message: `${hardcodedSizes} hardcoded pixel values found`,
      fix: 'Consider using Tailwind spacing utilities or CSS variables for consistent sizing'
    });
    score -= Math.min(15, hardcodedSizes);
  }

  // Check for CSS variable usage
  if (cssVariables < 5 && css.length > 500) {
    issues.push({
      type: 'warning',
      message: 'Low CSS variable usage detected',
      fix: 'Define reusable design tokens as CSS variables for better maintainability'
    });
    score -= 10;
  }

  // Check for consistent color tokens
  const colorTokens = tokens.filter(t => t.type === 'color');
  if (colorTokens.length < 3) {
    issues.push({
      type: 'info',
      message: 'Few color tokens defined',
      fix: 'Define a complete color palette with primary, secondary, accent, and neutral colors'
    });
    score -= 5;
  }

  // Check for typography tokens
  const typographyTokens = tokens.filter(t => t.type === 'typography');
  if (typographyTokens.length < 2) {
    issues.push({
      type: 'info',
      message: 'Few typography tokens defined',
      fix: 'Define font family, sizes, and weights as CSS variables'
    });
    score -= 5;
  }

  return {
    score: Math.max(0, score),
    consistent: score >= 80,
    issues,
    tokens,
    metrics: {
      cssVariables,
      hardcodedColors: totalHardcodedColors,
      hardcodedSizes,
      tailwindClasses,
    },
  };
}

function exportDesignSystem(tokens: DesignToken[], format: 'figma' | 'storybook' | 'json'): string {
  switch (format) {
    case 'figma':
      // Figma-compatible token format
      const figmaTokens: Record<string, any> = {};
      tokens.forEach(token => {
        if (!figmaTokens[token.type]) figmaTokens[token.type] = {};
        figmaTokens[token.type][token.name] = {
          value: token.value,
          type: token.type,
        };
      });
      return JSON.stringify(figmaTokens, null, 2);

    case 'storybook':
      // Storybook-compatible format
      return `// Design Tokens for Storybook
export const colors = {
${tokens.filter(t => t.type === 'color').map(t => `  '${t.name}': '${t.value}',`).join('\n')}
};

export const typography = {
${tokens.filter(t => t.type === 'typography').map(t => `  '${t.name}': '${t.value}',`).join('\n')}
};

export const spacing = {
${tokens.filter(t => t.type === 'spacing').map(t => `  '${t.name}': '${t.value}',`).join('\n')}
};

export const shadows = {
${tokens.filter(t => t.type === 'shadow').map(t => `  '${t.name}': '${t.value}',`).join('\n')}
};
`;

    case 'json':
    default:
      return JSON.stringify({
        version: '1.0',
        generatedAt: new Date().toISOString(),
        tokens: tokens.reduce((acc, token) => {
          if (!acc[token.type]) acc[token.type] = [];
          acc[token.type].push({ name: token.name, value: token.value });
          return acc;
        }, {} as Record<string, any[]>),
      }, null, 2);
  }
}

Deno.serve(async (req: Request) => {
  if (req.method === 'OPTIONS') {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const { action, css, html, component, format, projectId }: DesignCheckRequest = await req.json();

    console.log(`[design-system-check] Running action: ${action}`);

    switch (action) {
      case 'validate': {
        if (!css) {
          return new Response(
            JSON.stringify({ error: 'CSS content is required for validation' }),
            { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
          );
        }

        const result = validateDesignConsistency(css, html);
        return new Response(
          JSON.stringify({ success: true, ...result }),
          { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
        );
      }

      case 'register': {
        if (!component) {
          return new Response(
            JSON.stringify({ error: 'Component data is required' }),
            { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
          );
        }

        // In a full implementation, this would save to a component registry
        // For now, we'll analyze and return metadata
        const supabase = createClient(
          Deno.env.get("SUPABASE_URL")!,
          Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!
        );

        // Could save to a components table here
        return new Response(
          JSON.stringify({
            success: true,
            registered: true,
            component: {
              name: component.name,
              category: component.category || 'uncategorized',
              codeLength: component.code.length,
              registeredAt: new Date().toISOString(),
            },
          }),
          { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
        );
      }

      case 'audit': {
        if (!css) {
          return new Response(
            JSON.stringify({ error: 'CSS content is required for audit' }),
            { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
          );
        }

        const validation = validateDesignConsistency(css, html);
        const tokens = extractDesignTokens(css);

        // Group tokens by type
        const tokensByType = tokens.reduce((acc, token) => {
          if (!acc[token.type]) acc[token.type] = [];
          acc[token.type].push(token);
          return acc;
        }, {} as Record<string, DesignToken[]>);

        return new Response(
          JSON.stringify({
            success: true,
            audit: {
              score: validation.score,
              consistent: validation.consistent,
              tokenCount: tokens.length,
              tokensByType: Object.fromEntries(
                Object.entries(tokensByType).map(([type, tokens]) => [type, tokens.length])
              ),
              issues: validation.issues,
              metrics: validation.metrics,
            },
            tokens: tokensByType,
          }),
          { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
        );
      }

      case 'export': {
        if (!css) {
          return new Response(
            JSON.stringify({ error: 'CSS content is required for export' }),
            { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
          );
        }

        const tokens = extractDesignTokens(css);
        const exportedContent = exportDesignSystem(tokens, format || 'json');

        return new Response(
          JSON.stringify({
            success: true,
            format: format || 'json',
            tokenCount: tokens.length,
            content: exportedContent,
          }),
          { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
        );
      }

      default:
        return new Response(
          JSON.stringify({ error: `Unknown action: ${action}. Use: validate, register, audit, export` }),
          { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
        );
    }
  } catch (error) {
    console.error('[design-system-check] Error:', error);
    return new Response(
      JSON.stringify({ 
        success: false, 
        error: error instanceof Error ? error.message : 'Design system check failed' 
      }),
      { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );
  }
});
