import { useState, useCallback } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";
import { toast } from "sonner";
import type { Json } from "@/integrations/supabase/types";

interface CommandHistoryEntry {
  id: string;
  command: string;
  command_type: string;
  before_state: Json | null;
  after_state: Json | null;
  description: string | null;
  executed_at: string;
}

interface UseCommandHistoryOptions {
  projectId?: string;
  maxHistory?: number;
}

export function useCommandHistory({ 
  projectId, 
  maxHistory = 50 
}: UseCommandHistoryOptions = {}) {
  const { user } = useAuth();
  const [history, setHistory] = useState<CommandHistoryEntry[]>([]);
  const [currentIndex, setCurrentIndex] = useState(-1);
  const [loading, setLoading] = useState(false);

  // Load command history from database
  const loadHistory = useCallback(async () => {
    if (!user?.id || !projectId) return;

    setLoading(true);
    try {
      const { data, error } = await supabase
        .from('command_history')
        .select('*')
        .eq('project_id', projectId)
        .eq('user_id', user.id)
        .order('executed_at', { ascending: false })
        .limit(maxHistory);

      if (error) throw error;
      
      setHistory((data || []) as CommandHistoryEntry[]);
      setCurrentIndex(-1);
    } catch (error) {
      console.error('Failed to load command history:', error);
    } finally {
      setLoading(false);
    }
  }, [user?.id, projectId, maxHistory]);

  // Record a new command
  const recordCommand = useCallback(async (
    command: string,
    commandType: string,
    beforeState: Json | null,
    afterState: Json | null,
    description?: string
  ) => {
    if (!user?.id || !projectId) return;

    try {
      const insertData = {
        project_id: projectId,
        user_id: user.id,
        command,
        command_type: commandType,
        before_state: beforeState,
        after_state: afterState,
        description,
      };

      const { data, error } = await supabase
        .from('command_history')
        .insert([insertData])
        .select()
        .single();

      if (error) throw error;

      // Add to local history
      setHistory(prev => [(data as CommandHistoryEntry), ...prev.slice(0, maxHistory - 1)]);
      setCurrentIndex(-1);

      return data;
    } catch (error) {
      console.error('Failed to record command:', error);
    }
  }, [user?.id, projectId, maxHistory]);

  // Undo - go back in history
  const undo = useCallback(async (steps: number = 1): Promise<Json | null> => {
    if (history.length === 0) {
      toast.info("Nothing to undo");
      return null;
    }

    const targetIndex = Math.min(currentIndex + steps, history.length - 1);
    const entry = history[targetIndex];

    if (!entry?.before_state) {
      toast.info("Cannot undo further");
      return null;
    }

    setCurrentIndex(targetIndex);
    toast.success(`Undid: ${entry.description || entry.command}`);
    
    return entry.before_state;
  }, [history, currentIndex]);

  // Redo - go forward in history
  const redo = useCallback(async (steps: number = 1): Promise<Json | null> => {
    if (currentIndex < 0) {
      toast.info("Nothing to redo");
      return null;
    }

    const targetIndex = Math.max(currentIndex - steps, -1);
    
    if (targetIndex < 0) {
      setCurrentIndex(-1);
      toast.success("Restored to current state");
      return history[0]?.after_state || null;
    }

    const entry = history[targetIndex];
    if (!entry?.after_state) {
      toast.info("Cannot redo further");
      return null;
    }

    setCurrentIndex(targetIndex);
    toast.success(`Redid: ${entry.description || entry.command}`);
    
    return entry.after_state;
  }, [history, currentIndex]);

  // Check if undo is available
  const canUndo = history.length > 0 && currentIndex < history.length - 1;
  
  // Check if redo is available
  const canRedo = currentIndex >= 0;

  // Clear all history
  const clearHistory = useCallback(async () => {
    if (!user?.id || !projectId) return;

    try {
      const { error } = await supabase
        .from('command_history')
        .delete()
        .eq('project_id', projectId)
        .eq('user_id', user.id);

      if (error) throw error;

      setHistory([]);
      setCurrentIndex(-1);
      toast.success("Command history cleared");
    } catch (error) {
      console.error('Failed to clear history:', error);
      toast.error("Failed to clear history");
    }
  }, [user?.id, projectId]);

  return {
    history,
    currentIndex,
    loading,
    loadHistory,
    recordCommand,
    undo,
    redo,
    canUndo,
    canRedo,
    clearHistory,
  };
}
