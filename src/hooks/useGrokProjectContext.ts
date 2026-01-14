import { useState, useCallback, useEffect } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/contexts/AuthContext';

interface ProjectContext {
  fileStructure: Record<string, unknown>;
  componentMap: Record<string, unknown>;
  dependencyGraph: Record<string, unknown>;
  activeFile?: string;
  recentChanges: Array<{
    file: string;
    changeType: string;
    timestamp: string;
  }>;
  designSystemSummary?: string;
  establishedPatterns: string[];
  knownIssues: string[];
}

export function useGrokProjectContext(projectId?: string) {
  const { user } = useAuth();
  const [context, setContext] = useState<ProjectContext | null>(null);
  const [loading, setLoading] = useState(false);
  const [analyzing, setAnalyzing] = useState(false);
  const [lastAnalysis, setLastAnalysis] = useState<{
    patterns: string[];
    issues: string[];
    designSummary: string;
    suggestions: string[];
  } | null>(null);

  // Fetch project context
  const fetchContext = useCallback(async () => {
    if (!user || !projectId) return;

    setLoading(true);
    try {
      const { data } = await supabase.functions.invoke('grok-project-context', {
        body: {
          projectId,
          userId: user.id,
          action: 'get',
        },
      });

      if (data?.context) {
        setContext(data.context);
      }
    } catch (error) {
      console.error('Error fetching project context:', error);
    } finally {
      setLoading(false);
    }
  }, [user, projectId]);

  // Update project context
  const updateContext = useCallback(async (
    updates: Partial<{
      fileStructure: Record<string, unknown>;
      componentMap: Record<string, unknown>;
      activeFile: string;
      recentChange: {
        file: string;
        changeType: string;
        timestamp: string;
      };
    }>
  ) => {
    if (!user || !projectId) return;

    try {
      await supabase.functions.invoke('grok-project-context', {
        body: {
          projectId,
          userId: user.id,
          action: 'update',
          ...updates,
        },
      });

      // Update local state
      if (updates.activeFile) {
        setContext(prev => prev ? { ...prev, activeFile: updates.activeFile } : null);
      }
      if (updates.recentChange && context) {
        setContext(prev => prev ? {
          ...prev,
          recentChanges: [updates.recentChange!, ...prev.recentChanges].slice(0, 50),
        } : null);
      }
    } catch (error) {
      console.error('Error updating project context:', error);
    }
  }, [user, projectId, context]);

  // Analyze project and update patterns/issues
  const analyzeProject = useCallback(async () => {
    if (!user || !projectId) return null;

    setAnalyzing(true);
    try {
      const { data } = await supabase.functions.invoke('grok-project-context', {
        body: {
          projectId,
          userId: user.id,
          action: 'analyze',
        },
      });

      if (data) {
        const analysis = {
          patterns: data.patterns || [],
          issues: data.issues || [],
          designSummary: data.designSummary || '',
          suggestions: data.suggestions || [],
        };
        setLastAnalysis(analysis);

        // Update context with analysis results
        setContext(prev => prev ? {
          ...prev,
          establishedPatterns: analysis.patterns,
          knownIssues: analysis.issues,
          designSystemSummary: analysis.designSummary,
        } : null);

        return analysis;
      }
      return null;
    } catch (error) {
      console.error('Error analyzing project:', error);
      return null;
    } finally {
      setAnalyzing(false);
    }
  }, [user, projectId]);

  // Track file change
  const trackChange = useCallback((
    file: string,
    changeType: 'create' | 'update' | 'delete'
  ) => {
    updateContext({
      recentChange: {
        file,
        changeType,
        timestamp: new Date().toISOString(),
      },
    });
  }, [updateContext]);

  // Set active file
  const setActiveFile = useCallback((file: string) => {
    updateContext({ activeFile: file });
  }, [updateContext]);

  // Get context summary for Grok
  const getContextSummary = useCallback((): string => {
    if (!context) return '';

    const parts: string[] = [];

    if (context.designSystemSummary) {
      parts.push(`Design: ${context.designSystemSummary}`);
    }

    if (context.establishedPatterns.length > 0) {
      parts.push(`Patterns: ${context.establishedPatterns.join(', ')}`);
    }

    if (context.activeFile) {
      parts.push(`Working on: ${context.activeFile}`);
    }

    if (context.recentChanges.length > 0) {
      const recent = context.recentChanges.slice(0, 3)
        .map(c => `${c.changeType} ${c.file}`)
        .join(', ');
      parts.push(`Recent: ${recent}`);
    }

    if (context.knownIssues.length > 0) {
      parts.push(`Issues: ${context.knownIssues.join(', ')}`);
    }

    return parts.join('. ');
  }, [context]);

  // Auto-fetch context when project changes
  useEffect(() => {
    if (projectId) {
      fetchContext();
    }
  }, [projectId, fetchContext]);

  return {
    context,
    loading,
    analyzing,
    lastAnalysis,
    fetchContext,
    updateContext,
    analyzeProject,
    trackChange,
    setActiveFile,
    getContextSummary,
  };
}
