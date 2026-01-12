import { useEffect, useRef, useCallback, useState } from 'react';
import { useProjectVersions } from './useProjectVersions';
import { toast } from 'sonner';

interface AutoCheckpointConfig {
  projectId?: string;
  intervalMinutes?: number; // Default 15 minutes
  onCheckpointCreated?: (version: any) => void;
}

export interface CheckpointStatus {
  secondsUntilSave: number;
  phase: 'normal' | 'warning' | 'imminent' | 'saving';
  lastSaveTime: Date | null;
  totalSavesToday: number;
  isFlashing: boolean;
}

export function useAutoCheckpoint({
  projectId,
  intervalMinutes = 15,
  onCheckpointCreated
}: AutoCheckpointConfig) {
  const { createVersion, versions, fetchVersions } = useProjectVersions(projectId);
  const [status, setStatus] = useState<CheckpointStatus>({
    secondsUntilSave: intervalMinutes * 60,
    phase: 'normal',
    lastSaveTime: null,
    totalSavesToday: 0,
    isFlashing: false
  });
  
  const countdownRef = useRef<NodeJS.Timeout>();
  const currentHtmlRef = useRef<string>('');
  const currentCssRef = useRef<string>('');
  const currentJsRef = useRef<string>('');
  
  // Count today's saves
  useEffect(() => {
    if (projectId && versions.length === 0) {
      fetchVersions();
    }
  }, [projectId, versions.length, fetchVersions]);

  useEffect(() => {
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const todaysSaves = versions.filter(v => {
      const vDate = new Date(v.created_at);
      return vDate >= today;
    }).length;
    setStatus(prev => ({ ...prev, totalSavesToday: todaysSaves }));
  }, [versions]);
  
  // Update the current content to be saved
  const updateContent = useCallback((html: string, css?: string, js?: string) => {
    currentHtmlRef.current = html;
    if (css) currentCssRef.current = css;
    if (js) currentJsRef.current = js;
  }, []);
  
  // Create checkpoint before AI changes (event-based)
  const createBeforeChangeCheckpoint = useCallback(async (actionDescription: string): Promise<boolean> => {
    if (!currentHtmlRef.current || !projectId) return false;
    
    setStatus(prev => ({ ...prev, phase: 'saving' }));
    
    try {
      const version = await createVersion({
        projectId,
        versionName: `Before: ${actionDescription.substring(0, 40)}`,
        description: `Auto-saved before ${actionDescription}`,
        htmlContent: currentHtmlRef.current,
        cssContent: currentCssRef.current || undefined,
        jsContent: currentJsRef.current || undefined,
        isAutoSave: true,
        triggerAction: actionDescription
      });
      
      if (version) {
        // Reset timer after any save
        setStatus(prev => ({
          ...prev,
          secondsUntilSave: intervalMinutes * 60,
          phase: 'normal',
          lastSaveTime: new Date(),
          totalSavesToday: prev.totalSavesToday + 1,
          isFlashing: false
        }));
        
        if (onCheckpointCreated) {
          onCheckpointCreated(version);
        }
        
        return true;
      }
    } catch (error) {
      console.error('Checkpoint creation failed:', error);
    }
    
    setStatus(prev => ({ ...prev, phase: 'normal' }));
    return false;
  }, [projectId, createVersion, intervalMinutes, onCheckpointCreated]);
  
  // Periodic auto-save
  const periodicSave = useCallback(async () => {
    if (!currentHtmlRef.current || !projectId) {
      // Reset timer even if we didn't save (nothing to save)
      setStatus(prev => ({
        ...prev,
        secondsUntilSave: intervalMinutes * 60,
        phase: 'normal',
        isFlashing: false
      }));
      return;
    }
    
    setStatus(prev => ({ ...prev, phase: 'saving' }));
    
    const version = await createVersion({
      projectId,
      versionName: `Auto-save ${new Date().toLocaleTimeString()}`,
      description: `Periodic auto-save`,
      htmlContent: currentHtmlRef.current,
      cssContent: currentCssRef.current || undefined,
      jsContent: currentJsRef.current || undefined,
      isAutoSave: true,
      triggerAction: 'periodic'
    });
    
    setStatus(prev => ({
      ...prev,
      secondsUntilSave: intervalMinutes * 60,
      phase: 'normal',
      lastSaveTime: new Date(),
      totalSavesToday: prev.totalSavesToday + 1,
      isFlashing: false
    }));
    
    if (version && onCheckpointCreated) {
      onCheckpointCreated(version);
    }
    
    toast.success('Checkpoint saved', { duration: 2000 });
  }, [projectId, createVersion, intervalMinutes, onCheckpointCreated]);
  
  // Countdown effect
  useEffect(() => {
    if (!projectId) return;
    
    countdownRef.current = setInterval(() => {
      setStatus(prev => {
        const newSeconds = Math.max(0, prev.secondsUntilSave - 1);
        
        let phase: CheckpointStatus['phase'] = 'normal';
        let isFlashing = false;
        
        if (newSeconds <= 60) {
          phase = 'imminent';       // Last minute - green
          if (newSeconds <= 10) {
            isFlashing = true;      // Last 10 seconds - flash
          }
        } else if (newSeconds <= 4 * 60) {
          phase = 'warning';        // Last 4 minutes - yellow
        }
        
        if (newSeconds === 0) {
          periodicSave();
        }
        
        return { ...prev, secondsUntilSave: newSeconds, phase, isFlashing };
      });
    }, 1000);
    
    return () => {
      if (countdownRef.current) clearInterval(countdownRef.current);
    };
  }, [projectId, periodicSave]);
  
  // Get recent checkpoints for display
  const recentCheckpoints = versions.slice(0, 5).map(v => ({
    id: v.id,
    name: v.version_name,
    createdAt: new Date(v.created_at),
    isAutoSave: v.is_auto_save
  }));
  
  return {
    status,
    updateContent,
    createBeforeChangeCheckpoint,
    triggerManualSave: periodicSave,
    recentCheckpoints
  };
}
