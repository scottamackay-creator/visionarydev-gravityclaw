import { useState, useCallback } from 'react';
import { supabase } from '@/integrations/supabase/client';

interface Diagnostic {
  file: string;
  line: number;
  character: number;
  message: string;
  severity: 'error' | 'warning' | 'info' | 'hint';
  code?: number;
  source?: string;
}

interface TypeInfo {
  type: string;
  documentation?: string;
  signature?: string;
}

interface Location {
  file: string;
  line: number;
  character: number;
  text?: string;
}

interface Completion {
  label: string;
  kind: string;
  detail?: string;
  insertText: string;
}

interface ProjectAnalysis {
  files: {
    total: number;
    byType: Record<string, number>;
  };
  structure: {
    components: number;
    hooks: number;
    contexts: number;
    utilities: number;
  };
  diagnostics: {
    total: number;
    errors: number;
    warnings: number;
    hints: number;
  };
  topIssues: Diagnostic[];
}

export function useTypeScript(projectId: string) {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<Error | null>(null);

  const callTypeScript = useCallback(async (payload: any) => {
    const { data: { session } } = await supabase.auth.getSession();
    if (!session) throw new Error('Not authenticated');

    const response = await supabase.functions.invoke('grok-typescript', {
      body: { ...payload, projectId },
      headers: { Authorization: `Bearer ${session.access_token}` },
    });

    if (response.error) throw response.error;
    if (!response.data.success) throw new Error(response.data.error);
    return response.data.data;
  }, [projectId]);

  const getDiagnostics = useCallback(async (file?: string): Promise<{ diagnostics: Diagnostic[]; summary: any } | null> => {
    setLoading(true);
    setError(null);
    try {
      const result = await callTypeScript({ action: 'diagnostics', file });
      return result;
    } catch (err) {
      setError(err instanceof Error ? err : new Error('Failed to get diagnostics'));
      return null;
    } finally {
      setLoading(false);
    }
  }, [callTypeScript]);

  const getHoverInfo = useCallback(async (
    file: string,
    line: number,
    character: number
  ): Promise<TypeInfo | null> => {
    setLoading(true);
    setError(null);
    try {
      const result = await callTypeScript({
        action: 'hover',
        file,
        position: { line, character },
      });
      return result;
    } catch (err) {
      setError(err instanceof Error ? err : new Error('Failed to get hover info'));
      return null;
    } finally {
      setLoading(false);
    }
  }, [callTypeScript]);

  const findDefinition = useCallback(async (
    file: string,
    line: number,
    character: number
  ): Promise<Location | null> => {
    setLoading(true);
    setError(null);
    try {
      const result = await callTypeScript({
        action: 'definition',
        file,
        position: { line, character },
      });
      return result;
    } catch (err) {
      setError(err instanceof Error ? err : new Error('Failed to find definition'));
      return null;
    } finally {
      setLoading(false);
    }
  }, [callTypeScript]);

  const findReferences = useCallback(async (
    file: string,
    line: number,
    character: number
  ): Promise<Location[]> => {
    setLoading(true);
    setError(null);
    try {
      const result = await callTypeScript({
        action: 'references',
        file,
        position: { line, character },
      });
      return result || [];
    } catch (err) {
      setError(err instanceof Error ? err : new Error('Failed to find references'));
      return [];
    } finally {
      setLoading(false);
    }
  }, [callTypeScript]);

  const getCompletions = useCallback(async (
    file: string,
    line: number,
    character: number,
    content?: string
  ): Promise<Completion[]> => {
    setLoading(true);
    setError(null);
    try {
      const result = await callTypeScript({
        action: 'completions',
        file,
        position: { line, character },
        content,
      });
      return result || [];
    } catch (err) {
      setError(err instanceof Error ? err : new Error('Failed to get completions'));
      return [];
    } finally {
      setLoading(false);
    }
  }, [callTypeScript]);

  const getQuickFixes = useCallback(async (
    file: string,
    line?: number,
    character?: number
  ): Promise<any[]> => {
    setLoading(true);
    setError(null);
    try {
      const result = await callTypeScript({
        action: 'quickfix',
        file,
        position: line !== undefined ? { line, character } : undefined,
      });
      return result || [];
    } catch (err) {
      setError(err instanceof Error ? err : new Error('Failed to get quick fixes'));
      return [];
    } finally {
      setLoading(false);
    }
  }, [callTypeScript]);

  const analyzeProject = useCallback(async (): Promise<ProjectAnalysis | null> => {
    setLoading(true);
    setError(null);
    try {
      const result = await callTypeScript({ action: 'analyze' });
      return result;
    } catch (err) {
      setError(err instanceof Error ? err : new Error('Failed to analyze project'));
      return null;
    } finally {
      setLoading(false);
    }
  }, [callTypeScript]);

  return {
    getDiagnostics,
    getHoverInfo,
    findDefinition,
    findReferences,
    getCompletions,
    getQuickFixes,
    analyzeProject,
    loading,
    error,
  };
}
