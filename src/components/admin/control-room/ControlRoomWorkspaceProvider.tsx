import React, { createContext, useContext, useState, useCallback, useEffect, useRef } from "react";

export type ControlRoomPanelType = 'chat' | 'preview' | 'navigator' | 'code' | 'deploy' | 'logs';

export type ControlRoomLayoutPreset = 'balanced' | 'chat-focus' | 'preview-focus' | 'code-review' | 'deployment';

export interface ControlRoomPanelState {
  id: ControlRoomPanelType;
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
  draggedPanel: ControlRoomPanelType | null;
  snapZone: SnapZone | null;
  shiftHeld: boolean;
}

export type ResizeEdge = 'n' | 's' | 'e' | 'w' | 'ne' | 'nw' | 'se' | 'sw';

export type SnapZone = 'left' | 'right' | 'top' | 'bottom' | 'center' | 'top-left' | 'top-right' | 'bottom-left' | 'bottom-right' | null;

interface ControlRoomWorkspaceContextType {
  panels: ControlRoomPanelState[];
  panelsMap: Record<ControlRoomPanelType, { visible: boolean; minimized: boolean; maximized: boolean }>;
  activePreset: ControlRoomLayoutPreset;
  dragState: DragState;
  canvasSize: { width: number; height: number };
  setCanvasSize: (width: number, height: number) => void;
  setPreset: (preset: ControlRoomLayoutPreset) => void;
  movePanel: (id: ControlRoomPanelType, x: number, y: number) => void;
  resizePanel: (id: ControlRoomPanelType, width: number, height: number) => void;
  resizePanelFromEdge: (id: ControlRoomPanelType, deltaX: number, deltaY: number, edge: ResizeEdge, startX: number, startY: number, startWidth: number, startHeight: number) => void;
  bringToFront: (id: ControlRoomPanelType) => void;
  minimizePanel: (id: ControlRoomPanelType) => void;
  maximizePanel: (id: ControlRoomPanelType) => void;
  restorePanel: (id: ControlRoomPanelType) => void;
  closePanel: (id: ControlRoomPanelType) => void;
  openPanel: (id: ControlRoomPanelType) => void;
  togglePanel: (id: ControlRoomPanelType) => void;
  startDrag: (id: ControlRoomPanelType) => void;
  updateSnapZone: (zone: SnapZone) => void;
  updateShiftHeld: (held: boolean) => void;
  endDrag: (shiftHeld?: boolean) => void;
  autoTile: () => void;
  dockPanel: (id: ControlRoomPanelType, zone: SnapZone) => void;
  getVisiblePanels: () => ControlRoomPanelState[];
  getPanel: (id: ControlRoomPanelType) => ControlRoomPanelState | undefined;
  isPanelVisible: (id: ControlRoomPanelType) => boolean;
  resetLayout: () => void;
}

const ControlRoomWorkspaceContext = createContext<ControlRoomWorkspaceContextType | null>(null);

const STORAGE_KEY = 'visionarydev-control-room-layout';

function getDefaultPanels(preset: ControlRoomLayoutPreset, canvasWidth: number, canvasHeight: number): ControlRoomPanelState[] {
  const padding = 8;
  const availableWidth = canvasWidth - padding * 2;
  const availableHeight = canvasHeight - padding * 2;

  switch (preset) {
    case 'chat-focus':
      return [
        { id: 'navigator', x: padding, y: padding, width: availableWidth * 0.15, height: availableHeight, zIndex: 1, isMinimized: false, isMaximized: false, isVisible: true },
        { id: 'chat', x: padding + availableWidth * 0.15 + padding, y: padding, width: availableWidth * 0.45 - padding, height: availableHeight, zIndex: 3, isMinimized: false, isMaximized: false, isVisible: true },
        { id: 'preview', x: padding + availableWidth * 0.6 + padding, y: padding, width: availableWidth * 0.4 - padding, height: availableHeight, zIndex: 2, isMinimized: false, isMaximized: false, isVisible: true },
        { id: 'code', x: 100, y: 100, width: 400, height: 300, zIndex: 0, isMinimized: false, isMaximized: false, isVisible: false },
        { id: 'deploy', x: 100, y: 100, width: 350, height: 250, zIndex: 0, isMinimized: false, isMaximized: false, isVisible: false },
        { id: 'logs', x: 100, y: 100, width: 400, height: 200, zIndex: 0, isMinimized: false, isMaximized: false, isVisible: false },
      ];
    case 'preview-focus':
      return [
        { id: 'navigator', x: padding, y: padding, width: availableWidth * 0.12, height: availableHeight, zIndex: 1, isMinimized: false, isMaximized: false, isVisible: true },
        { id: 'preview', x: padding + availableWidth * 0.12 + padding, y: padding, width: availableWidth * 0.58 - padding, height: availableHeight, zIndex: 2, isMinimized: false, isMaximized: false, isVisible: true },
        { id: 'chat', x: padding + availableWidth * 0.7 + padding, y: padding, width: availableWidth * 0.3 - padding, height: availableHeight, zIndex: 3, isMinimized: false, isMaximized: false, isVisible: true },
        { id: 'code', x: 100, y: 100, width: 400, height: 300, zIndex: 0, isMinimized: false, isMaximized: false, isVisible: false },
        { id: 'deploy', x: 100, y: 100, width: 350, height: 250, zIndex: 0, isMinimized: false, isMaximized: false, isVisible: false },
        { id: 'logs', x: 100, y: 100, width: 400, height: 200, zIndex: 0, isMinimized: false, isMaximized: false, isVisible: false },
      ];
    case 'code-review':
      return [
        { id: 'navigator', x: padding, y: padding, width: availableWidth * 0.15, height: availableHeight, zIndex: 1, isMinimized: false, isMaximized: false, isVisible: true },
        { id: 'code', x: padding + availableWidth * 0.15 + padding, y: padding, width: availableWidth * 0.45 - padding, height: availableHeight, zIndex: 2, isMinimized: false, isMaximized: false, isVisible: true },
        { id: 'preview', x: padding + availableWidth * 0.6 + padding, y: padding, width: availableWidth * 0.4 - padding, height: availableHeight * 0.6, zIndex: 3, isMinimized: false, isMaximized: false, isVisible: true },
        { id: 'chat', x: padding + availableWidth * 0.6 + padding, y: padding + availableHeight * 0.6 + padding, width: availableWidth * 0.4 - padding, height: availableHeight * 0.4 - padding, zIndex: 4, isMinimized: false, isMaximized: false, isVisible: true },
        { id: 'deploy', x: 100, y: 100, width: 350, height: 250, zIndex: 0, isMinimized: false, isMaximized: false, isVisible: false },
        { id: 'logs', x: 100, y: 100, width: 400, height: 200, zIndex: 0, isMinimized: false, isMaximized: false, isVisible: false },
      ];
    case 'deployment':
      return [
        { id: 'navigator', x: padding, y: padding, width: availableWidth * 0.15, height: availableHeight, zIndex: 1, isMinimized: false, isMaximized: false, isVisible: true },
        { id: 'preview', x: padding + availableWidth * 0.15 + padding, y: padding, width: availableWidth * 0.45 - padding, height: availableHeight, zIndex: 2, isMinimized: false, isMaximized: false, isVisible: true },
        { id: 'deploy', x: padding + availableWidth * 0.6 + padding, y: padding, width: availableWidth * 0.4 - padding, height: availableHeight * 0.5, zIndex: 3, isMinimized: false, isMaximized: false, isVisible: true },
        { id: 'logs', x: padding + availableWidth * 0.6 + padding, y: padding + availableHeight * 0.5 + padding, width: availableWidth * 0.4 - padding, height: availableHeight * 0.5 - padding, zIndex: 4, isMinimized: false, isMaximized: false, isVisible: true },
        { id: 'chat', x: 100, y: 100, width: 400, height: 300, zIndex: 0, isMinimized: false, isMaximized: false, isVisible: false },
        { id: 'code', x: 100, y: 100, width: 400, height: 300, zIndex: 0, isMinimized: false, isMaximized: false, isVisible: false },
      ];
    default: // 'balanced'
      return [
        { id: 'navigator', x: padding, y: padding, width: availableWidth * 0.15, height: availableHeight, zIndex: 1, isMinimized: false, isMaximized: false, isVisible: true },
        { id: 'chat', x: padding + availableWidth * 0.15 + padding, y: padding, width: availableWidth * 0.35 - padding, height: availableHeight, zIndex: 2, isMinimized: false, isMaximized: false, isVisible: true },
        { id: 'preview', x: padding + availableWidth * 0.5 + padding, y: padding, width: availableWidth * 0.5 - padding, height: availableHeight, zIndex: 3, isMinimized: false, isMaximized: false, isVisible: true },
        { id: 'code', x: 100, y: 100, width: 400, height: 300, zIndex: 0, isMinimized: false, isMaximized: false, isVisible: false },
        { id: 'deploy', x: 100, y: 100, width: 350, height: 250, zIndex: 0, isMinimized: false, isMaximized: false, isVisible: false },
        { id: 'logs', x: 100, y: 100, width: 400, height: 200, zIndex: 0, isMinimized: false, isMaximized: false, isVisible: false },
      ];
  }
}

export function ControlRoomWorkspaceProvider({ children }: { children: React.ReactNode }) {
  const [canvasSize, setCanvasSizeState] = useState({ width: 1200, height: 700 });
  const [activePreset, setActivePreset] = useState<ControlRoomLayoutPreset>('balanced');
  const lastCanvasSizeRef = useRef({ width: 1200, height: 700 });
  
  const [panels, setPanels] = useState<ControlRoomPanelState[]>(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed.panels) && parsed.panels.length > 0) {
          return parsed.panels;
        }
      }
    } catch (e) {
      console.error('Failed to load control room layout:', e);
    }
    return getDefaultPanels('balanced', 1200, 700);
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
      console.error('Failed to save control room layout:', e);
    }
  }, [panels, activePreset]);

  // Clamp panels when canvas size changes
  useEffect(() => {
    const padding = 8;
    const minPanelWidth = 200;
    const minPanelHeight = 150;
    
    lastCanvasSizeRef.current = { ...canvasSize };

    setPanels(prev => {
      return prev.map(panel => {
        if (!panel.isVisible || panel.isMinimized || panel.isMaximized) return panel;
        
        const maxWidth = Math.max(minPanelWidth, canvasSize.width - padding * 2);
        const maxHeight = Math.max(minPanelHeight, canvasSize.height - padding * 2);
        const newWidth = Math.min(panel.width, maxWidth);
        const newHeight = Math.min(panel.height, maxHeight);
        
        const maxX = Math.max(padding, canvasSize.width - padding - newWidth);
        const maxY = Math.max(padding, canvasSize.height - padding - newHeight);
        const newX = Math.max(padding, Math.min(panel.x, maxX));
        const newY = Math.max(padding, Math.min(panel.y, maxY));
        
        return { ...panel, x: newX, y: newY, width: newWidth, height: newHeight };
      });
    });
  }, [canvasSize]);

  const setCanvasSize = useCallback((width: number, height: number) => {
    setCanvasSizeState({ width, height });
  }, []);

  const setPreset = useCallback((preset: ControlRoomLayoutPreset) => {
    setActivePreset(preset);
    setPanels(getDefaultPanels(preset, canvasSize.width, canvasSize.height));
  }, [canvasSize]);

  const movePanel = useCallback((id: ControlRoomPanelType, x: number, y: number) => {
    const padding = 8;
    setPanels(prev => prev.map(p => {
      if (p.id !== id) return p;
      const maxX = Math.max(padding, canvasSize.width - padding - p.width);
      const maxY = Math.max(padding, canvasSize.height - padding - p.height);
      const clampedX = Math.max(padding, Math.min(x, maxX));
      const clampedY = Math.max(padding, Math.min(y, maxY));
      return { ...p, x: clampedX, y: clampedY };
    }));
  }, [canvasSize]);

  const resizePanel = useCallback((id: ControlRoomPanelType, width: number, height: number) => {
    const padding = 8;
    const minWidth = 200;
    const minHeight = 150;
    setPanels(prev => prev.map(p => {
      if (p.id !== id) return p;
      const maxWidth = canvasSize.width - padding - p.x;
      const maxHeight = canvasSize.height - padding - p.y;
      const clampedWidth = Math.max(minWidth, Math.min(width, maxWidth));
      const clampedHeight = Math.max(minHeight, Math.min(height, maxHeight));
      return { ...p, width: clampedWidth, height: clampedHeight };
    }));
  }, [canvasSize]);

  const resizePanelFromEdge = useCallback((
    id: ControlRoomPanelType,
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

      if (edge.includes('e')) {
        newWidth = Math.max(minWidth, startWidth + deltaX);
      }
      if (edge.includes('w')) {
        const maxDeltaX = startWidth - minWidth;
        const clampedDeltaX = Math.min(deltaX, maxDeltaX);
        newX = startX + clampedDeltaX;
        newWidth = startWidth - clampedDeltaX;
      }
      if (edge.includes('s')) {
        newHeight = Math.max(minHeight, startHeight + deltaY);
      }
      if (edge === 'n' || edge === 'ne' || edge === 'nw') {
        const maxDeltaY = startHeight - minHeight;
        const clampedDeltaY = Math.min(deltaY, maxDeltaY);
        newY = startY + clampedDeltaY;
        newHeight = startHeight - clampedDeltaY;
      }

      const maxWidth = canvasSize.width - padding - newX;
      const maxHeight = canvasSize.height - padding - newY;
      newWidth = Math.min(newWidth, maxWidth);
      newHeight = Math.min(newHeight, maxHeight);
      newX = Math.max(padding, newX);
      newY = Math.max(padding, newY);

      return { ...p, x: newX, y: newY, width: newWidth, height: newHeight };
    }));
  }, [canvasSize]);

  const bringToFront = useCallback((id: ControlRoomPanelType) => {
    setPanels(prev => {
      const maxZ = Math.max(...prev.map(p => p.zIndex));
      return prev.map(p => 
        p.id === id ? { ...p, zIndex: maxZ + 1 } : p
      );
    });
  }, []);

  const minimizePanel = useCallback((id: ControlRoomPanelType) => {
    setPanels(prev => prev.map(p => 
      p.id === id ? { ...p, isMinimized: true, isMaximized: false } : p
    ));
  }, []);

  const maximizePanel = useCallback((id: ControlRoomPanelType) => {
    setPanels(prev => {
      const maxZ = Math.max(...prev.map(p => p.zIndex));
      return prev.map(p => 
        p.id === id ? { ...p, isMaximized: true, isMinimized: false, zIndex: maxZ + 1 } : p
      );
    });
  }, []);

  const restorePanel = useCallback((id: ControlRoomPanelType) => {
    setPanels(prev => prev.map(p => 
      p.id === id ? { ...p, isMinimized: false, isMaximized: false } : p
    ));
  }, []);

  const closePanel = useCallback((id: ControlRoomPanelType) => {
    setPanels(prev => prev.map(p => 
      p.id === id ? { ...p, isVisible: false } : p
    ));
  }, []);

  const openPanel = useCallback((id: ControlRoomPanelType) => {
    setPanels(prev => {
      const maxZ = Math.max(...prev.map(p => p.zIndex));
      return prev.map(p => 
        p.id === id ? { ...p, isVisible: true, isMinimized: false, zIndex: maxZ + 1 } : p
      );
    });
  }, []);

  const togglePanel = useCallback((id: ControlRoomPanelType) => {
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

  const startDrag = useCallback((id: ControlRoomPanelType) => {
    setDragState({ isDragging: true, draggedPanel: id, snapZone: null, shiftHeld: false });
  }, []);

  const updateSnapZone = useCallback((zone: SnapZone) => {
    setDragState(prev => ({ ...prev, snapZone: zone }));
  }, []);

  const updateShiftHeld = useCallback((held: boolean) => {
    setDragState(prev => ({ ...prev, shiftHeld: held }));
  }, []);

  const dockPanelInternal = useCallback((id: ControlRoomPanelType, zone: SnapZone) => {
    if (!zone) return;
    
    const padding = 8;
    const availableWidth = canvasSize.width - padding * 2;
    const availableHeight = canvasSize.height - padding * 2;

    let newState: Partial<ControlRoomPanelState> = {};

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

  const endDrag = useCallback((shiftHeld: boolean = false) => {
    const { draggedPanel, snapZone } = dragState;
    
    if (draggedPanel && snapZone && shiftHeld) {
      dockPanelInternal(draggedPanel, snapZone);
    }
    
    setDragState({ isDragging: false, draggedPanel: null, snapZone: null, shiftHeld: false });
  }, [dragState, dockPanelInternal]);

  const dockPanel = useCallback((id: ControlRoomPanelType, zone: SnapZone) => {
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

      let cols = 1;
      if (canvasSize.width >= 1300 && count >= 3) {
        cols = 3;
      } else if (canvasSize.width >= 900 && count >= 2) {
        cols = 2;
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

  const getPanel = useCallback((id: ControlRoomPanelType) => {
    return panels.find(p => p.id === id);
  }, [panels]);

  const isPanelVisible = useCallback((id: ControlRoomPanelType) => {
    return panels.find(p => p.id === id)?.isVisible ?? false;
  }, [panels]);

  const resetLayout = useCallback(() => {
    setPanels(getDefaultPanels('balanced', canvasSize.width, canvasSize.height));
    setActivePreset('balanced');
  }, [canvasSize]);

  // Create a convenience map for accessing panel visibility by id
  const panelsMap = panels.reduce((acc, p) => {
    acc[p.id] = { visible: p.isVisible, minimized: p.isMinimized, maximized: p.isMaximized };
    return acc;
  }, {} as Record<ControlRoomPanelType, { visible: boolean; minimized: boolean; maximized: boolean }>);

  return (
    <ControlRoomWorkspaceContext.Provider
      value={{
        panels,
        panelsMap,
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
        getPanel,
        isPanelVisible,
        resetLayout,
      }}
    >
      {children}
    </ControlRoomWorkspaceContext.Provider>
  );
}

export function useControlRoomWorkspace() {
  const context = useContext(ControlRoomWorkspaceContext);
  if (!context) {
    throw new Error('useControlRoomWorkspace must be used within a ControlRoomWorkspaceProvider');
  }
  return context;
}
