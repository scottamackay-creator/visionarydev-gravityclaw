import { useState, useCallback } from 'react';
import { supabase } from '@/integrations/supabase/client';

interface Migration {
  id: string;
  name: string;
  description?: string;
  sqlUp: string;
  sqlDown?: string;
  status: 'pending' | 'applied' | 'failed' | 'rolled_back';
  versionNumber: number;
  createdAt: string;
  appliedAt?: string;
}

interface GeneratedMigration {
  name: string;
  description: string;
  sqlUp: string;
  sqlDown: string;
  warnings: string[];
  affectedTables: string[];
}

interface MigrationPreview {
  valid: boolean;
  operations: string[];
  warnings: string[];
}

export function useMigrations(projectId: string) {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<Error | null>(null);
  const [migrations, setMigrations] = useState<Migration[]>([]);

  const callMigrations = useCallback(async (payload: any) => {
    const { data: { session } } = await supabase.auth.getSession();
    if (!session) throw new Error('Not authenticated');

    const response = await supabase.functions.invoke('grok-migrations', {
      body: { ...payload, projectId },
      headers: { Authorization: `Bearer ${session.access_token}` },
    });

    if (response.error) throw response.error;
    if (!response.data.success) throw new Error(response.data.error);
    return response.data.data;
  }, [projectId]);

  const generate = useCallback(async (specification: string): Promise<GeneratedMigration | null> => {
    setLoading(true);
    setError(null);
    try {
      const result = await callMigrations({ action: 'generate', specification });
      return result;
    } catch (err) {
      setError(err instanceof Error ? err : new Error('Failed to generate migration'));
      return null;
    } finally {
      setLoading(false);
    }
  }, [callMigrations]);

  const preview = useCallback(async (sqlUp: string): Promise<MigrationPreview | null> => {
    setLoading(true);
    setError(null);
    try {
      const result = await callMigrations({ action: 'preview', sqlUp });
      return result;
    } catch (err) {
      setError(err instanceof Error ? err : new Error('Failed to preview migration'));
      return null;
    } finally {
      setLoading(false);
    }
  }, [callMigrations]);

  const list = useCallback(async (): Promise<Migration[]> => {
    setLoading(true);
    setError(null);
    try {
      const result = await callMigrations({ action: 'list' });
      setMigrations(result || []);
      return result || [];
    } catch (err) {
      setError(err instanceof Error ? err : new Error('Failed to list migrations'));
      return [];
    } finally {
      setLoading(false);
    }
  }, [callMigrations]);

  const get = useCallback(async (migrationId: string): Promise<Migration | null> => {
    setLoading(true);
    setError(null);
    try {
      const result = await callMigrations({ action: 'get', migrationId });
      return result;
    } catch (err) {
      setError(err instanceof Error ? err : new Error('Failed to get migration'));
      return null;
    } finally {
      setLoading(false);
    }
  }, [callMigrations]);

  const create = useCallback(async (
    name: string,
    sqlUp: string,
    sqlDown?: string
  ): Promise<Migration | null> => {
    setLoading(true);
    setError(null);
    try {
      const result = await callMigrations({ action: 'create', name, sqlUp, sqlDown });
      await list(); // Refresh list
      return result;
    } catch (err) {
      setError(err instanceof Error ? err : new Error('Failed to create migration'));
      return null;
    } finally {
      setLoading(false);
    }
  }, [callMigrations, list]);

  const apply = useCallback(async (migrationId: string): Promise<{ success: boolean; message: string }> => {
    setLoading(true);
    setError(null);
    try {
      const result = await callMigrations({ action: 'apply', migrationId });
      await list(); // Refresh list
      return result;
    } catch (err) {
      setError(err instanceof Error ? err : new Error('Failed to apply migration'));
      return { success: false, message: err instanceof Error ? err.message : 'Unknown error' };
    } finally {
      setLoading(false);
    }
  }, [callMigrations, list]);

  const rollback = useCallback(async (migrationId: string): Promise<{ success: boolean; message: string }> => {
    setLoading(true);
    setError(null);
    try {
      const result = await callMigrations({ action: 'rollback', migrationId });
      await list(); // Refresh list
      return result;
    } catch (err) {
      setError(err instanceof Error ? err : new Error('Failed to rollback migration'));
      return { success: false, message: err instanceof Error ? err.message : 'Unknown error' };
    } finally {
      setLoading(false);
    }
  }, [callMigrations, list]);

  const getHistory = useCallback(async (): Promise<any[]> => {
    setLoading(true);
    setError(null);
    try {
      const result = await callMigrations({ action: 'history' });
      return result || [];
    } catch (err) {
      setError(err instanceof Error ? err : new Error('Failed to get migration history'));
      return [];
    } finally {
      setLoading(false);
    }
  }, [callMigrations]);

  return {
    generate,
    preview,
    list,
    get,
    create,
    apply,
    rollback,
    getHistory,
    migrations,
    loading,
    error,
  };
}
