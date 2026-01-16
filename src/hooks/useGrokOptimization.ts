import { useState } from 'react';
import { supabase } from '@/integrations/supabase/client';

interface CodeAnalysis {
  complexity: number;
  linesOfCode: number;
  functions: number;
  imports: number;
  issues: Array<{ type: string; message: string; severity: 'low' | 'medium' | 'high' }>;
  score: number;
}

interface OptimizationResult {
  original: string;
  optimized: string;
  changes: string[];
  sizeDelta: number;
}

interface RefactorSuggestion {
  type: string;
  description: string;
  priority: 'low' | 'medium' | 'high';
  codeLocation?: string;
}

interface PatternDetection {
  name: string;
  count: number;
  quality: 'good' | 'neutral' | 'anti-pattern';
}

interface BundleAnalysis {
  estimatedSize: number;
  heavyImports: string[];
  suggestions: string[];
}

export function useGrokOptimization() {
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const analyzeCode = async (code: string): Promise<CodeAnalysis | null> => {
    setIsLoading(true);
    setError(null);
    try {
      const { data, error: fnError } = await supabase.functions.invoke('grok-optimization', {
        body: { action: 'analyze', code },
      });
      if (fnError) throw fnError;
      return data?.analysis || null;
    } catch (err: any) {
      setError(err.message);
      return null;
    } finally {
      setIsLoading(false);
    }
  };

  const optimizeCode = async (code: string, language = 'typescript'): Promise<OptimizationResult | null> => {
    setIsLoading(true);
    setError(null);
    try {
      const { data, error: fnError } = await supabase.functions.invoke('grok-optimization', {
        body: { action: 'optimize', code, language },
      });
      if (fnError) throw fnError;
      return data || null;
    } catch (err: any) {
      setError(err.message);
      return null;
    } finally {
      setIsLoading(false);
    }
  };

  const suggestRefactors = async (code: string): Promise<RefactorSuggestion[] | null> => {
    setIsLoading(true);
    setError(null);
    try {
      const { data, error: fnError } = await supabase.functions.invoke('grok-optimization', {
        body: { action: 'suggest-refactors', code },
      });
      if (fnError) throw fnError;
      return data?.suggestions || null;
    } catch (err: any) {
      setError(err.message);
      return null;
    } finally {
      setIsLoading(false);
    }
  };

  const detectPatterns = async (code: string): Promise<PatternDetection[] | null> => {
    setIsLoading(true);
    setError(null);
    try {
      const { data, error: fnError } = await supabase.functions.invoke('grok-optimization', {
        body: { action: 'detect-patterns', code },
      });
      if (fnError) throw fnError;
      return data?.patterns || null;
    } catch (err: any) {
      setError(err.message);
      return null;
    } finally {
      setIsLoading(false);
    }
  };

  const analyzeBundleImpact = async (code: string): Promise<BundleAnalysis | null> => {
    setIsLoading(true);
    setError(null);
    try {
      const { data, error: fnError } = await supabase.functions.invoke('grok-optimization', {
        body: { action: 'bundle-analysis', code },
      });
      if (fnError) throw fnError;
      return data?.bundleInfo || null;
    } catch (err: any) {
      setError(err.message);
      return null;
    } finally {
      setIsLoading(false);
    }
  };

  return {
    analyzeCode,
    optimizeCode,
    suggestRefactors,
    detectPatterns,
    analyzeBundleImpact,
    isLoading,
    error,
  };
}
