import { useState, useCallback } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { useToast } from '@/hooks/use-toast';

interface FileContent {
  id: string;
  file_path: string;
  file_name: string;
  content: string | null;
  file_type: string;
  updated_at: string;
}

interface DeployResult {
  success: boolean;
  url?: string;
  error?: string;
}

export function useRealFileSystem() {
  const [loading, setLoading] = useState(false);
  const [deploying, setDeploying] = useState(false);
  const { toast } = useToast();

  const getFileContent = useCallback(async (filePath: string): Promise<FileContent | null> => {
    setLoading(true);
    try {
      // First try to find by component path in site_components
      const { data: component } = await supabase
        .from('site_components')
        .select('*')
        .eq('component_path', filePath)
        .single();

      if (component) {
        // Map component path to project_files path pattern
        // This is a placeholder - in reality, we'd have a mapping or the actual content stored
        const { data: files } = await supabase
          .from('project_files')
          .select('*')
          .ilike('file_path', `%${component.component_name}%`)
          .limit(1);

        if (files && files.length > 0) {
          return files[0] as FileContent;
        }
      }

      // Direct file path lookup
      const { data, error } = await supabase
        .from('project_files')
        .select('id, file_path, file_name, content, file_type, updated_at')
        .eq('file_path', filePath)
        .single();

      if (error) {
        // Try partial match
        const { data: partialMatch } = await supabase
          .from('project_files')
          .select('id, file_path, file_name, content, file_type, updated_at')
          .ilike('file_path', `%${filePath.split('/').pop()}%`)
          .limit(1);

        if (partialMatch && partialMatch.length > 0) {
          return partialMatch[0] as FileContent;
        }
        return null;
      }

      return data as FileContent;
    } catch (err) {
      console.error('Error fetching file content:', err);
      return null;
    } finally {
      setLoading(false);
    }
  }, []);

  const updateFileContent = useCallback(async (
    fileId: string,
    content: string,
    createBackup: boolean = true
  ): Promise<boolean> => {
    setLoading(true);
    try {
      if (createBackup) {
        // Get current content for backup
        const { data: current } = await supabase
          .from('project_files')
          .select('content, file_path')
          .eq('id', fileId)
          .single();

        if (current) {
          // Store backup in control_room_changes
          await supabase.from('control_room_changes').insert({
            admin_id: (await supabase.auth.getUser()).data.user?.id,
            component_path: current.file_path,
            change_type: 'backup',
            before_content: current.content,
            after_content: content,
            status: 'backup',
          });
        }
      }

      const { error } = await supabase
        .from('project_files')
        .update({
          content,
          size_bytes: content.length,
          updated_at: new Date().toISOString(),
        })
        .eq('id', fileId);

      if (error) throw error;

      toast({
        title: 'File Updated',
        description: 'Changes saved successfully.',
      });

      return true;
    } catch (err) {
      toast({
        title: 'Error',
        description: err instanceof Error ? err.message : 'Failed to update file',
        variant: 'destructive',
      });
      return false;
    } finally {
      setLoading(false);
    }
  }, [toast]);

  const deployChanges = useCallback(async (projectId: string): Promise<DeployResult> => {
    setDeploying(true);
    try {
      const response = await supabase.functions.invoke('site-deploy', {
        body: { projectId },
      });

      if (response.error) {
        throw new Error(response.error.message);
      }

      const result = response.data as DeployResult;

      if (result.success) {
        toast({
          title: 'Deployed!',
          description: 'Site is now live with your changes.',
        });
      }

      return result;
    } catch (err) {
      const error = err instanceof Error ? err.message : 'Deployment failed';
      toast({
        title: 'Deployment Failed',
        description: error,
        variant: 'destructive',
      });
      return { success: false, error };
    } finally {
      setDeploying(false);
    }
  }, [toast]);

  const getSiteHealth = useCallback(async (): Promise<{
    status: 'healthy' | 'degraded' | 'down';
    details: Record<string, unknown>;
  }> => {
    try {
      const response = await supabase.functions.invoke('site-health', {
        body: {},
      });

      if (response.error) {
        return { status: 'down', details: { error: response.error.message } };
      }

      return response.data;
    } catch {
      return { status: 'down', details: { error: 'Failed to check health' } };
    }
  }, []);

  const emergencyRollback = useCallback(async (count: number = 1): Promise<boolean> => {
    try {
      const response = await supabase.functions.invoke('control-room-apply', {
        body: {
          action: 'panic_rollback',
          rollbackCount: count,
        },
      });

      if (response.error) {
        throw new Error(response.error.message);
      }

      toast({
        title: 'Rollback Complete',
        description: `Reverted ${count} change(s).`,
      });

      return true;
    } catch (err) {
      toast({
        title: 'Rollback Failed',
        description: err instanceof Error ? err.message : 'Failed to rollback',
        variant: 'destructive',
      });
      return false;
    }
  }, [toast]);

  return {
    loading,
    deploying,
    getFileContent,
    updateFileContent,
    deployChanges,
    getSiteHealth,
    emergencyRollback,
  };
}
