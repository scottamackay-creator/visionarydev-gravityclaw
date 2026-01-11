import React, { createContext, useContext, useState, useCallback, useEffect } from "react";

export type PanelType = 'chat' | 'preview' | 'code' | 'components' | 'console';

export type LayoutPreset = 'default' | 'focused' | 'coder' | 'designer' | 'research';

export interface PanelConfig {
  id: PanelType;
  isVisible: boolean;
  size: number;
  minSize: number;
  order: number;
}

export interface WorkspaceLayout {
  panels: Record<PanelType, PanelConfig>;
  activePreset: LayoutPreset;
  panelOrder: PanelType[];
  minimizedPanels: PanelType[];
  maximizedPanel: PanelType | null;
}

const DEFAULT_LAYOUTS: Record<LayoutPreset, WorkspaceLayout> = {
  default: {
    activePreset: 'default',
    panelOrder: ['preview', 'chat', 'code'],
    minimizedPanels: [],
    maximizedPanel: null,
    panels: {
      preview: { id: 'preview', isVisible: true, size: 45, minSize: 25, order: 0 },
      chat: { id: 'chat', isVisible: true, size: 30, minSize: 20, order: 1 },
      code: { id: 'code', isVisible: true, size: 25, minSize: 15, order: 2 },
      components: { id: 'components', isVisible: false, size: 0, minSize: 15, order: 3 },
      console: { id: 'console', isVisible: false, size: 0, minSize: 10, order: 4 },
    }
  },
  focused: {
    activePreset: 'focused',
    panelOrder: ['preview', 'chat'],
    minimizedPanels: [],
    maximizedPanel: null,
    panels: {
      preview: { id: 'preview', isVisible: true, size: 75, minSize: 25, order: 0 },
      chat: { id: 'chat', isVisible: true, size: 25, minSize: 20, order: 1 },
      code: { id: 'code', isVisible: false, size: 0, minSize: 15, order: 2 },
      components: { id: 'components', isVisible: false, size: 0, minSize: 15, order: 3 },
      console: { id: 'console', isVisible: false, size: 0, minSize: 10, order: 4 },
    }
  },
  coder: {
    activePreset: 'coder',
    panelOrder: ['preview', 'code', 'chat'],
    minimizedPanels: [],
    maximizedPanel: null,
    panels: {
      preview: { id: 'preview', isVisible: true, size: 35, minSize: 25, order: 0 },
      chat: { id: 'chat', isVisible: true, size: 25, minSize: 20, order: 2 },
      code: { id: 'code', isVisible: true, size: 40, minSize: 15, order: 1 },
      components: { id: 'components', isVisible: false, size: 0, minSize: 15, order: 3 },
      console: { id: 'console', isVisible: false, size: 0, minSize: 10, order: 4 },
    }
  },
  designer: {
    activePreset: 'designer',
    panelOrder: ['components', 'preview', 'chat'],
    minimizedPanels: [],
    maximizedPanel: null,
    panels: {
      preview: { id: 'preview', isVisible: true, size: 50, minSize: 25, order: 1 },
      chat: { id: 'chat', isVisible: true, size: 30, minSize: 20, order: 2 },
      code: { id: 'code', isVisible: false, size: 0, minSize: 15, order: 3 },
      components: { id: 'components', isVisible: true, size: 20, minSize: 15, order: 0 },
      console: { id: 'console', isVisible: false, size: 0, minSize: 10, order: 4 },
    }
  },
  research: {
    activePreset: 'research',
    panelOrder: ['preview', 'chat', 'code'],
    minimizedPanels: [],
    maximizedPanel: null,
    panels: {
      preview: { id: 'preview', isVisible: true, size: 40, minSize: 25, order: 0 },
      chat: { id: 'chat', isVisible: true, size: 35, minSize: 20, order: 1 },
      code: { id: 'code', isVisible: true, size: 25, minSize: 15, order: 2 },
      components: { id: 'components', isVisible: false, size: 0, minSize: 15, order: 3 },
      console: { id: 'console', isVisible: false, size: 0, minSize: 10, order: 4 },
    }
  }
};

interface DragState {
  isDragging: boolean;
  draggedPanel: PanelType | null;
  dropTargetIndex: number | null;
}

interface WorkspaceContextType {
  layout: WorkspaceLayout;
  activePreset: LayoutPreset;
  dragState: DragState;
  setPreset: (preset: LayoutPreset) => void;
  togglePanel: (panelId: PanelType) => void;
  setPanelSize: (panelId: PanelType, size: number) => void;
  isPanelVisible: (panelId: PanelType) => boolean;
  getVisiblePanels: () => PanelConfig[];
  resetLayout: () => void;
  reorderPanels: (fromIndex: number, toIndex: number) => void;
  startDrag: (panelId: PanelType) => void;
  updateDropTarget: (index: number | null) => void;
  endDrag: () => void;
  minimizePanel: (panelId: PanelType) => void;
  maximizePanel: (panelId: PanelType) => void;
  restorePanel: (panelId: PanelType) => void;
  isMinimized: (panelId: PanelType) => boolean;
  isMaximized: (panelId: PanelType) => boolean;
}

const WorkspaceContext = createContext<WorkspaceContextType | null>(null);

const STORAGE_KEY = 'visionarydev-workspace-layout';

export function WorkspaceProvider({ children }: { children: React.ReactNode }) {
  const [layout, setLayout] = useState<WorkspaceLayout>(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      if (saved) {
        const parsed = JSON.parse(saved);
        // Ensure panelOrder exists for backwards compatibility
        if (!parsed.panelOrder) {
          parsed.panelOrder = ['preview', 'chat', 'code'];
        }
        // Ensure minimize/maximize states exist
        if (!parsed.minimizedPanels) {
          parsed.minimizedPanels = [];
        }
        if (parsed.maximizedPanel === undefined) {
          parsed.maximizedPanel = null;
        }
        return parsed;
      }
    } catch (e) {
      console.error('Failed to load workspace layout:', e);
    }
    return DEFAULT_LAYOUTS.default;
  });

  const [dragState, setDragState] = useState<DragState>({
    isDragging: false,
    draggedPanel: null,
    dropTargetIndex: null,
  });

  // Persist layout changes
  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(layout));
    } catch (e) {
      console.error('Failed to save workspace layout:', e);
    }
  }, [layout]);

  const setPreset = useCallback((preset: LayoutPreset) => {
    setLayout(DEFAULT_LAYOUTS[preset]);
  }, []);

  const togglePanel = useCallback((panelId: PanelType) => {
    setLayout(prev => {
      const panel = prev.panels[panelId];
      const isVisible = !panel.isVisible;
      
      // Update panel order
      let newPanelOrder = [...prev.panelOrder];
      if (isVisible && !newPanelOrder.includes(panelId)) {
        newPanelOrder.push(panelId);
      } else if (!isVisible) {
        newPanelOrder = newPanelOrder.filter(id => id !== panelId);
      }
      
      // Calculate new sizes for visible panels
      const visiblePanels = Object.values(prev.panels).filter(
        p => (p.id === panelId ? isVisible : p.isVisible)
      );
      
      if (visiblePanels.length === 0) return prev;
      
      const totalSize = 100;
      const sizePerPanel = totalSize / visiblePanels.length;
      
      const newPanels = { ...prev.panels };
      Object.keys(newPanels).forEach(key => {
        const k = key as PanelType;
        if (k === panelId) {
          newPanels[k] = { ...newPanels[k], isVisible, size: isVisible ? sizePerPanel : 0 };
        } else if (newPanels[k].isVisible) {
          newPanels[k] = { ...newPanels[k], size: sizePerPanel };
        }
      });
      
      // Remove from minimized if hiding
      const newMinimized = isVisible ? prev.minimizedPanels : prev.minimizedPanels.filter(id => id !== panelId);
      
      return { 
        ...prev, 
        panels: newPanels, 
        panelOrder: newPanelOrder, 
        activePreset: 'default' as LayoutPreset,
        minimizedPanels: newMinimized,
        maximizedPanel: prev.maximizedPanel === panelId ? null : prev.maximizedPanel,
      };
    });
  }, []);

  const setPanelSize = useCallback((panelId: PanelType, size: number) => {
    setLayout(prev => ({
      ...prev,
      panels: {
        ...prev.panels,
        [panelId]: { ...prev.panels[panelId], size }
      }
    }));
  }, []);

  const isPanelVisible = useCallback((panelId: PanelType) => {
    return layout.panels[panelId]?.isVisible ?? false;
  }, [layout]);

  const getVisiblePanels = useCallback(() => {
    const visibleIds = layout.panelOrder.filter(id => layout.panels[id]?.isVisible);
    return visibleIds.map(id => layout.panels[id]);
  }, [layout]);

  const resetLayout = useCallback(() => {
    setLayout(DEFAULT_LAYOUTS.default);
  }, []);

  const reorderPanels = useCallback((fromIndex: number, toIndex: number) => {
    if (fromIndex === toIndex) return;
    
    setLayout(prev => {
      const newOrder = [...prev.panelOrder];
      const [removed] = newOrder.splice(fromIndex, 1);
      newOrder.splice(toIndex, 0, removed);
      
      // Update order property in panels
      const newPanels = { ...prev.panels };
      newOrder.forEach((id, index) => {
        if (newPanels[id]) {
          newPanels[id] = { ...newPanels[id], order: index };
        }
      });
      
      return { ...prev, panelOrder: newOrder, panels: newPanels, activePreset: 'default' as LayoutPreset };
    });
  }, []);

  const startDrag = useCallback((panelId: PanelType) => {
    setDragState({ isDragging: true, draggedPanel: panelId, dropTargetIndex: null });
  }, []);

  const updateDropTarget = useCallback((index: number | null) => {
    setDragState(prev => ({ ...prev, dropTargetIndex: index }));
  }, []);

  const endDrag = useCallback(() => {
    setDragState({ isDragging: false, draggedPanel: null, dropTargetIndex: null });
  }, []);

  const minimizePanel = useCallback((panelId: PanelType) => {
    setLayout(prev => ({
      ...prev,
      minimizedPanels: prev.minimizedPanels.includes(panelId) 
        ? prev.minimizedPanels 
        : [...prev.minimizedPanels, panelId],
      maximizedPanel: prev.maximizedPanel === panelId ? null : prev.maximizedPanel,
    }));
  }, []);

  const maximizePanel = useCallback((panelId: PanelType) => {
    setLayout(prev => ({
      ...prev,
      maximizedPanel: panelId,
      minimizedPanels: prev.minimizedPanels.filter(id => id !== panelId),
    }));
  }, []);

  const restorePanel = useCallback((panelId: PanelType) => {
    setLayout(prev => ({
      ...prev,
      minimizedPanels: prev.minimizedPanels.filter(id => id !== panelId),
      maximizedPanel: prev.maximizedPanel === panelId ? null : prev.maximizedPanel,
    }));
  }, []);

  const isMinimized = useCallback((panelId: PanelType) => {
    return layout.minimizedPanels?.includes(panelId) ?? false;
  }, [layout.minimizedPanels]);

  const isMaximized = useCallback((panelId: PanelType) => {
    return layout.maximizedPanel === panelId;
  }, [layout.maximizedPanel]);

  return (
    <WorkspaceContext.Provider 
      value={{
        layout,
        activePreset: layout.activePreset,
        dragState,
        setPreset,
        togglePanel,
        setPanelSize,
        isPanelVisible,
        getVisiblePanels,
        resetLayout,
        reorderPanels,
        startDrag,
        updateDropTarget,
        endDrag,
        minimizePanel,
        maximizePanel,
        restorePanel,
        isMinimized,
        isMaximized,
      }}
    >
      {children}
    </WorkspaceContext.Provider>
  );
}

export function useWorkspace() {
  const context = useContext(WorkspaceContext);
  if (!context) {
    throw new Error('useWorkspace must be used within a WorkspaceProvider');
  }
  return context;
}
