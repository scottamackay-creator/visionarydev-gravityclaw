import React, { createContext, useContext, useState, useCallback, useEffect, useRef } from "react";

export type PanelType = 'chat' | 'preview' | 'code' | 'editor' | 'components' | 'console' | 'canvas';

export type LayoutPreset = 'default' | 'focused' | 'coder' | 'designer' | 'research';

export interface FreeformPanelState {
  id: PanelType;
  x: number;
  y: number;
  width: number;
  height: number;
  zIndex: number;
  isMinimized: boolean;
  isMaximized: boolean;
  isVisible: boolean;
}

interface DragState {
  isDragging: boolean;
  draggedPanel: PanelType | null;
  snapZone: SnapZone | null;
  shiftHeld: boolean;
}

export type ResizeEdge = 'n' | 's' | 'e' | 'w' | 'ne' | 'nw' | 'se' | 'sw';

export type SnapZone = 'left' | 'right' | 'top' | 'bottom' | 'center' | 'top-left' | 'top-right' | 'bottom-left' | 'bottom-right' | null;

interface FreeformWorkspaceContextType {
  panels: FreeformPanelState[];
  activePreset: LayoutPreset;
  dragState: DragState;
  canvasSize: { width: number; height: number };
  setCanvasSize: (width: number, height: number) => void;
  setPreset: (preset: LayoutPreset) => void;
  movePanel: (id: PanelType, x: number, y: number) => void;
  resizePanel: (id: PanelType, width: number, height: number) => void;
  resizePanelFromEdge: (id: PanelType, deltaX: number, deltaY: number, edge: ResizeEdge, startX: number, startY: number, startWidth: number, startHeight: number) => void;
  bringToFront: (id: PanelType) => void;
  minimizePanel: (id: PanelType) => void;
  maximizePanel: (id: PanelType) => void;
  restorePanel: (id: PanelType) => void;
  closePanel: (id: PanelType) => void;
  openPanel: (id: PanelType) => void;
  togglePanel: (id: PanelType) => void;
  startDrag: (id: PanelType) => void;
  updateSnapZone: (zone: SnapZone) => void;
  updateShiftHeld: (held: boolean) => void;
  endDrag: (shiftHeld?: boolean) => void;
  autoTile: () => void;
  dockPanel: (id: PanelType, zone: SnapZone) => void;
  getVisiblePanels: () => FreeformPanelState[];
  isPanelVisible: (id: PanelType) => boolean;
  resetLayout: () => void;
}

const FreeformWorkspaceContext = createContext<FreeformWorkspaceContextType | null>(null);

const STORAGE_KEY = 'visionarydev-freeform-layout';

// Default panel configurations for each preset
function getDefaultPanels(preset: LayoutPreset, canvasWidth: number, canvasHeight: number): FreeformPanelState[] {
  const padding = 8;
  const availableWidth = canvasWidth - padding * 2;
  const availableHeight = canvasHeight - padding * 2;

  switch (preset) {
    case 'focused':
      return [
        { id: 'preview', x: padding, y: padding, width: availableWidth * 0.7, height: availableHeight, zIndex: 1, isMinimized: false, isMaximized: false, isVisible: true },
        { id: 'chat', x: padding + availableWidth * 0.7 + padding, y: padding, width: availableWidth * 0.3 - padding, height: availableHeight, zIndex: 2, isMinimized: false, isMaximized: false, isVisible: true },
        { id: 'code', x: 100, y: 100, width: 400, height: 300, zIndex: 0, isMinimized: false, isMaximized: false, isVisible: false },
        { id: 'editor', x: 100, y: 100, width: 600, height: 400, zIndex: 0, isMinimized: false, isMaximized: false, isVisible: false },
        { id: 'components', x: 100, y: 100, width: 300, height: 400, zIndex: 0, isMinimized: false, isMaximized: false, isVisible: false },
        { id: 'console', x: 100, y: 100, width: 500, height: 200, zIndex: 0, isMinimized: false, isMaximized: false, isVisible: false },
        { id: 'canvas', x: 100, y: 100, width: 700, height: 500, zIndex: 0, isMinimized: false, isMaximized: false, isVisible: false },
      ];
    case 'coder':
      return [
        { id: 'preview', x: padding, y: padding, width: availableWidth * 0.35, height: availableHeight, zIndex: 1, isMinimized: false, isMaximized: false, isVisible: true },
        { id: 'editor', x: padding + availableWidth * 0.35 + padding, y: padding, width: availableWidth * 0.4 - padding, height: availableHeight, zIndex: 2, isMinimized: false, isMaximized: false, isVisible: true },
        { id: 'chat', x: padding + availableWidth * 0.75 + padding, y: padding, width: availableWidth * 0.25 - padding, height: availableHeight, zIndex: 3, isMinimized: false, isMaximized: false, isVisible: true },
        { id: 'code', x: 100, y: 100, width: 400, height: 300, zIndex: 0, isMinimized: false, isMaximized: false, isVisible: false },
        { id: 'components', x: 100, y: 100, width: 300, height: 400, zIndex: 0, isMinimized: false, isMaximized: false, isVisible: false },
        { id: 'console', x: 100, y: 100, width: 500, height: 200, zIndex: 0, isMinimized: false, isMaximized: false, isVisible: false },
        { id: 'canvas', x: 100, y: 100, width: 700, height: 500, zIndex: 0, isMinimized: false, isMaximized: false, isVisible: false },
      ];
    case 'designer':
      return [
        { id: 'components', x: padding, y: padding, width: availableWidth * 0.2, height: availableHeight, zIndex: 1, isMinimized: false, isMaximized: false, isVisible: true },
        { id: 'preview', x: padding + availableWidth * 0.2 + padding, y: padding, width: availableWidth * 0.5 - padding, height: availableHeight, zIndex: 2, isMinimized: false, isMaximized: false, isVisible: true },
        { id: 'chat', x: padding + availableWidth * 0.7 + padding, y: padding, width: availableWidth * 0.3 - padding, height: availableHeight, zIndex: 3, isMinimized: false, isMaximized: false, isVisible: true },
        { id: 'code', x: 100, y: 100, width: 400, height: 300, zIndex: 0, isMinimized: false, isMaximized: false, isVisible: false },
        { id: 'editor', x: 100, y: 100, width: 600, height: 400, zIndex: 0, isMinimized: false, isMaximized: false, isVisible: false },
        { id: 'console', x: 100, y: 100, width: 500, height: 200, zIndex: 0, isMinimized: false, isMaximized: false, isVisible: false },
        { id: 'canvas', x: 100, y: 100, width: 700, height: 500, zIndex: 0, isMinimized: false, isMaximized: false, isVisible: false },
      ];
    case 'research':
      return [
        { id: 'preview', x: padding, y: padding, width: availableWidth * 0.4, height: availableHeight, zIndex: 1, isMinimized: false, isMaximized: false, isVisible: true },
        { id: 'chat', x: padding + availableWidth * 0.4 + padding, y: padding, width: availableWidth * 0.35 - padding, height: availableHeight, zIndex: 2, isMinimized: false, isMaximized: false, isVisible: true },
        { id: 'code', x: padding + availableWidth * 0.75 + padding, y: padding, width: availableWidth * 0.25 - padding, height: availableHeight, zIndex: 3, isMinimized: false, isMaximized: false, isVisible: true },
        { id: 'editor', x: 100, y: 100, width: 600, height: 400, zIndex: 0, isMinimized: false, isMaximized: false, isVisible: false },
        { id: 'components', x: 100, y: 100, width: 300, height: 400, zIndex: 0, isMinimized: false, isMaximized: false, isVisible: false },
        { id: 'console', x: 100, y: 100, width: 500, height: 200, zIndex: 0, isMinimized: false, isMaximized: false, isVisible: false },
        { id: 'canvas', x: 100, y: 100, width: 700, height: 500, zIndex: 0, isMinimized: false, isMaximized: false, isVisible: false },
      ];
    default: // 'default'
      return [
        { id: 'preview', x: padding, y: padding, width: availableWidth * 0.45, height: availableHeight, zIndex: 1, isMinimized: false, isMaximized: false, isVisible: true },
        { id: 'chat', x: padding + availableWidth * 0.45 + padding, y: padding, width: availableWidth * 0.3 - padding, height: availableHeight, zIndex: 2, isMinimized: false, isMaximized: false, isVisible: true },
        { id: 'code', x: padding + availableWidth * 0.75 + padding, y: padding, width: availableWidth * 0.25 - padding, height: availableHeight, zIndex: 3, isMinimized: false, isMaximized: false, isVisible: true },
        { id: 'editor', x: 100, y: 100, width: 600, height: 400, zIndex: 0, isMinimized: false, isMaximized: false, isVisible: false },
        { id: 'components', x: 100, y: 100, width: 300, height: 400, zIndex: 0, isMinimized: false, isMaximized: false, isVisible: false },
        { id: 'console', x: 100, y: 100, width: 500, height: 200, zIndex: 0, isMinimized: false, isMaximized: false, isVisible: false },
        { id: 'canvas', x: 100, y: 100, width: 700, height: 500, zIndex: 0, isMinimized: false, isMaximized: false, isVisible: false },
      ];
  }
}

export function FreeformWorkspaceProvider({ children }: { children: React.ReactNode }) {
  const [canvasSize, setCanvasSizeState] = useState({ width: 1200, height: 700 });
  const [activePreset, setActivePreset] = useState<LayoutPreset>('default');
  const lastCanvasSizeRef = useRef({ width: 1200, height: 700 });
  
  const [panels, setPanels] = useState<FreeformPanelState[]>(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed.panels) && parsed.panels.length > 0) {
          return parsed.panels;
        }
      }
    } catch (e) {
      console.error('Failed to load workspace layout:', e);
    }
    return getDefaultPanels('default', 1200, 700);
  });

  const [dragState, setDragState] = useState<DragState>({
    isDragging: false,
    draggedPanel: null,
    snapZone: null,
    shiftHeld: false,
  });

  // Persist layout changes
  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify({ panels, activePreset }));
    } catch (e) {
      console.error('Failed to save workspace layout:', e);
    }
  }, [panels, activePreset]);

  // Clamp panels when canvas size changes and auto-tile if layout becomes invalid
  useEffect(() => {
    const padding = 8;
    const minPanelWidth = 200;
    const minPanelHeight = 150;
    const prevWidth = lastCanvasSizeRef.current.width;
    const isShrinking = canvasSize.width < prevWidth;
    
    lastCanvasSizeRef.current = { ...canvasSize };

    setPanels(prev => {
      let needsAutoTile = false;
      
      const clampedPanels = prev.map(panel => {
        if (!panel.isVisible || panel.isMinimized || panel.isMaximized) return panel;
        
        // Clamp width/height to fit canvas
        const maxWidth = Math.max(minPanelWidth, canvasSize.width - padding * 2);
        const maxHeight = Math.max(minPanelHeight, canvasSize.height - padding * 2);
        const newWidth = Math.min(panel.width, maxWidth);
        const newHeight = Math.min(panel.height, maxHeight);
        
        // Clamp x/y to keep panel in bounds
        const maxX = Math.max(padding, canvasSize.width - padding - newWidth);
        const maxY = Math.max(padding, canvasSize.height - padding - newHeight);
        const newX = Math.max(padding, Math.min(panel.x, maxX));
        const newY = Math.max(padding, Math.min(panel.y, maxY));
        
        // Check if panel was out of bounds (would need auto-tile)
        if (isShrinking && (panel.x + panel.width > canvasSize.width || panel.y + panel.height > canvasSize.height)) {
          needsAutoTile = true;
        }
        
        return { ...panel, x: newX, y: newY, width: newWidth, height: newHeight };
      });

      // If shrinking caused panels to go out of bounds, auto-tile for responsive layout
      if (needsAutoTile) {
        const visiblePanels = clampedPanels.filter(p => p.isVisible && !p.isMinimized);
        const count = visiblePanels.length;
        if (count === 0) return clampedPanels;

        const gap = 8;
        const availableWidth = canvasSize.width - padding * 2;
        const availableHeight = canvasSize.height - padding * 2;

        // Responsive column count based on canvas width
        let cols = 1;
        if (canvasSize.width >= 1300 && count >= 3) {
          cols = 3;
        } else if (canvasSize.width >= 900 && count >= 2) {
          cols = 2;
        } else {
          cols = 1;
        }
        
        cols = Math.min(cols, count);
        const rows = Math.ceil(count / cols);

        const cellWidth = (availableWidth - gap * (cols - 1)) / cols;
        const cellHeight = (availableHeight - gap * (rows - 1)) / rows;

        let visibleIndex = 0;
        return clampedPanels.map(p => {
          if (!p.isVisible || p.isMinimized) return p;
          
          const col = visibleIndex % cols;
          const row = Math.floor(visibleIndex / cols);
          const x = padding + col * (cellWidth + gap);
          const y = padding + row * (cellHeight + gap);
          
          visibleIndex++;
          return { ...p, x, y, width: cellWidth, height: cellHeight, isMaximized: false };
        });
      }

      return clampedPanels;
    });
  }, [canvasSize]);

  const setCanvasSize = useCallback((width: number, height: number) => {
    setCanvasSizeState({ width, height });
  }, []);

  const setPreset = useCallback((preset: LayoutPreset) => {
    setActivePreset(preset);
    setPanels(getDefaultPanels(preset, canvasSize.width, canvasSize.height));
  }, [canvasSize]);

  const movePanel = useCallback((id: PanelType, x: number, y: number) => {
    const padding = 8;
    setPanels(prev => prev.map(p => {
      if (p.id !== id) return p;
      // Clamp position to keep panel in bounds
      const maxX = Math.max(padding, canvasSize.width - padding - p.width);
      const maxY = Math.max(padding, canvasSize.height - padding - p.height);
      const clampedX = Math.max(padding, Math.min(x, maxX));
      const clampedY = Math.max(padding, Math.min(y, maxY));
      return { ...p, x: clampedX, y: clampedY };
    }));
  }, [canvasSize]);

  const resizePanel = useCallback((id: PanelType, width: number, height: number) => {
    const padding = 8;
    const minWidth = 200;
    const minHeight = 150;
    setPanels(prev => prev.map(p => {
      if (p.id !== id) return p;
      // Clamp size to fit within canvas
      const maxWidth = canvasSize.width - padding - p.x;
      const maxHeight = canvasSize.height - padding - p.y;
      const clampedWidth = Math.max(minWidth, Math.min(width, maxWidth));
      const clampedHeight = Math.max(minHeight, Math.min(height, maxHeight));
      return { ...p, width: clampedWidth, height: clampedHeight };
    }));
  }, [canvasSize]);

  const resizePanelFromEdge = useCallback((
    id: PanelType,
    deltaX: number,
    deltaY: number,
    edge: ResizeEdge,
    startX: number,
    startY: number,
    startWidth: number,
    startHeight: number
  ) => {
    const padding = 8;
    const minWidth = 200;
    const minHeight = 150;

    setPanels(prev => prev.map(p => {
      if (p.id !== id) return p;

      let newX = startX;
      let newY = startY;
      let newWidth = startWidth;
      let newHeight = startHeight;

      // Handle horizontal resizing
      if (edge.includes('e')) {
        // East: grow right
        newWidth = Math.max(minWidth, startWidth + deltaX);
      }
      if (edge.includes('w')) {
        // West: grow left (move x and adjust width)
        const maxDeltaX = startWidth - minWidth;
        const clampedDeltaX = Math.min(deltaX, maxDeltaX);
        newX = startX + clampedDeltaX;
        newWidth = startWidth - clampedDeltaX;
      }

      // Handle vertical resizing
      if (edge.includes('s')) {
        // South: grow down
        newHeight = Math.max(minHeight, startHeight + deltaY);
      }
      if (edge === 'n' || edge === 'ne' || edge === 'nw') {
        // North: grow up (move y and adjust height)
        const maxDeltaY = startHeight - minHeight;
        const clampedDeltaY = Math.min(deltaY, maxDeltaY);
        newY = startY + clampedDeltaY;
        newHeight = startHeight - clampedDeltaY;
      }

      // Clamp to canvas bounds
      const maxWidth = canvasSize.width - padding - newX;
      const maxHeight = canvasSize.height - padding - newY;
      newWidth = Math.min(newWidth, maxWidth);
      newHeight = Math.min(newHeight, maxHeight);
      newX = Math.max(padding, newX);
      newY = Math.max(padding, newY);

      return { ...p, x: newX, y: newY, width: newWidth, height: newHeight };
    }));
  }, [canvasSize]);

  const bringToFront = useCallback((id: PanelType) => {
    setPanels(prev => {
      const maxZ = Math.max(...prev.map(p => p.zIndex));
      return prev.map(p => 
        p.id === id ? { ...p, zIndex: maxZ + 1 } : p
      );
    });
  }, []);

  const minimizePanel = useCallback((id: PanelType) => {
    setPanels(prev => prev.map(p => 
      p.id === id ? { ...p, isMinimized: true, isMaximized: false } : p
    ));
  }, []);

  const maximizePanel = useCallback((id: PanelType) => {
    setPanels(prev => {
      const maxZ = Math.max(...prev.map(p => p.zIndex));
      return prev.map(p => 
        p.id === id ? { ...p, isMaximized: true, isMinimized: false, zIndex: maxZ + 1 } : p
      );
    });
  }, []);

  const restorePanel = useCallback((id: PanelType) => {
    setPanels(prev => prev.map(p => 
      p.id === id ? { ...p, isMinimized: false, isMaximized: false } : p
    ));
  }, []);

  const closePanel = useCallback((id: PanelType) => {
    setPanels(prev => prev.map(p => 
      p.id === id ? { ...p, isVisible: false } : p
    ));
  }, []);

  const openPanel = useCallback((id: PanelType) => {
    setPanels(prev => {
      const maxZ = Math.max(...prev.map(p => p.zIndex));
      return prev.map(p => 
        p.id === id ? { ...p, isVisible: true, isMinimized: false, zIndex: maxZ + 1 } : p
      );
    });
  }, []);

  const togglePanel = useCallback((id: PanelType) => {
    setPanels(prev => {
      const panel = prev.find(p => p.id === id);
      if (!panel) return prev;
      
      if (panel.isVisible) {
        return prev.map(p => p.id === id ? { ...p, isVisible: false } : p);
      } else {
        const maxZ = Math.max(...prev.map(p => p.zIndex));
        return prev.map(p => p.id === id ? { ...p, isVisible: true, isMinimized: false, zIndex: maxZ + 1 } : p);
      }
    });
  }, []);

  const startDrag = useCallback((id: PanelType) => {
    setDragState({ isDragging: true, draggedPanel: id, snapZone: null, shiftHeld: false });
  }, []);

  const updateSnapZone = useCallback((zone: SnapZone) => {
    setDragState(prev => ({ ...prev, snapZone: zone }));
  }, []);

  const updateShiftHeld = useCallback((held: boolean) => {
    setDragState(prev => ({ ...prev, shiftHeld: held }));
  }, []);

  const endDrag = useCallback((shiftHeld: boolean = false) => {
    const { draggedPanel, snapZone } = dragState;
    
    // Only snap if Shift was held during drag
    if (draggedPanel && snapZone && shiftHeld) {
      dockPanelInternal(draggedPanel, snapZone);
    }
    
    setDragState({ isDragging: false, draggedPanel: null, snapZone: null, shiftHeld: false });
  }, [dragState]);

  const dockPanelInternal = useCallback((id: PanelType, zone: SnapZone) => {
    if (!zone) return;
    
    const padding = 8;
    const availableWidth = canvasSize.width - padding * 2;
    const availableHeight = canvasSize.height - padding * 2;

    let newState: Partial<FreeformPanelState> = {};

    switch (zone) {
      case 'left':
        newState = { x: padding, y: padding, width: availableWidth * 0.5, height: availableHeight };
        break;
      case 'right':
        newState = { x: padding + availableWidth * 0.5 + padding, y: padding, width: availableWidth * 0.5 - padding, height: availableHeight };
        break;
      case 'top':
        newState = { x: padding, y: padding, width: availableWidth, height: availableHeight * 0.5 };
        break;
      case 'bottom':
        newState = { x: padding, y: padding + availableHeight * 0.5 + padding, width: availableWidth, height: availableHeight * 0.5 - padding };
        break;
      case 'top-left':
        newState = { x: padding, y: padding, width: availableWidth * 0.5, height: availableHeight * 0.5 };
        break;
      case 'top-right':
        newState = { x: padding + availableWidth * 0.5 + padding, y: padding, width: availableWidth * 0.5 - padding, height: availableHeight * 0.5 };
        break;
      case 'bottom-left':
        newState = { x: padding, y: padding + availableHeight * 0.5 + padding, width: availableWidth * 0.5, height: availableHeight * 0.5 - padding };
        break;
      case 'bottom-right':
        newState = { x: padding + availableWidth * 0.5 + padding, y: padding + availableHeight * 0.5 + padding, width: availableWidth * 0.5 - padding, height: availableHeight * 0.5 - padding };
        break;
      case 'center':
        autoTileInternal();
        return;
    }

    setPanels(prev => prev.map(p => 
      p.id === id ? { ...p, ...newState, isMaximized: false } : p
    ));
  }, [canvasSize]);

  const dockPanel = useCallback((id: PanelType, zone: SnapZone) => {
    dockPanelInternal(id, zone);
  }, [dockPanelInternal]);

  const autoTileInternal = useCallback(() => {
    setPanels(prev => {
      const visiblePanels = prev.filter(p => p.isVisible && !p.isMinimized);
      const count = visiblePanels.length;
      if (count === 0) return prev;

      const padding = 8;
      const gap = 8;
      const availableWidth = canvasSize.width - padding * 2;
      const availableHeight = canvasSize.height - padding * 2;

      // Responsive column count based on canvas width
      let cols = 1;
      if (canvasSize.width >= 1300 && count >= 3) {
        cols = 3;
      } else if (canvasSize.width >= 900 && count >= 2) {
        cols = 2;
      } else {
        cols = 1;
      }
      
      cols = Math.min(cols, count);
      const rows = Math.ceil(count / cols);

      const cellWidth = (availableWidth - gap * (cols - 1)) / cols;
      const cellHeight = (availableHeight - gap * (rows - 1)) / rows;

      let visibleIndex = 0;
      return prev.map(p => {
        if (!p.isVisible || p.isMinimized) return p;
        
        const col = visibleIndex % cols;
        const row = Math.floor(visibleIndex / cols);
        const x = padding + col * (cellWidth + gap);
        const y = padding + row * (cellHeight + gap);
        
        visibleIndex++;
        return { ...p, x, y, width: cellWidth, height: cellHeight, isMaximized: false };
      });
    });
  }, [canvasSize]);

  const autoTile = useCallback(() => {
    autoTileInternal();
  }, [autoTileInternal]);

  const getVisiblePanels = useCallback(() => {
    return panels.filter(p => p.isVisible);
  }, [panels]);

  const isPanelVisible = useCallback((id: PanelType) => {
    return panels.find(p => p.id === id)?.isVisible ?? false;
  }, [panels]);

  const resetLayout = useCallback(() => {
    setPanels(getDefaultPanels('default', canvasSize.width, canvasSize.height));
    setActivePreset('default');
  }, [canvasSize]);

  return (
    <FreeformWorkspaceContext.Provider
      value={{
        panels,
        activePreset,
        dragState,
        canvasSize,
        setCanvasSize,
        setPreset,
        movePanel,
        resizePanel,
        resizePanelFromEdge,
        bringToFront,
        minimizePanel,
        maximizePanel,
        restorePanel,
        closePanel,
        openPanel,
        togglePanel,
        startDrag,
        updateSnapZone,
        updateShiftHeld,
        endDrag,
        autoTile,
        dockPanel,
        getVisiblePanels,
        isPanelVisible,
        resetLayout,
      }}
    >
      {children}
    </FreeformWorkspaceContext.Provider>
  );
}

export function useFreeformWorkspace() {
  const context = useContext(FreeformWorkspaceContext);
  if (!context) {
    throw new Error('useFreeformWorkspace must be used within a FreeformWorkspaceProvider');
  }
  return context;
}
