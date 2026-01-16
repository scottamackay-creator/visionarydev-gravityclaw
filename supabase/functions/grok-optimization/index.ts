import { serve } from "https://deno.land/std@0.168.0/http/server.ts";

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const { action, code, language = 'typescript' } = await req.json();

    if (action === 'analyze') {
      const analysis = analyzeCode(code);
      return new Response(JSON.stringify({ success: true, analysis }), {
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }

    if (action === 'optimize') {
      const optimized = optimizeCode(code, language);
      return new Response(JSON.stringify({ success: true, ...optimized }), {
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }

    if (action === 'suggest-refactors') {
      const suggestions = suggestRefactors(code);
      return new Response(JSON.stringify({ success: true, suggestions }), {
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }

    if (action === 'detect-patterns') {
      const patterns = detectPatterns(code);
      return new Response(JSON.stringify({ success: true, patterns }), {
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }

    if (action === 'bundle-analysis') {
      const bundleInfo = analyzeBundleImpact(code);
      return new Response(JSON.stringify({ success: true, bundleInfo }), {
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }

    return new Response(JSON.stringify({
      success: false,
      error: 'Unknown action',
      availableActions: ['analyze', 'optimize', 'suggest-refactors', 'detect-patterns', 'bundle-analysis'],
    }), {
      status: 400,
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    });

  } catch (error: unknown) {
    const errorMessage = error instanceof Error ? error.message : 'Unknown error';
    console.error('Optimization error:', error);
    return new Response(JSON.stringify({
      success: false,
      error: errorMessage,
    }), {
      status: 500,
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    });
  }
});

interface CodeAnalysis {
  complexity: number;
  linesOfCode: number;
  functions: number;
  imports: number;
  issues: Array<{ type: string; message: string; severity: 'low' | 'medium' | 'high' }>;
  score: number;
}

function analyzeCode(code: string): CodeAnalysis {
  const lines = code.split('\n');
  const functions = (code.match(/function\s+\w+|const\s+\w+\s*=\s*(\([^)]*\)|[^=]+)\s*=>/g) || []).length;
  const imports = (code.match(/import\s+/g) || []).length;
  
  const issues: CodeAnalysis['issues'] = [];
  
  // Check for common issues
  if (code.includes('any')) {
    issues.push({ type: 'type-safety', message: 'Using "any" type reduces type safety', severity: 'medium' });
  }
  if (code.match(/console\.(log|warn|error)/)) {
    issues.push({ type: 'cleanup', message: 'Console statements should be removed in production', severity: 'low' });
  }
  if (lines.some(l => l.length > 120)) {
    issues.push({ type: 'readability', message: 'Lines exceed 120 characters', severity: 'low' });
  }
  if (code.match(/TODO|FIXME|HACK/i)) {
    issues.push({ type: 'maintenance', message: 'Contains TODO/FIXME comments', severity: 'medium' });
  }
  if (!code.includes('try') && code.includes('await')) {
    issues.push({ type: 'error-handling', message: 'Async code without try-catch', severity: 'high' });
  }
  
  // Calculate complexity (simplified McCabe)
  const conditionals = (code.match(/if\s*\(|else|switch|case|\?\s*[^:]+:/g) || []).length;
  const loops = (code.match(/for\s*\(|while\s*\(|\.map\(|\.forEach\(|\.filter\(|\.reduce\(/g) || []).length;
  const complexity = 1 + conditionals + loops;
  
  const score = Math.max(0, 100 - (issues.length * 10) - (complexity > 10 ? (complexity - 10) * 2 : 0));

  return {
    complexity,
    linesOfCode: lines.filter(l => l.trim() && !l.trim().startsWith('//')).length,
    functions,
    imports,
    issues,
    score,
  };
}

interface OptimizationResult {
  original: string;
  optimized: string;
  changes: string[];
  sizeDelta: number;
}

function optimizeCode(code: string, language: string): OptimizationResult {
  let optimized = code;
  const changes: string[] = [];

  // Remove console statements
  if (optimized.match(/console\.(log|warn|error|debug|info)\([^)]*\);?/g)) {
    optimized = optimized.replace(/console\.(log|warn|error|debug|info)\([^)]*\);?\n?/g, '');
    changes.push('Removed console statements');
  }

  // Remove empty lines (keep max 1)
  const beforeEmptyLines = optimized;
  optimized = optimized.replace(/\n{3,}/g, '\n\n');
  if (beforeEmptyLines !== optimized) {
    changes.push('Normalized empty lines');
  }

  // Remove trailing whitespace
  const beforeTrailing = optimized;
  optimized = optimized.replace(/[ \t]+$/gm, '');
  if (beforeTrailing !== optimized) {
    changes.push('Removed trailing whitespace');
  }

  // Simplify template literals that don't use interpolation
  const beforeTemplateLiterals = optimized;
  optimized = optimized.replace(/`([^`$]+)`/g, (match, content) => {
    if (!content.includes('\n') && !content.includes("'")) {
      return `'${content}'`;
    }
    return match;
  });
  if (beforeTemplateLiterals !== optimized) {
    changes.push('Simplified template literals to regular strings');
  }

  return {
    original: code,
    optimized,
    changes,
    sizeDelta: optimized.length - code.length,
  };
}

interface RefactorSuggestion {
  type: string;
  description: string;
  priority: 'low' | 'medium' | 'high';
  codeLocation?: string;
}

function suggestRefactors(code: string): RefactorSuggestion[] {
  const suggestions: RefactorSuggestion[] = [];

  // Large function detection
  const functions = code.match(/(?:function\s+\w+|const\s+\w+\s*=\s*(?:async\s*)?\([^)]*\)\s*=>)\s*\{[^}]{500,}\}/g);
  if (functions) {
    suggestions.push({
      type: 'extract-function',
      description: 'Large functions detected. Consider breaking them into smaller, focused functions.',
      priority: 'high',
    });
  }

  // Repeated code patterns
  const codeBlockMatches = code.match(/.{50,100}/g);
  const codeBlocks: string[] = codeBlockMatches || [];
  const duplicates = codeBlocks.filter((block: string, i: number) => codeBlocks.indexOf(block) !== i);
  if (duplicates.length > 0) {
    suggestions.push({
      type: 'dry',
      description: 'Duplicate code patterns detected. Consider extracting to a shared function.',
      priority: 'medium',
    });
  }

  // Deep nesting
  if (code.match(/\{\s*\{\s*\{\s*\{/)) {
    suggestions.push({
      type: 'flatten',
      description: 'Deep nesting detected. Consider early returns or extracting logic.',
      priority: 'medium',
    });
  }

  // Magic numbers
  if (code.match(/[^a-zA-Z_](?:[2-9]|[1-9]\d+)[^a-zA-Z\d]/g)) {
    suggestions.push({
      type: 'constants',
      description: 'Magic numbers detected. Consider extracting to named constants.',
      priority: 'low',
    });
  }

  // Inline styles in React
  if (code.match(/style=\\{\\{[^}]+\\}\}/)) {
    suggestions.push({
      type: 'styles',
      description: 'Inline styles detected. Consider using CSS classes or styled components.',
      priority: 'low',
    });
  }

  // Multiple useState calls
  const useStates = (code.match(/useState/g) || []).length;
  if (useStates > 5) {
    suggestions.push({
      type: 'state-management',
      description: `${useStates} useState calls detected. Consider using useReducer or a state object.`,
      priority: 'medium',
    });
  }

  return suggestions;
}

interface PatternDetection {
  name: string;
  count: number;
  quality: 'good' | 'neutral' | 'anti-pattern';
}

function detectPatterns(code: string): PatternDetection[] {
  const patterns: PatternDetection[] = [];

  // Good patterns
  const customHooks = (code.match(/const\s+use[A-Z]\w+\s*=/g) || []).length;
  if (customHooks > 0) {
    patterns.push({ name: 'Custom Hooks', count: customHooks, quality: 'good' });
  }

  const memoization = (code.match(/useMemo|useCallback|React\.memo/g) || []).length;
  if (memoization > 0) {
    patterns.push({ name: 'Memoization', count: memoization, quality: 'good' });
  }

  const errorBoundary = code.includes('ErrorBoundary') || code.includes('componentDidCatch');
  if (errorBoundary) {
    patterns.push({ name: 'Error Boundaries', count: 1, quality: 'good' });
  }

  // Neutral patterns
  const useEffects = (code.match(/useEffect/g) || []).length;
  if (useEffects > 0) {
    patterns.push({ name: 'Side Effects (useEffect)', count: useEffects, quality: 'neutral' });
  }

  // Anti-patterns
  const indexKeys = (code.match(/key=\{(?:index|i|idx)\}/g) || []).length;
  if (indexKeys > 0) {
    patterns.push({ name: 'Array Index as Key', count: indexKeys, quality: 'anti-pattern' });
  }

  const propsSpread = (code.match(/\{\.\.\.props\}/g) || []).length;
  if (propsSpread > 0) {
    patterns.push({ name: 'Props Spreading', count: propsSpread, quality: 'anti-pattern' });
  }

  return patterns;
}

interface BundleAnalysis {
  estimatedSize: number;
  heavyImports: string[];
  suggestions: string[];
}

function analyzeBundleImpact(code: string): BundleAnalysis {
  const heavyImports: string[] = [];
  const suggestions: string[] = [];
  
  // Known heavy libraries
  const heavyLibs: Record<string, number> = {
    'moment': 300,
    'lodash': 70,
    'date-fns': 20,
    '@mui/material': 200,
    'antd': 500,
    'recharts': 150,
    'framer-motion': 100,
    'three': 600,
  };

  let estimatedSize = 5; // Base size for the file

  const imports = code.match(/import\s+.*from\s+['"]([^'"]+)['"]/g) || [];
  for (const imp of imports) {
    const lib = imp.match(/from\s+['"]([^'"]+)['"]/)?.[1] || '';
    const baseName = lib.split('/')[0];
    
    if (heavyLibs[baseName]) {
      heavyImports.push(`${baseName} (~${heavyLibs[baseName]}KB)`);
      estimatedSize += heavyLibs[baseName];
    }
  }

  // Suggestions
  if (code.includes('import moment')) {
    suggestions.push('Replace moment.js with date-fns or dayjs for smaller bundle');
  }
  if (code.includes('import lodash') || code.includes('import _ from')) {
    suggestions.push('Import specific lodash functions instead of entire library');
  }
  if (code.includes('import * as')) {
    suggestions.push('Avoid namespace imports - use specific named imports');
  }

  return {
    estimatedSize,
    heavyImports,
    suggestions,
  };
}
