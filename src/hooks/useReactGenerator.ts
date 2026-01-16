import { useState, useCallback } from 'react';
import { supabase } from '@/integrations/supabase/client';

interface GeneratedFile {
  path: string;
  content: string;
  type: string;
}

interface GeneratorResult {
  success: boolean;
  files: GeneratedFile[];
  imports: string[];
  exports: string[];
}

interface GeneratorOptions {
  targetPath?: string;
  useTypeScript?: boolean;
  useTailwind?: boolean;
  useShadcn?: boolean;
  includeTests?: boolean;
  includeStories?: boolean;
}

export function useReactGenerator(projectId: string) {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<Error | null>(null);
  const [lastResult, setLastResult] = useState<GeneratorResult | null>(null);

  const callGenerator = useCallback(async (payload: any): Promise<GeneratorResult | null> => {
    const { data: { session } } = await supabase.auth.getSession();
    if (!session) throw new Error('Not authenticated');

    const response = await supabase.functions.invoke('grok-react-generator', {
      body: { ...payload, projectId },
      headers: { Authorization: `Bearer ${session.access_token}` },
    });

    if (response.error) throw response.error;
    if (!response.data.success) throw new Error(response.data.error);
    return response.data.data;
  }, [projectId]);

  const generateComponent = useCallback(async (
    name: string,
    specification: string,
    options?: GeneratorOptions
  ): Promise<GeneratorResult | null> => {
    setLoading(true);
    setError(null);
    try {
      const result = await callGenerator({
        action: 'component',
        name,
        specification,
        ...options,
      });
      setLastResult(result);
      return result;
    } catch (err) {
      setError(err instanceof Error ? err : new Error('Failed to generate component'));
      return null;
    } finally {
      setLoading(false);
    }
  }, [callGenerator]);

  const generatePage = useCallback(async (
    name: string,
    specification: string,
    options?: GeneratorOptions
  ): Promise<GeneratorResult | null> => {
    setLoading(true);
    setError(null);
    try {
      const result = await callGenerator({
        action: 'page',
        name,
        specification,
        ...options,
      });
      setLastResult(result);
      return result;
    } catch (err) {
      setError(err instanceof Error ? err : new Error('Failed to generate page'));
      return null;
    } finally {
      setLoading(false);
    }
  }, [callGenerator]);

  const generateHook = useCallback(async (
    name: string,
    specification: string,
    options?: GeneratorOptions
  ): Promise<GeneratorResult | null> => {
    setLoading(true);
    setError(null);
    try {
      const result = await callGenerator({
        action: 'hook',
        name,
        specification,
        ...options,
      });
      setLastResult(result);
      return result;
    } catch (err) {
      setError(err instanceof Error ? err : new Error('Failed to generate hook'));
      return null;
    } finally {
      setLoading(false);
    }
  }, [callGenerator]);

  const generateContext = useCallback(async (
    name: string,
    specification: string,
    options?: GeneratorOptions
  ): Promise<GeneratorResult | null> => {
    setLoading(true);
    setError(null);
    try {
      const result = await callGenerator({
        action: 'context',
        name,
        specification,
        ...options,
      });
      setLastResult(result);
      return result;
    } catch (err) {
      setError(err instanceof Error ? err : new Error('Failed to generate context'));
      return null;
    } finally {
      setLoading(false);
    }
  }, [callGenerator]);

  const generateUtility = useCallback(async (
    name: string,
    specification: string,
    options?: GeneratorOptions
  ): Promise<GeneratorResult | null> => {
    setLoading(true);
    setError(null);
    try {
      const result = await callGenerator({
        action: 'utility',
        name,
        specification,
        ...options,
      });
      setLastResult(result);
      return result;
    } catch (err) {
      setError(err instanceof Error ? err : new Error('Failed to generate utility'));
      return null;
    } finally {
      setLoading(false);
    }
  }, [callGenerator]);

  const generateTypes = useCallback(async (
    name: string,
    specification: string,
    options?: GeneratorOptions
  ): Promise<GeneratorResult | null> => {
    setLoading(true);
    setError(null);
    try {
      const result = await callGenerator({
        action: 'type',
        name,
        specification,
        ...options,
      });
      setLastResult(result);
      return result;
    } catch (err) {
      setError(err instanceof Error ? err : new Error('Failed to generate types'));
      return null;
    } finally {
      setLoading(false);
    }
  }, [callGenerator]);

  const generateForm = useCallback(async (
    name: string,
    specification: string,
    options?: GeneratorOptions
  ): Promise<GeneratorResult | null> => {
    setLoading(true);
    setError(null);
    try {
      const result = await callGenerator({
        action: 'form',
        name,
        specification,
        ...options,
      });
      setLastResult(result);
      return result;
    } catch (err) {
      setError(err instanceof Error ? err : new Error('Failed to generate form'));
      return null;
    } finally {
      setLoading(false);
    }
  }, [callGenerator]);

  const generateLayout = useCallback(async (
    name: string,
    specification: string,
    options?: GeneratorOptions
  ): Promise<GeneratorResult | null> => {
    setLoading(true);
    setError(null);
    try {
      const result = await callGenerator({
        action: 'layout',
        name,
        specification,
        ...options,
      });
      setLastResult(result);
      return result;
    } catch (err) {
      setError(err instanceof Error ? err : new Error('Failed to generate layout'));
      return null;
    } finally {
      setLoading(false);
    }
  }, [callGenerator]);

  return {
    generateComponent,
    generatePage,
    generateHook,
    generateContext,
    generateUtility,
    generateTypes,
    generateForm,
    generateLayout,
    lastResult,
    loading,
    error,
  };
}
