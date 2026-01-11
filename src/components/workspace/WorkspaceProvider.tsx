import React, { createContext, useContext, useState, useCallback, useEffect } from "react";

export type PanelType = 'chat' | 'preview' | 'code' | 'components' | 'console';

export type LayoutPreset = 'default' | 'focused' | 'coder' | 'designer' | 'research';

export interface PanelConfig {
  id: PanelType;
  isVisible: boolean;
  size: number;
  minSize: number;
}

export interface WorkspaceLayout {
  panels: Record<PanelType, PanelConfig>;
  activePreset: LayoutPreset;
}

const DEFAULT_LAYOUTS: Record<LayoutPreset, WorkspaceLayout> = {
  default: {
    activePreset: 'default',
    panels: {
      preview: { id: 'preview', isVisible: true, size: 45, minSize: 25 },
      chat: { id: 'chat', isVisible: true, size: 30, minSize: 20 },
      code: { id: 'code', isVisible: true, size: 25, minSize: 15 },
      components: { id: 'components', isVisible: false, size: 0, minSize: 15 },
      console: { id: 'console', isVisible: false, size: 0, minSize: 10 },
    }
  },
  focused: {
    activePreset: 'focused',
    panels: {
      preview: { id: 'preview', isVisible: true, size: 75, minSize: 25 },
      chat: { id: 'chat', isVisible: true, size: 25, minSize: 20 },
      code: { id: 'code', isVisible: false, size: 0, minSize: 15 },
      components: { id: 'components', isVisible: false, size: 0, minSize: 15 },
      console: { id: 'console', isVisible: false, size: 0, minSize: 10 },
    }
  },
  coder: {
    activePreset: 'coder',
    panels: {
      preview: { id: 'preview', isVisible: true, size: 35, minSize: 25 },
      chat: { id: 'chat', isVisible: true, size: 25, minSize: 20 },
      code: { id: 'code', isVisible: true, size: 40, minSize: 15 },
      components: { id: 'components', isVisible: false, size: 0, minSize: 15 },
      console: { id: 'console', isVisible: false, size: 0, minSize: 10 },
    }
  },
  designer: {
    activePreset: 'designer',
    panels: {
      preview: { id: 'preview', isVisible: true, size: 50, minSize: 25 },
      chat: { id: 'chat', isVisible: true, size: 30, minSize: 20 },
      code: { id: 'code', isVisible: false, size: 0, minSize: 15 },
      components: { id: 'components', isVisible: true, size: 20, minSize: 15 },
      console: { id: 'console', isVisible: false, size: 0, minSize: 10 },
    }
  },
  research: {
    activePreset: 'research',
    panels: {
      preview: { id: 'preview', isVisible: true, size: 40, minSize: 25 },
      chat: { id: 'chat', isVisible: true, size: 35, minSize: 20 },
      code: { id: 'code', isVisible: true, size: 25, minSize: 15 },
      components: { id: 'components', isVisible: false, size: 0, minSize: 15 },
      console: { id: 'console', isVisible: false, size: 0, minSize: 10 },
    }
  }
};

interface WorkspaceContextType {
  layout: WorkspaceLayout;
  activePreset: LayoutPreset;
  setPreset: (preset: LayoutPreset) => void;
  togglePanel: (panelId: PanelType) => void;
  setPanelSize: (panelId: PanelType, size: number) => void;
  isPanelVisible: (panelId: PanelType) => boolean;
  getVisiblePanels: () => PanelConfig[];
  resetLayout: () => void;
}

const WorkspaceContext = createContext<WorkspaceContextType | null>(null);

const STORAGE_KEY = 'visionarydev-workspace-layout';

export function WorkspaceProvider({ children }: { children: React.ReactNode }) {
  const [layout, setLayout] = useState<WorkspaceLayout>(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      if (saved) {
        return JSON.parse(saved);
      }
    } catch (e) {
      console.error('Failed to load workspace layout:', e);
    }
    return DEFAULT_LAYOUTS.default;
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
      
      return { ...prev, panels: newPanels, activePreset: 'default' as LayoutPreset };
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
    return Object.values(layout.panels)
      .filter(p => p.isVisible)
      .sort((a, b) => {
        // Order: components, preview, code, chat, console
        const order: PanelType[] = ['components', 'preview', 'code', 'chat', 'console'];
        return order.indexOf(a.id) - order.indexOf(b.id);
      });
  }, [layout]);

  const resetLayout = useCallback(() => {
    setLayout(DEFAULT_LAYOUTS.default);
  }, []);

  return (
    <WorkspaceContext.Provider 
      value={{
        layout,
        activePreset: layout.activePreset,
        setPreset,
        togglePanel,
        setPanelSize,
        isPanelVisible,
        getVisiblePanels,
        resetLayout,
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
