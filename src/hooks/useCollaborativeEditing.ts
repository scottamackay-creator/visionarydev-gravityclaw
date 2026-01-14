import { useState, useEffect, useCallback, useRef } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/contexts/AuthContext';

interface Operation {
  id: string;
  userId: string;
  type: 'insert' | 'delete' | 'update';
  path: string;
  value?: unknown;
  timestamp: number;
}

interface CollaborativeState {
  version: number;
  content: Record<string, unknown>;
  operations: Operation[];
}

interface UseCollaborativeEditingOptions {
  projectId: string | null;
  documentId: string;
  enabled?: boolean;
}

export function useCollaborativeEditing({
  projectId,
  documentId,
  enabled = true,
}: UseCollaborativeEditingOptions) {
  const { user } = useAuth();
  const [state, setState] = useState<CollaborativeState>({
    version: 0,
    content: {},
    operations: [],
  });
  const [isConnected, setIsConnected] = useState(false);
  const [pendingOperations, setPendingOperations] = useState<Operation[]>([]);
  const [conflicts, setConflicts] = useState<Operation[]>([]);
  const channelRef = useRef<ReturnType<typeof supabase.channel> | null>(null);

  // Apply operation to state
  const applyOperation = useCallback((op: Operation, currentContent: Record<string, unknown>) => {
    const newContent = { ...currentContent };
    const pathParts = op.path.split('.');
    
    let target: Record<string, unknown> = newContent;
    for (let i = 0; i < pathParts.length - 1; i++) {
      const key = pathParts[i];
      if (!(key in target)) {
        target[key] = {};
      }
      target = target[key] as Record<string, unknown>;
    }
    
    const finalKey = pathParts[pathParts.length - 1];
    
    switch (op.type) {
      case 'insert':
      case 'update':
        target[finalKey] = op.value;
        break;
      case 'delete':
        delete target[finalKey];
        break;
    }
    
    return newContent;
  }, []);

  // Send operation to server
  const sendOperation = useCallback(async (operation: Omit<Operation, 'id' | 'userId' | 'timestamp'>) => {
    if (!user || !channelRef.current) return;

    const op: Operation = {
      ...operation,
      id: `${Date.now()}-${Math.random().toString(36).substring(2, 11)}`,
      userId: user.id,
      timestamp: Date.now(),
    };

    // Optimistically apply operation
    setState(prev => ({
      ...prev,
      version: prev.version + 1,
      content: applyOperation(op, prev.content),
      operations: [...prev.operations.slice(-100), op],
    }));

    // Add to pending
    setPendingOperations(prev => [...prev, op]);

    // Broadcast to other clients
    try {
      await channelRef.current.send({
        type: 'broadcast',
        event: 'operation',
        payload: op,
      });

      // Remove from pending on success
      setPendingOperations(prev => prev.filter(p => p.id !== op.id));
    } catch (error) {
      console.error('Failed to send operation:', error);
      // Rollback on failure
      setState(prev => ({
        ...prev,
        version: prev.version - 1,
        content: applyOperation({ ...op, type: op.type === 'insert' ? 'delete' : 'insert' }, prev.content),
      }));
      setPendingOperations(prev => prev.filter(p => p.id !== op.id));
    }
  }, [user, applyOperation]);

  // Handle incoming operations
  const handleIncomingOperation = useCallback((op: Operation) => {
    if (op.userId === user?.id) return; // Ignore own operations

    // Check for conflicts with pending operations
    const conflicting = pendingOperations.find(
      pending => pending.path === op.path && pending.timestamp > op.timestamp
    );

    if (conflicting) {
      setConflicts(prev => [...prev, op]);
      return;
    }

    // Apply operation
    setState(prev => ({
      ...prev,
      version: prev.version + 1,
      content: applyOperation(op, prev.content),
      operations: [...prev.operations.slice(-100), op],
    }));
  }, [user, pendingOperations, applyOperation]);

  // Connect to collaboration channel
  useEffect(() => {
    if (!projectId || !documentId || !user || !enabled) return;

    const channelName = `collab:${projectId}:${documentId}`;
    const channel = supabase.channel(channelName);

    channel
      .on('broadcast', { event: 'operation' }, ({ payload }) => {
        handleIncomingOperation(payload as Operation);
      })
      .on('broadcast', { event: 'sync' }, ({ payload }) => {
        // Full state sync from another client
        setState(payload as CollaborativeState);
      })
      .subscribe((status) => {
        setIsConnected(status === 'SUBSCRIBED');
        
        if (status === 'SUBSCRIBED') {
          // Request current state from other clients
          channel.send({
            type: 'broadcast',
            event: 'sync_request',
            payload: { userId: user.id },
          });
        }
      });

    channelRef.current = channel;

    return () => {
      channel.unsubscribe();
      channelRef.current = null;
      setIsConnected(false);
    };
  }, [projectId, documentId, user, enabled, handleIncomingOperation]);

  // Resolve conflict
  const resolveConflict = useCallback((conflictId: string, keepLocal: boolean) => {
    const conflict = conflicts.find(c => c.id === conflictId);
    if (!conflict) return;

    if (!keepLocal) {
      // Apply the conflicting operation
      setState(prev => ({
        ...prev,
        version: prev.version + 1,
        content: applyOperation(conflict, prev.content),
      }));
    }

    setConflicts(prev => prev.filter(c => c.id !== conflictId));
  }, [conflicts, applyOperation]);

  // Insert value at path
  const insert = useCallback((path: string, value: unknown) => {
    sendOperation({ type: 'insert', path, value });
  }, [sendOperation]);

  // Update value at path
  const update = useCallback((path: string, value: unknown) => {
    sendOperation({ type: 'update', path, value });
  }, [sendOperation]);

  // Delete value at path
  const remove = useCallback((path: string) => {
    sendOperation({ type: 'delete', path });
  }, [sendOperation]);

  // Undo last operation
  const undo = useCallback(() => {
    const lastOp = state.operations[state.operations.length - 1];
    if (!lastOp || lastOp.userId !== user?.id) return;

    const inverseType = lastOp.type === 'insert' ? 'delete' : 
                       lastOp.type === 'delete' ? 'insert' : 'update';
    sendOperation({
      type: inverseType,
      path: lastOp.path,
      value: lastOp.type === 'delete' ? lastOp.value : undefined,
    });
  }, [state.operations, user, sendOperation]);

  return {
    content: state.content,
    version: state.version,
    isConnected,
    pendingOperations: pendingOperations.length,
    conflicts,
    insert,
    update,
    remove,
    undo,
    resolveConflict,
  };
}
