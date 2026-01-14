import { useState, useRef, useCallback, useEffect } from 'react';
import { motion, AnimatePresence, useDragControls } from 'framer-motion';
import { Button } from '@/components/ui/button';
import { ScrollArea } from '@/components/ui/scroll-area';
import {
  Undo2,
  Redo2,
  Trash2,
  Copy,
  Layers,
  Grid3x3,
  Lock,
  Unlock,
  Eye,
  EyeOff,
  ChevronUp,
  ChevronDown,
  Smartphone,
  Tablet,
  Monitor,
} from 'lucide-react';
import { cn } from '@/lib/utils';
import { ElementPalette } from './ElementPalette';
import { PropertyEditor } from './PropertyEditor';

export interface CanvasElement {
  id: string;
  type: string;
  content: string;
  styles: Record<string, string>;
  position: { x: number; y: number };
  size: { width: number; height: number };
  locked: boolean;
  visible: boolean;
  children?: string[];
  parentId?: string;
}

interface CanvasEditorProps {
  elements: CanvasElement[];
  onElementsChange: (elements: CanvasElement[]) => void;
  selectedId: string | null;
  onSelectElement: (id: string | null) => void;
  className?: string;
}

type ViewMode = 'mobile' | 'tablet' | 'desktop';

const GRID_SIZE = 8;
const VIEW_SIZES: Record<ViewMode, { width: number; label: string }> = {
  mobile: { width: 375, label: 'Mobile' },
  tablet: { width: 768, label: 'Tablet' },
  desktop: { width: 1280, label: 'Desktop' },
};

export function CanvasEditor({
  elements,
  onElementsChange,
  selectedId,
  onSelectElement,
  className,
}: CanvasEditorProps) {
  const [history, setHistory] = useState<CanvasElement[][]>([elements]);
  const [historyIndex, setHistoryIndex] = useState(0);
  const [showGrid, setShowGrid] = useState(true);
  const [snapToGrid, setSnapToGrid] = useState(true);
  const [viewMode, setViewMode] = useState<ViewMode>('desktop');
  const [showPalette, setShowPalette] = useState(true);
  const [showProperties, setShowProperties] = useState(true);
  const canvasRef = useRef<HTMLDivElement>(null);
  const dragControls = useDragControls();

  const selectedElement = elements.find(el => el.id === selectedId);

  // Add to history
  const addToHistory = useCallback((newElements: CanvasElement[]) => {
    const newHistory = history.slice(0, historyIndex + 1);
    newHistory.push(newElements);
    setHistory(newHistory.slice(-50)); // Keep last 50 states
    setHistoryIndex(newHistory.length - 1);
  }, [history, historyIndex]);

  // Undo
  const handleUndo = useCallback(() => {
    if (historyIndex > 0) {
      setHistoryIndex(prev => prev - 1);
      onElementsChange(history[historyIndex - 1]);
    }
  }, [historyIndex, history, onElementsChange]);

  // Redo
  const handleRedo = useCallback(() => {
    if (historyIndex < history.length - 1) {
      setHistoryIndex(prev => prev + 1);
      onElementsChange(history[historyIndex + 1]);
    }
  }, [historyIndex, history, onElementsChange]);

  // Update element
  const updateElement = useCallback((id: string, updates: Partial<CanvasElement>) => {
    const newElements = elements.map(el =>
      el.id === id ? { ...el, ...updates } : el
    );
    onElementsChange(newElements);
    addToHistory(newElements);
  }, [elements, onElementsChange, addToHistory]);

  // Delete element
  const deleteElement = useCallback((id: string) => {
    const newElements = elements.filter(el => el.id !== id);
    onElementsChange(newElements);
    addToHistory(newElements);
    onSelectElement(null);
  }, [elements, onElementsChange, addToHistory, onSelectElement]);

  // Duplicate element
  const duplicateElement = useCallback((id: string) => {
    const el = elements.find(e => e.id === id);
    if (!el) return;

    const newElement: CanvasElement = {
      ...el,
      id: `${el.type}-${Date.now()}`,
      position: { x: el.position.x + 20, y: el.position.y + 20 },
    };
    const newElements = [...elements, newElement];
    onElementsChange(newElements);
    addToHistory(newElements);
    onSelectElement(newElement.id);
  }, [elements, onElementsChange, addToHistory, onSelectElement]);

  // Move element layer
  const moveLayer = useCallback((id: string, direction: 'up' | 'down') => {
    const index = elements.findIndex(el => el.id === id);
    if (index === -1) return;
    
    const newIndex = direction === 'up' ? index + 1 : index - 1;
    if (newIndex < 0 || newIndex >= elements.length) return;

    const newElements = [...elements];
    [newElements[index], newElements[newIndex]] = [newElements[newIndex], newElements[index]];
    onElementsChange(newElements);
    addToHistory(newElements);
  }, [elements, onElementsChange, addToHistory]);

  // Handle drag end
  const handleDragEnd = useCallback((id: string, info: { point: { x: number; y: number } }) => {
    const canvasRect = canvasRef.current?.getBoundingClientRect();
    if (!canvasRect) return;

    let x = info.point.x - canvasRect.left;
    let y = info.point.y - canvasRect.top;

    if (snapToGrid) {
      x = Math.round(x / GRID_SIZE) * GRID_SIZE;
      y = Math.round(y / GRID_SIZE) * GRID_SIZE;
    }

    updateElement(id, { position: { x, y } });
  }, [snapToGrid, updateElement]);

  // Add new element from palette
  const handleAddElement = useCallback((type: string, content: string) => {
    const newElement: CanvasElement = {
      id: `${type}-${Date.now()}`,
      type,
      content,
      styles: {},
      position: { x: 100, y: 100 },
      size: { width: 200, height: 50 },
      locked: false,
      visible: true,
    };
    const newElements = [...elements, newElement];
    onElementsChange(newElements);
    addToHistory(newElements);
    onSelectElement(newElement.id);
  }, [elements, onElementsChange, addToHistory, onSelectElement]);

  // Keyboard shortcuts
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) return;

      if ((e.metaKey || e.ctrlKey) && e.key === 'z') {
        e.preventDefault();
        if (e.shiftKey) {
          handleRedo();
        } else {
          handleUndo();
        }
      }
      if ((e.metaKey || e.ctrlKey) && e.key === 'd' && selectedId) {
        e.preventDefault();
        duplicateElement(selectedId);
      }
      if ((e.key === 'Delete' || e.key === 'Backspace') && selectedId) {
        deleteElement(selectedId);
      }
      if (e.key === 'Escape') {
        onSelectElement(null);
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [handleUndo, handleRedo, duplicateElement, deleteElement, selectedId, onSelectElement]);

  return (
    <div className={cn("flex h-full bg-muted/30", className)}>
      {/* Element Palette */}
      <AnimatePresence mode="wait">
        {showPalette && (
          <motion.div
            initial={{ width: 0, opacity: 0 }}
            animate={{ width: 240, opacity: 1 }}
            exit={{ width: 0, opacity: 0 }}
            className="border-r border-border bg-card overflow-hidden"
          >
            <ElementPalette onAddElement={handleAddElement} />
          </motion.div>
        )}
      </AnimatePresence>

      {/* Main Canvas Area */}
      <div className="flex-1 flex flex-col min-w-0">
        {/* Toolbar */}
        <div className="flex items-center justify-between px-3 py-2 border-b border-border bg-card">
          <div className="flex items-center gap-1">
            <Button
              variant="ghost"
              size="icon"
              onClick={() => setShowPalette(!showPalette)}
              className="h-8 w-8"
            >
              <Layers className="w-4 h-4" />
            </Button>
            <div className="w-px h-5 bg-border mx-1" />
            <Button
              variant="ghost"
              size="icon"
              onClick={handleUndo}
              disabled={historyIndex <= 0}
              className="h-8 w-8"
            >
              <Undo2 className="w-4 h-4" />
            </Button>
            <Button
              variant="ghost"
              size="icon"
              onClick={handleRedo}
              disabled={historyIndex >= history.length - 1}
              className="h-8 w-8"
            >
              <Redo2 className="w-4 h-4" />
            </Button>
            <div className="w-px h-5 bg-border mx-1" />
            <Button
              variant={showGrid ? 'secondary' : 'ghost'}
              size="icon"
              onClick={() => setShowGrid(!showGrid)}
              className="h-8 w-8"
            >
              <Grid3x3 className="w-4 h-4" />
            </Button>
          </div>

          {/* View Mode */}
          <div className="flex items-center gap-1 bg-muted rounded-md p-0.5">
            {(Object.keys(VIEW_SIZES) as ViewMode[]).map(mode => {
              const Icon = mode === 'mobile' ? Smartphone : mode === 'tablet' ? Tablet : Monitor;
              return (
                <Button
                  key={mode}
                  variant={viewMode === mode ? 'secondary' : 'ghost'}
                  size="icon"
                  onClick={() => setViewMode(mode)}
                  className="h-7 w-7"
                >
                  <Icon className="w-3.5 h-3.5" />
                </Button>
              );
            })}
          </div>

          {/* Element Actions */}
          {selectedElement && (
            <div className="flex items-center gap-1">
              <Button
                variant="ghost"
                size="icon"
                onClick={() => duplicateElement(selectedId!)}
                className="h-8 w-8"
              >
                <Copy className="w-4 h-4" />
              </Button>
              <Button
                variant="ghost"
                size="icon"
                onClick={() => updateElement(selectedId!, { locked: !selectedElement.locked })}
                className="h-8 w-8"
              >
                {selectedElement.locked ? <Lock className="w-4 h-4" /> : <Unlock className="w-4 h-4" />}
              </Button>
              <Button
                variant="ghost"
                size="icon"
                onClick={() => updateElement(selectedId!, { visible: !selectedElement.visible })}
                className="h-8 w-8"
              >
                {selectedElement.visible ? <Eye className="w-4 h-4" /> : <EyeOff className="w-4 h-4" />}
              </Button>
              <Button
                variant="ghost"
                size="icon"
                onClick={() => moveLayer(selectedId!, 'up')}
                className="h-8 w-8"
              >
                <ChevronUp className="w-4 h-4" />
              </Button>
              <Button
                variant="ghost"
                size="icon"
                onClick={() => moveLayer(selectedId!, 'down')}
                className="h-8 w-8"
              >
                <ChevronDown className="w-4 h-4" />
              </Button>
              <Button
                variant="ghost"
                size="icon"
                onClick={() => deleteElement(selectedId!)}
                className="h-8 w-8 text-destructive hover:text-destructive"
              >
                <Trash2 className="w-4 h-4" />
              </Button>
            </div>
          )}

          <Button
            variant="ghost"
            size="icon"
            onClick={() => setShowProperties(!showProperties)}
            className="h-8 w-8"
          >
            <Layers className="w-4 h-4" />
          </Button>
        </div>

        {/* Canvas */}
        <ScrollArea className="flex-1">
          <div className="p-6 flex justify-center">
            <div
              ref={canvasRef}
              className={cn(
                "relative bg-background border border-border rounded-lg shadow-sm transition-all overflow-hidden",
                showGrid && "bg-[linear-gradient(to_right,hsl(var(--border))_1px,transparent_1px),linear-gradient(to_bottom,hsl(var(--border))_1px,transparent_1px)] bg-[size:8px_8px]"
              )}
              style={{
                width: VIEW_SIZES[viewMode].width,
                minHeight: 600,
              }}
              onClick={(e) => {
                if (e.target === e.currentTarget) {
                  onSelectElement(null);
                }
              }}
            >
              <AnimatePresence>
                {elements.filter(el => el.visible).map(element => (
                  <motion.div
                    key={element.id}
                    drag={!element.locked}
                    dragControls={dragControls}
                    dragMomentum={false}
                    onDragEnd={(_, info) => handleDragEnd(element.id, info)}
                    onClick={(e) => {
                      e.stopPropagation();
                      onSelectElement(element.id);
                    }}
                    className={cn(
                      "absolute cursor-move",
                      selectedId === element.id && "ring-2 ring-primary",
                      element.locked && "cursor-not-allowed opacity-70"
                    )}
                    style={{
                      left: element.position.x,
                      top: element.position.y,
                      width: element.size.width,
                      ...element.styles,
                    }}
                    initial={{ opacity: 0, scale: 0.9 }}
                    animate={{ opacity: 1, scale: 1 }}
                    exit={{ opacity: 0, scale: 0.9 }}
                  >
                    <div className="p-2 bg-card border border-border rounded text-sm">
                      {element.content || element.type}
                    </div>
                    
                    {/* Resize handles */}
                    {selectedId === element.id && !element.locked && (
                      <>
                        <div className="absolute -right-1 -bottom-1 w-3 h-3 bg-primary rounded-full cursor-se-resize" />
                        <div className="absolute -left-1 -bottom-1 w-3 h-3 bg-primary rounded-full cursor-sw-resize" />
                        <div className="absolute -right-1 -top-1 w-3 h-3 bg-primary rounded-full cursor-ne-resize" />
                        <div className="absolute -left-1 -top-1 w-3 h-3 bg-primary rounded-full cursor-nw-resize" />
                      </>
                    )}
                  </motion.div>
                ))}
              </AnimatePresence>

              {/* Empty state */}
              {elements.length === 0 && (
                <div className="absolute inset-0 flex items-center justify-center text-muted-foreground">
                  <div className="text-center">
                    <Layers className="w-12 h-12 mx-auto mb-3 opacity-50" />
                    <p className="text-sm">Drag elements from the palette</p>
                    <p className="text-xs mt-1">or click to add them</p>
                  </div>
                </div>
              )}
            </div>
          </div>
        </ScrollArea>
      </div>

      {/* Property Editor */}
      <AnimatePresence mode="wait">
        {showProperties && selectedElement && (
          <motion.div
            initial={{ width: 0, opacity: 0 }}
            animate={{ width: 280, opacity: 1 }}
            exit={{ width: 0, opacity: 0 }}
            className="border-l border-border bg-card overflow-hidden"
          >
            <PropertyEditor
              element={selectedElement}
              onUpdate={(updates) => updateElement(selectedId!, updates)}
            />
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
