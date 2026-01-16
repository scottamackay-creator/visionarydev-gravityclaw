import { useState, useCallback } from 'react';
import { supabase } from '@/integrations/supabase/client';

interface FileContent {
  path: string;
  name: string;
  content: string;
  type: string;
  size: number;
  lastModified: string;
}

interface FileTreeNode {
  name: string;
  path: string;
  type: 'file' | 'folder';
  children?: FileTreeNode[];
  size?: number;
  fileType?: string;
}

interface SearchResult {
  path: string;
  name: string;
  matches: { line: number; content: string; column: number }[];
  score: number;
}

interface WriteOptions {
  createBackup?: boolean;
}

interface SearchOptions {
  caseSensitive?: boolean;
  regex?: boolean;
  fileTypes?: string[];
  maxResults?: number;
}

interface FileOperation {
  action: 'read' | 'write' | 'delete' | 'move';
  path: string;
  content?: string;
  newPath?: string;
}

export function useFileOperations(projectId: string) {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<Error | null>(null);

  const callFileOps = useCallback(async (payload: any) => {
    const { data: { session } } = await supabase.auth.getSession();
    if (!session) throw new Error('Not authenticated');

    const response = await supabase.functions.invoke('grok-file-ops', {
      body: { ...payload, projectId },
      headers: { Authorization: `Bearer ${session.access_token}` },
    });

    if (response.error) throw response.error;
    if (!response.data.success) throw new Error(response.data.error);
    return response.data.data;
  }, [projectId]);

  const readFile = useCallback(async (path: string): Promise<FileContent | null> => {
    setLoading(true);
    setError(null);
    try {
      const result = await callFileOps({ action: 'read', path });
      return result;
    } catch (err) {
      setError(err instanceof Error ? err : new Error('Failed to read file'));
      return null;
    } finally {
      setLoading(false);
    }
  }, [callFileOps]);

  const writeFile = useCallback(async (
    path: string,
    content: string,
    options?: WriteOptions
  ): Promise<boolean> => {
    setLoading(true);
    setError(null);
    try {
      await callFileOps({ action: 'write', path, content, createBackup: options?.createBackup });
      return true;
    } catch (err) {
      setError(err instanceof Error ? err : new Error('Failed to write file'));
      return false;
    } finally {
      setLoading(false);
    }
  }, [callFileOps]);

  const deleteFile = useCallback(async (path: string, createBackup = true): Promise<boolean> => {
    setLoading(true);
    setError(null);
    try {
      await callFileOps({ action: 'delete', path, createBackup });
      return true;
    } catch (err) {
      setError(err instanceof Error ? err : new Error('Failed to delete file'));
      return false;
    } finally {
      setLoading(false);
    }
  }, [callFileOps]);

  const moveFile = useCallback(async (
    fromPath: string,
    toPath: string,
    createBackup = true
  ): Promise<boolean> => {
    setLoading(true);
    setError(null);
    try {
      await callFileOps({ action: 'move', path: fromPath, newPath: toPath, createBackup });
      return true;
    } catch (err) {
      setError(err instanceof Error ? err : new Error('Failed to move file'));
      return false;
    } finally {
      setLoading(false);
    }
  }, [callFileOps]);

  const searchFiles = useCallback(async (
    query: string,
    options?: SearchOptions
  ): Promise<SearchResult[]> => {
    setLoading(true);
    setError(null);
    try {
      const result = await callFileOps({ action: 'search', searchQuery: query, searchOptions: options });
      return result.results || [];
    } catch (err) {
      setError(err instanceof Error ? err : new Error('Failed to search files'));
      return [];
    } finally {
      setLoading(false);
    }
  }, [callFileOps]);

  const getFileTree = useCallback(async (): Promise<FileTreeNode | null> => {
    setLoading(true);
    setError(null);
    try {
      const result = await callFileOps({ action: 'tree' });
      return result;
    } catch (err) {
      setError(err instanceof Error ? err : new Error('Failed to get file tree'));
      return null;
    } finally {
      setLoading(false);
    }
  }, [callFileOps]);

  const listDirectory = useCallback(async (path: string): Promise<any[]> => {
    setLoading(true);
    setError(null);
    try {
      const result = await callFileOps({ action: 'list', path });
      return result.items || [];
    } catch (err) {
      setError(err instanceof Error ? err : new Error('Failed to list directory'));
      return [];
    } finally {
      setLoading(false);
    }
  }, [callFileOps]);

  const batchOperation = useCallback(async (
    operations: FileOperation[],
    createBackup = true
  ): Promise<{ success: boolean; results: any[] }> => {
    setLoading(true);
    setError(null);
    try {
      const result = await callFileOps({ action: 'batch', operations, createBackup });
      return result;
    } catch (err) {
      setError(err instanceof Error ? err : new Error('Failed to execute batch operation'));
      return { success: false, results: [] };
    } finally {
      setLoading(false);
    }
  }, [callFileOps]);

  return {
    readFile,
    writeFile,
    deleteFile,
    moveFile,
    searchFiles,
    getFileTree,
    listDirectory,
    batchOperation,
    loading,
    error,
  };
}
