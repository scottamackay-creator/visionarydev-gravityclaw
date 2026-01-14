import { useState, useCallback, useEffect } from 'react';
import { useFreeformWorkspace, type LayoutPreset, type FreeformPanelState } from '@/components/workspace/FreeformWorkspaceProvider';

export function useFocusMode() {
  const workspace = useFreeformWorkspace();
  const [isFocusMode, setIsFocusMode] = useState(false);
  const [savedLayout, setSavedLayout] = useState<FreeformPanelState[] | null>(null);
  const [savedPreset, setSavedPreset] = useState<LayoutPreset>('default');
  
  const enterFocusMode = useCallback(() => {
    // Save current layout before entering focus mode
    setSavedLayout([...workspace.panels]);
    setSavedPreset(workspace.activePreset);
    setIsFocusMode(true);
    
    // Apply focus layout
    const padding = 8;
    const availableWidth = workspace.canvasSize.width - padding * 2;
    const availableHeight = workspace.canvasSize.height - padding * 2;
    
    // Maximize preview, minimize others
    workspace.panels.forEach(panel => {
      if (panel.id === 'preview') {
        workspace.openPanel('preview');
      } else {
        workspace.closePanel(panel.id);
      }
    });
    
    // Position preview to take most of the space
    workspace.movePanel('preview', padding, padding);
    workspace.resizePanel('preview', availableWidth, availableHeight);
  }, [workspace]);
  
  const exitFocusMode = useCallback(() => {
    setIsFocusMode(false);
    
    // Restore saved layout
    if (savedLayout) {
      workspace.setPreset(savedPreset);
    }
    
    setSavedLayout(null);
  }, [workspace, savedLayout, savedPreset]);
  
  const toggleFocusMode = useCallback(() => {
    if (isFocusMode) {
      exitFocusMode();
    } else {
      enterFocusMode();
    }
  }, [isFocusMode, enterFocusMode, exitFocusMode]);
  
  // Keyboard shortcut handler
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      // F11 or Ctrl+Shift+F
      if (e.key === 'F11' || (e.ctrlKey && e.shiftKey && e.key === 'F')) {
        e.preventDefault();
        toggleFocusMode();
      }
      // Escape to exit
      if (e.key === 'Escape' && isFocusMode) {
        exitFocusMode();
      }
    };
    
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [toggleFocusMode, isFocusMode, exitFocusMode]);
  
  return {
    isFocusMode,
    enterFocusMode,
    exitFocusMode,
    toggleFocusMode,
  };
}
