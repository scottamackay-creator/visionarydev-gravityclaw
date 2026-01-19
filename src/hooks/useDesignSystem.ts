import { useState, useCallback } from 'react';
import { supabase } from '@/integrations/supabase/client';

interface DesignToken {
  name: string;
  value: string;
  type: 'color' | 'spacing' | 'typography' | 'shadow' | 'border' | 'other';
}

interface ValidationResult {
  success: boolean;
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

interface AuditResult {
  success: boolean;
  audit: {
    score: number;
    consistent: boolean;
    tokenCount: number;
    tokensByType: Record<string, number>;
    issues: { type: string; message: string; fix: string }[];
    metrics: {
      cssVariables: number;
      hardcodedColors: number;
      hardcodedSizes: number;
      tailwindClasses: number;
    };
  };
  tokens: Record<string, DesignToken[]>;
}

interface ExportResult {
  success: boolean;
  format: string;
  tokenCount: number;
  content: string;
}

export function useDesignSystem() {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<Error | null>(null);

  const invokeDesignCheck = useCallback(async <T>(
    action: string,
    payload: Record<string, any>
  ): Promise<T | null> => {
    setLoading(true);
    setError(null);

    try {
      const { data: { session } } = await supabase.auth.getSession();
      
      const response = await supabase.functions.invoke('design-system-check', {
        body: { action, ...payload },
        headers: session ? { Authorization: `Bearer ${session.access_token}` } : undefined,
      });

      if (response.error) throw response.error;
      return response.data as T;
    } catch (err) {
      const error = err instanceof Error ? err : new Error('Design system check failed');
      setError(error);
      console.error('[useDesignSystem] Error:', error);
      return null;
    } finally {
      setLoading(false);
    }
  }, []);

  /**
   * Validate CSS for design consistency
   * Checks for hardcoded values, CSS variable usage, and token coverage
   */
  const validateDesignTokens = useCallback(async (
    css: string,
    html?: string
  ): Promise<ValidationResult | null> => {
    return invokeDesignCheck<ValidationResult>('validate', { css, html });
  }, [invokeDesignCheck]);

  /**
   * Register a component in the design system registry
   */
  const registerComponent = useCallback(async (
    name: string,
    code: string,
    category?: string
  ): Promise<{ success: boolean; component: any } | null> => {
    return invokeDesignCheck('register', {
      component: { name, code, category },
    });
  }, [invokeDesignCheck]);

  /**
   * Run a full design system audit
   * Returns detailed token analysis and consistency metrics
   */
  const auditDesignSystem = useCallback(async (
    css: string,
    html?: string
  ): Promise<AuditResult | null> => {
    return invokeDesignCheck<AuditResult>('audit', { css, html });
  }, [invokeDesignCheck]);

  /**
   * Export design tokens in various formats
   * @param format - 'figma' | 'storybook' | 'json'
   */
  const exportDesignSystem = useCallback(async (
    css: string,
    format: 'figma' | 'storybook' | 'json' = 'json'
  ): Promise<ExportResult | null> => {
    return invokeDesignCheck<ExportResult>('export', { css, format });
  }, [invokeDesignCheck]);

  /**
   * Quick check if CSS follows design system guidelines
   */
  const isConsistent = useCallback(async (css: string): Promise<boolean> => {
    const result = await validateDesignTokens(css);
    return result?.consistent ?? false;
  }, [validateDesignTokens]);

  /**
   * Get design system score (0-100)
   */
  const getScore = useCallback(async (css: string): Promise<number> => {
    const result = await validateDesignTokens(css);
    return result?.score ?? 0;
  }, [validateDesignTokens]);

  return {
    // Core functions
    validateDesignTokens,
    registerComponent,
    auditDesignSystem,
    exportDesignSystem,
    
    // Convenience functions
    isConsistent,
    getScore,
    
    // State
    loading,
    error,
  };
}
