import { useState } from 'react';

export interface ValidationResult {
  syntax: { passed: boolean; message?: string };
  security: { passed: boolean; findings: string[] };
  dependencies: { passed: boolean; affected: string[] };
  overall: boolean;
}

// Dangerous patterns to check for
const SECURITY_PATTERNS = [
  { pattern: /eval\s*\(/gi, name: 'eval() usage' },
  { pattern: /document\.cookie/gi, name: 'Cookie access' },
  { pattern: /innerHTML\s*=/gi, name: 'innerHTML assignment' },
  { pattern: /dangerouslySetInnerHTML/gi, name: 'dangerouslySetInnerHTML' },
  { pattern: /new\s+Function\s*\(/gi, name: 'Dynamic function creation' },
  { pattern: /window\.location\s*=|location\.href\s*=/gi, name: 'Location manipulation' },
  { pattern: /localStorage\.setItem.*password|sessionStorage\.setItem.*password/gi, name: 'Password in storage' },
];

export function useChangeValidation() {
  const [validating, setValidating] = useState(false);
  const [result, setResult] = useState<ValidationResult | null>(null);

  const validateSyntax = (code: string): { passed: boolean; message?: string } => {
    try {
      // Basic syntax validation - check for common issues
      const issues: string[] = [];
      
      // Check for unmatched brackets
      const openBrackets = (code.match(/\{/g) || []).length;
      const closeBrackets = (code.match(/\}/g) || []).length;
      if (openBrackets !== closeBrackets) {
        issues.push('Unmatched curly braces');
      }

      const openParens = (code.match(/\(/g) || []).length;
      const closeParens = (code.match(/\)/g) || []).length;
      if (openParens !== closeParens) {
        issues.push('Unmatched parentheses');
      }

      // Check for common TypeScript/JSX issues
      if (code.includes('import ') && !code.includes('from ')) {
        if (!code.includes('import type') && !code.includes('import {')) {
          issues.push('Import statement may be incomplete');
        }
      }

      if (issues.length > 0) {
        return { passed: false, message: issues.join('; ') };
      }

      return { passed: true };
    } catch (err) {
      return { passed: false, message: err instanceof Error ? err.message : 'Syntax error' };
    }
  };

  const validateSecurity = (code: string): { passed: boolean; findings: string[] } => {
    const findings: string[] = [];

    for (const { pattern, name } of SECURITY_PATTERNS) {
      if (pattern.test(code)) {
        findings.push(name);
      }
    }

    return {
      passed: findings.length === 0,
      findings,
    };
  };

  const validateDependencies = (
    code: string, 
    componentPath: string,
    allComponents: { component_path: string; dependencies: string[] }[]
  ): { passed: boolean; affected: string[] } => {
    const affected: string[] = [];

    // Find components that depend on this one
    for (const comp of allComponents) {
      if (comp.dependencies.includes(componentPath)) {
        affected.push(comp.component_path);
      }
    }

    // Check if imports are valid
    const importMatches = code.matchAll(/import\s+.*\s+from\s+['"]([^'"]+)['"]/g);
    for (const match of importMatches) {
      const importPath = match[1];
      // Flag if importing from a file that doesn't exist in registry
      if (importPath.startsWith('@/') || importPath.startsWith('./') || importPath.startsWith('../')) {
        // This is a local import - we could validate it exists
        // For now, just note it
      }
    }

    return {
      passed: true, // Dependencies don't block, just inform
      affected,
    };
  };

  const validate = async (
    code: string,
    componentPath: string,
    allComponents: { component_path: string; dependencies: string[] }[] = []
  ): Promise<ValidationResult> => {
    setValidating(true);

    try {
      const syntax = validateSyntax(code);
      const security = validateSecurity(code);
      const dependencies = validateDependencies(code, componentPath, allComponents);

      const validationResult: ValidationResult = {
        syntax,
        security,
        dependencies,
        overall: syntax.passed && security.passed,
      };

      setResult(validationResult);
      return validationResult;
    } finally {
      setValidating(false);
    }
  };

  const reset = () => {
    setResult(null);
  };

  return {
    validate,
    validating,
    result,
    reset,
  };
}
