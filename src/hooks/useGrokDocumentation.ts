import { useState } from 'react';
import { supabase } from '@/integrations/supabase/client';

interface DocResult {
  success: boolean;
  docs?: string;
  readme?: string;
  error?: string;
}

export function useGrokDocumentation() {
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const generateComponentDocs = async (code: string, componentName: string): Promise<string | null> => {
    setIsLoading(true);
    setError(null);
    try {
      const { data, error: fnError } = await supabase.functions.invoke<DocResult>('grok-documentation', {
        body: { 
          action: 'generate-component-docs',
          code,
          componentName,
        },
      });
      if (fnError) throw fnError;
      return data?.docs || null;
    } catch (err: any) {
      setError(err.message);
      return null;
    } finally {
      setIsLoading(false);
    }
  };

  const generateAPIDocs = async (code: string): Promise<string | null> => {
    setIsLoading(true);
    setError(null);
    try {
      const { data, error: fnError } = await supabase.functions.invoke<DocResult>('grok-documentation', {
        body: { 
          action: 'generate-api-docs',
          code,
        },
      });
      if (fnError) throw fnError;
      return data?.docs || null;
    } catch (err: any) {
      setError(err.message);
      return null;
    } finally {
      setIsLoading(false);
    }
  };

  const generateProjectReadme = async (projectId: string): Promise<string | null> => {
    setIsLoading(true);
    setError(null);
    try {
      const { data, error: fnError } = await supabase.functions.invoke<DocResult>('grok-documentation', {
        body: { 
          action: 'generate-project-readme',
          projectId,
        },
      });
      if (fnError) throw fnError;
      return data?.readme || null;
    } catch (err: any) {
      setError(err.message);
      return null;
    } finally {
      setIsLoading(false);
    }
  };

  const generateHookDocs = async (code: string, hookName: string): Promise<string | null> => {
    setIsLoading(true);
    setError(null);
    try {
      const { data, error: fnError } = await supabase.functions.invoke<DocResult>('grok-documentation', {
        body: { 
          action: 'generate-hook-docs',
          code,
          componentName: hookName,
        },
      });
      if (fnError) throw fnError;
      return data?.docs || null;
    } catch (err: any) {
      setError(err.message);
      return null;
    } finally {
      setIsLoading(false);
    }
  };

  const generateTypeDocs = async (code: string): Promise<string | null> => {
    setIsLoading(true);
    setError(null);
    try {
      const { data, error: fnError } = await supabase.functions.invoke<DocResult>('grok-documentation', {
        body: { 
          action: 'generate-type-docs',
          code,
        },
      });
      if (fnError) throw fnError;
      return data?.docs || null;
    } catch (err: any) {
      setError(err.message);
      return null;
    } finally {
      setIsLoading(false);
    }
  };

  return {
    generateComponentDocs,
    generateAPIDocs,
    generateProjectReadme,
    generateHookDocs,
    generateTypeDocs,
    isLoading,
    error,
  };
}
