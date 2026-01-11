import { useState, useEffect, useCallback } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { RealtimePostgresChangesPayload } from '@supabase/supabase-js';

interface FileChange {
  id: string;
  file_path: string;
  content: string | null;
  updated_at: string;
  change_type: 'INSERT' | 'UPDATE' | 'DELETE';
}

interface RealtimeFileSyncOptions {
  projectId?: string;
  filePaths?: string[];
  onFileChange?: (change: FileChange) => void;
}

export function useRealtimeFileSync(options: RealtimeFileSyncOptions = {}) {
  const [lastChange, setLastChange] = useState<FileChange | null>(null);
  const [isConnected, setIsConnected] = useState(false);
  const [changeCount, setChangeCount] = useState(0);

  const handleChange = useCallback((
    payload: RealtimePostgresChangesPayload<{
      id: string;
      file_path: string;
      content: string | null;
      updated_at: string;
      project_id: string;
    }>
  ) => {
    const record = payload.new as { id: string; file_path: string; content: string | null; updated_at: string } | null;
    const oldRecord = payload.old as { id: string; file_path: string } | null;

    // Filter by file paths if specified
    if (options.filePaths && options.filePaths.length > 0) {
      const path = record?.file_path || oldRecord?.file_path;
      if (path && !options.filePaths.some(fp => path.includes(fp))) {
        return;
      }
    }

    const change: FileChange = {
      id: record?.id || oldRecord?.id || '',
      file_path: record?.file_path || oldRecord?.file_path || '',
      content: record?.content || null,
      updated_at: record?.updated_at || new Date().toISOString(),
      change_type: payload.eventType as 'INSERT' | 'UPDATE' | 'DELETE',
    };

    setLastChange(change);
    setChangeCount(prev => prev + 1);
    options.onFileChange?.(change);
  }, [options]);

  useEffect(() => {
    const channel = supabase
      .channel('project-files-realtime')
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: 'project_files',
        },
        handleChange
      )
      .subscribe((status) => {
        setIsConnected(status === 'SUBSCRIBED');
      });

    return () => {
      supabase.removeChannel(channel);
    };
  }, [handleChange]);

  const resetChangeCount = useCallback(() => {
    setChangeCount(0);
  }, []);

  return {
    lastChange,
    isConnected,
    changeCount,
    resetChangeCount,
  };
}
