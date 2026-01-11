import { useState, useEffect } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { useToast } from '@/hooks/use-toast';
import { useAuth } from '@/contexts/AuthContext';

export interface ControlRoomChange {
  id: string;
  admin_id: string;
  component_id: string | null;
  component_path: string;
  change_type: 'modify' | 'create' | 'delete';
  before_content: string | null;
  after_content: string | null;
  grok_prompt: string | null;
  grok_reasoning: string | null;
  status: 'pending' | 'validating' | 'staged' | 'deployed' | 'rolled_back' | 'failed';
  validation_results: {
    syntax?: { passed: boolean; message?: string };
    security?: { passed: boolean; findings?: string[] };
    dependencies?: { passed: boolean; affected?: string[] };
  };
  error_message: string | null;
  created_at: string;
  deployed_at: string | null;
  rolled_back_at: string | null;
}

export interface CreateChangeInput {
  component_id?: string;
  component_path: string;
  change_type: 'modify' | 'create' | 'delete';
  before_content?: string;
  after_content: string;
  grok_prompt: string;
  grok_reasoning?: string;
}

export function useControlRoomChanges() {
  const [changes, setChanges] = useState<ControlRoomChange[]>([]);
  const [loading, setLoading] = useState(true);
  const { user } = useAuth();
  const { toast } = useToast();

  const fetchChanges = async () => {
    try {
      setLoading(true);
      const { data, error } = await supabase
        .from('control_room_changes')
        .select('*')
        .order('created_at', { ascending: false })
        .limit(50);

      if (error) throw error;
      setChanges(data as ControlRoomChange[]);
    } catch (err) {
      toast({
        title: 'Error',
        description: 'Failed to fetch changes',
        variant: 'destructive',
      });
    } finally {
      setLoading(false);
    }
  };

  const createChange = async (input: CreateChangeInput): Promise<ControlRoomChange | null> => {
    if (!user) return null;

    try {
      const { data, error } = await supabase
        .from('control_room_changes')
        .insert({
          admin_id: user.id,
          ...input,
        })
        .select()
        .single();

      if (error) throw error;
      
      const newChange = data as ControlRoomChange;
      setChanges(prev => [newChange, ...prev]);
      return newChange;
    } catch (err) {
      toast({
        title: 'Error',
        description: 'Failed to create change record',
        variant: 'destructive',
      });
      return null;
    }
  };

  const updateChangeStatus = async (
    changeId: string, 
    status: ControlRoomChange['status'],
    additionalData?: Partial<ControlRoomChange>
  ) => {
    try {
      const updateData: Record<string, unknown> = { status, ...additionalData };
      
      if (status === 'deployed') {
        updateData.deployed_at = new Date().toISOString();
      } else if (status === 'rolled_back') {
        updateData.rolled_back_at = new Date().toISOString();
      }

      const { data, error } = await supabase
        .from('control_room_changes')
        .update(updateData)
        .eq('id', changeId)
        .select()
        .single();

      if (error) throw error;
      
      setChanges(prev => prev.map(c => c.id === changeId ? data as ControlRoomChange : c));
      return data as ControlRoomChange;
    } catch (err) {
      toast({
        title: 'Error',
        description: 'Failed to update change status',
        variant: 'destructive',
      });
      return null;
    }
  };

  const rollbackChange = async (changeId: string) => {
    const change = changes.find(c => c.id === changeId);
    if (!change || !change.before_content) {
      toast({
        title: 'Cannot rollback',
        description: 'No previous version available',
        variant: 'destructive',
      });
      return null;
    }

    return updateChangeStatus(changeId, 'rolled_back');
  };

  const pendingChanges = changes.filter(c => c.status === 'pending' || c.status === 'staged');
  const deployedChanges = changes.filter(c => c.status === 'deployed');
  const failedChanges = changes.filter(c => c.status === 'failed' || c.status === 'rolled_back');

  useEffect(() => {
    fetchChanges();
  }, []);

  return {
    changes,
    pendingChanges,
    deployedChanges,
    failedChanges,
    loading,
    fetchChanges,
    createChange,
    updateChangeStatus,
    rollbackChange,
  };
}
