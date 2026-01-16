import { useState, useCallback } from 'react';
import { supabase } from '@/integrations/supabase/client';

interface ToolCallResult<T = any> {
  success: boolean;
  data?: T;
  error?: string;
}

export function useGrokTools(projectId: string) {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<Error | null>(null);

  const invokeFunction = useCallback(async <T = any>(
    functionName: string,
    payload: any
  ): Promise<ToolCallResult<T>> => {
    const { data: { session } } = await supabase.auth.getSession();
    if (!session) return { success: false, error: 'Not authenticated' };

    try {
      const response = await supabase.functions.invoke(functionName, {
        body: { ...payload, projectId },
        headers: { Authorization: `Bearer ${session.access_token}` },
      });

      if (response.error) {
        return { success: false, error: response.error.message };
      }

      return response.data;
    } catch (err) {
      return { success: false, error: err instanceof Error ? err.message : 'Unknown error' };
    }
  }, [projectId]);

  // Context Builder
  const buildContext = useCallback(async (depth: 'shallow' | 'deep' | 'full' = 'deep') => {
    setLoading(true);
    setError(null);
    try {
      const result = await invokeFunction('grok-context-builder', { action: 'build', depth });
      if (!result.success) throw new Error(result.error);
      return result.data;
    } catch (err) {
      setError(err instanceof Error ? err : new Error('Failed to build context'));
      return null;
    } finally {
      setLoading(false);
    }
  }, [invokeFunction]);

  const getRelevantContext = useCallback(async (forFile?: string, forTask?: string) => {
    setLoading(true);
    setError(null);
    try {
      const result = await invokeFunction('grok-context-builder', { action: 'relevant', forFile, forTask });
      if (!result.success) throw new Error(result.error);
      return result.data;
    } catch (err) {
      setError(err instanceof Error ? err : new Error('Failed to get relevant context'));
      return null;
    } finally {
      setLoading(false);
    }
  }, [invokeFunction]);

  // React Generator
  const generateComponent = useCallback(async (
    name: string,
    specification: string,
    options?: { targetPath?: string; useTailwind?: boolean; useShadcn?: boolean }
  ) => {
    setLoading(true);
    setError(null);
    try {
      const result = await invokeFunction('grok-react-generator', {
        action: 'component',
        name,
        specification,
        ...options,
      });
      if (!result.success) throw new Error(result.error);
      return result.data;
    } catch (err) {
      setError(err instanceof Error ? err : new Error('Failed to generate component'));
      return null;
    } finally {
      setLoading(false);
    }
  }, [invokeFunction]);

  const generateHook = useCallback(async (name: string, specification: string, targetPath?: string) => {
    setLoading(true);
    setError(null);
    try {
      const result = await invokeFunction('grok-react-generator', {
        action: 'hook',
        name,
        specification,
        targetPath,
      });
      if (!result.success) throw new Error(result.error);
      return result.data;
    } catch (err) {
      setError(err instanceof Error ? err : new Error('Failed to generate hook'));
      return null;
    } finally {
      setLoading(false);
    }
  }, [invokeFunction]);

  const generateForm = useCallback(async (name: string, specification: string, targetPath?: string) => {
    setLoading(true);
    setError(null);
    try {
      const result = await invokeFunction('grok-react-generator', {
        action: 'form',
        name,
        specification,
        targetPath,
      });
      if (!result.success) throw new Error(result.error);
      return result.data;
    } catch (err) {
      setError(err instanceof Error ? err : new Error('Failed to generate form'));
      return null;
    } finally {
      setLoading(false);
    }
  }, [invokeFunction]);

  // Dependencies
  const listDependencies = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const result = await invokeFunction('grok-dependencies', { action: 'list' });
      if (!result.success) throw new Error(result.error);
      return result.data;
    } catch (err) {
      setError(err instanceof Error ? err : new Error('Failed to list dependencies'));
      return null;
    } finally {
      setLoading(false);
    }
  }, [invokeFunction]);

  const addDependency = useCallback(async (packages: string[], isDev = false) => {
    setLoading(true);
    setError(null);
    try {
      const result = await invokeFunction('grok-dependencies', { action: 'add', packages, isDev });
      if (!result.success) throw new Error(result.error);
      return result.data;
    } catch (err) {
      setError(err instanceof Error ? err : new Error('Failed to add dependency'));
      return null;
    } finally {
      setLoading(false);
    }
  }, [invokeFunction]);

  const removeDependency = useCallback(async (packages: string[]) => {
    setLoading(true);
    setError(null);
    try {
      const result = await invokeFunction('grok-dependencies', { action: 'remove', packages });
      if (!result.success) throw new Error(result.error);
      return result.data;
    } catch (err) {
      setError(err instanceof Error ? err : new Error('Failed to remove dependency'));
      return null;
    } finally {
      setLoading(false);
    }
  }, [invokeFunction]);

  const searchPackages = useCallback(async (query: string) => {
    setLoading(true);
    setError(null);
    try {
      const result = await invokeFunction('grok-dependencies', { action: 'search', query });
      if (!result.success) throw new Error(result.error);
      return result.data;
    } catch (err) {
      setError(err instanceof Error ? err : new Error('Failed to search packages'));
      return null;
    } finally {
      setLoading(false);
    }
  }, [invokeFunction]);

  // TypeScript
  const getDiagnostics = useCallback(async (file?: string) => {
    setLoading(true);
    setError(null);
    try {
      const result = await invokeFunction('grok-typescript', { action: 'diagnostics', file });
      if (!result.success) throw new Error(result.error);
      return result.data;
    } catch (err) {
      setError(err instanceof Error ? err : new Error('Failed to get diagnostics'));
      return null;
    } finally {
      setLoading(false);
    }
  }, [invokeFunction]);

  const getHoverInfo = useCallback(async (file: string, line: number, character: number) => {
    setLoading(true);
    setError(null);
    try {
      const result = await invokeFunction('grok-typescript', {
        action: 'hover',
        file,
        position: { line, character },
      });
      if (!result.success) throw new Error(result.error);
      return result.data;
    } catch (err) {
      setError(err instanceof Error ? err : new Error('Failed to get hover info'));
      return null;
    } finally {
      setLoading(false);
    }
  }, [invokeFunction]);

  const findDefinition = useCallback(async (file: string, line: number, character: number) => {
    setLoading(true);
    setError(null);
    try {
      const result = await invokeFunction('grok-typescript', {
        action: 'definition',
        file,
        position: { line, character },
      });
      if (!result.success) throw new Error(result.error);
      return result.data;
    } catch (err) {
      setError(err instanceof Error ? err : new Error('Failed to find definition'));
      return null;
    } finally {
      setLoading(false);
    }
  }, [invokeFunction]);

  const findReferences = useCallback(async (file: string, line: number, character: number) => {
    setLoading(true);
    setError(null);
    try {
      const result = await invokeFunction('grok-typescript', {
        action: 'references',
        file,
        position: { line, character },
      });
      if (!result.success) throw new Error(result.error);
      return result.data;
    } catch (err) {
      setError(err instanceof Error ? err : new Error('Failed to find references'));
      return null;
    } finally {
      setLoading(false);
    }
  }, [invokeFunction]);

  // Debug
  const analyzeError = useCallback(async (errorMessage: string, stackTrace?: string) => {
    setLoading(true);
    setError(null);
    try {
      const result = await invokeFunction('grok-debug', {
        action: 'analyze-error',
        errorMessage,
        stackTrace,
      });
      if (!result.success) throw new Error(result.error);
      return result.data;
    } catch (err) {
      setError(err instanceof Error ? err : new Error('Failed to analyze error'));
      return null;
    } finally {
      setLoading(false);
    }
  }, [invokeFunction]);

  const suggestFix = useCallback(async (errorMessage: string, stackTrace?: string) => {
    setLoading(true);
    setError(null);
    try {
      const result = await invokeFunction('grok-debug', {
        action: 'suggest-fix',
        errorMessage,
        stackTrace,
      });
      if (!result.success) throw new Error(result.error);
      return result.data;
    } catch (err) {
      setError(err instanceof Error ? err : new Error('Failed to suggest fix'));
      return null;
    } finally {
      setLoading(false);
    }
  }, [invokeFunction]);

  return {
    // Context
    buildContext,
    getRelevantContext,
    // React Generator
    generateComponent,
    generateHook,
    generateForm,
    // Dependencies
    listDependencies,
    addDependency,
    removeDependency,
    searchPackages,
    // TypeScript
    getDiagnostics,
    getHoverInfo,
    findDefinition,
    findReferences,
    // Debug
    analyzeError,
    suggestFix,
    // State
    loading,
    error,
  };
}
