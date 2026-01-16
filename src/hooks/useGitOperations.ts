import { useState, useCallback } from 'react';
import { supabase } from '@/integrations/supabase/client';

interface Commit {
  id: string;
  hash: string;
  message: string;
  author: string;
  timestamp: string;
  branch: string;
  parentId?: string;
  changes: {
    added: string[];
    modified: string[];
    deleted: string[];
  };
}

interface FileDiff {
  path: string;
  type: 'added' | 'modified' | 'deleted';
  additions: number;
  deletions: number;
  hunks: {
    oldStart: number;
    oldLines: number;
    newStart: number;
    newLines: number;
    content: string;
  }[];
}

interface GitStatus {
  branch: string;
  lastCommit: {
    hash: string;
    message: string;
    timestamp: string;
  } | null;
  staged: string[];
  modified: string[];
  untracked: string[];
  branches: string[];
  clean: boolean;
}

export function useGitOperations(projectId: string) {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<Error | null>(null);
  const [status, setStatus] = useState<GitStatus | null>(null);
  const [history, setHistory] = useState<Commit[]>([]);

  const callGit = useCallback(async (payload: any) => {
    const { data: { session } } = await supabase.auth.getSession();
    if (!session) throw new Error('Not authenticated');

    const response = await supabase.functions.invoke('grok-git', {
      body: { ...payload, projectId },
      headers: { Authorization: `Bearer ${session.access_token}` },
    });

    if (response.error) throw response.error;
    if (!response.data.success) throw new Error(response.data.error);
    return response.data.data;
  }, [projectId]);

  const commit = useCallback(async (message: string, files?: string[]): Promise<Commit | null> => {
    setLoading(true);
    setError(null);
    try {
      const result = await callGit({ action: 'commit', message, files });
      await getStatus(); // Refresh status
      await getHistory(); // Refresh history
      return result;
    } catch (err) {
      setError(err instanceof Error ? err : new Error('Failed to commit'));
      return null;
    } finally {
      setLoading(false);
    }
  }, [callGit]);

  const getHistory = useCallback(async (branch?: string): Promise<Commit[]> => {
    setLoading(true);
    setError(null);
    try {
      const result = await callGit({ action: 'history', branchName: branch });
      setHistory(result || []);
      return result || [];
    } catch (err) {
      setError(err instanceof Error ? err : new Error('Failed to get history'));
      return [];
    } finally {
      setLoading(false);
    }
  }, [callGit]);

  const getDiff = useCallback(async (versionId?: string): Promise<{ diffs: FileDiff[]; summary: any } | null> => {
    setLoading(true);
    setError(null);
    try {
      const result = await callGit({ action: 'diff', versionId });
      return result;
    } catch (err) {
      setError(err instanceof Error ? err : new Error('Failed to get diff'));
      return null;
    } finally {
      setLoading(false);
    }
  }, [callGit]);

  const revert = useCallback(async (versionId: string): Promise<{ success: boolean; message: string; restoredFiles: number }> => {
    setLoading(true);
    setError(null);
    try {
      const result = await callGit({ action: 'revert', versionId });
      await getStatus(); // Refresh status
      await getHistory(); // Refresh history
      return result;
    } catch (err) {
      setError(err instanceof Error ? err : new Error('Failed to revert'));
      return { success: false, message: err instanceof Error ? err.message : 'Unknown error', restoredFiles: 0 };
    } finally {
      setLoading(false);
    }
  }, [callGit]);

  const createBranch = useCallback(async (branchName: string): Promise<{ success: boolean; branch: string }> => {
    setLoading(true);
    setError(null);
    try {
      const result = await callGit({ action: 'branch', branchName });
      await getStatus(); // Refresh status
      return result;
    } catch (err) {
      setError(err instanceof Error ? err : new Error('Failed to create branch'));
      return { success: false, branch: '' };
    } finally {
      setLoading(false);
    }
  }, [callGit]);

  const merge = useCallback(async (
    sourceBranch: string,
    targetBranch: string
  ): Promise<{ success: boolean; message: string; conflicts: string[] }> => {
    setLoading(true);
    setError(null);
    try {
      const result = await callGit({ action: 'merge', branchName: sourceBranch, targetBranch });
      await getStatus(); // Refresh status
      await getHistory(); // Refresh history
      return result;
    } catch (err) {
      setError(err instanceof Error ? err : new Error('Failed to merge'));
      return { success: false, message: err instanceof Error ? err.message : 'Unknown error', conflicts: [] };
    } finally {
      setLoading(false);
    }
  }, [callGit]);

  const getStatus = useCallback(async (): Promise<GitStatus | null> => {
    setLoading(true);
    setError(null);
    try {
      const result = await callGit({ action: 'status' });
      setStatus(result);
      return result;
    } catch (err) {
      setError(err instanceof Error ? err : new Error('Failed to get status'));
      return null;
    } finally {
      setLoading(false);
    }
  }, [callGit]);

  const checkout = useCallback(async (
    versionId?: string,
    branchName?: string
  ): Promise<{ success: boolean; message: string }> => {
    setLoading(true);
    setError(null);
    try {
      const result = await callGit({ action: 'checkout', versionId, branchName });
      await getStatus(); // Refresh status
      return result;
    } catch (err) {
      setError(err instanceof Error ? err : new Error('Failed to checkout'));
      return { success: false, message: err instanceof Error ? err.message : 'Unknown error' };
    } finally {
      setLoading(false);
    }
  }, [callGit]);

  return {
    commit,
    getHistory,
    getDiff,
    revert,
    createBranch,
    merge,
    getStatus,
    checkout,
    status,
    history,
    loading,
    error,
  };
}
