import { useCallback, useState } from "react";
import { useWorkspace, type PanelType } from "./WorkspaceProvider";
import { cn } from "@/lib/utils";

interface DropZoneProps {
  index: number;
  className?: string;
}

export function DropZone({ index, className }: DropZoneProps) {
  const { dragState, updateDropTarget, reorderPanels, layout, endDrag } = useWorkspace();
  const [isOver, setIsOver] = useState(false);

  const handleDragOver = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    e.dataTransfer.dropEffect = 'move';
    
    if (!isOver) {
      setIsOver(true);
      updateDropTarget(index);
    }
  }, [index, isOver, updateDropTarget]);

  const handleDragLeave = useCallback(() => {
    setIsOver(false);
    updateDropTarget(null);
  }, [updateDropTarget]);

  const handleDrop = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    setIsOver(false);
    
    const panelId = e.dataTransfer.getData('text/plain') as PanelType;
    const visiblePanels = layout.panelOrder.filter(id => layout.panels[id]?.isVisible);
    const fromIndex = visiblePanels.indexOf(panelId);
    
    if (fromIndex !== -1 && fromIndex !== index && fromIndex !== index - 1) {
      // Calculate the actual target index
      const targetIndex = fromIndex < index ? index - 1 : index;
      reorderPanels(fromIndex, targetIndex);
    }
    
    endDrag();
  }, [index, layout, reorderPanels, endDrag]);

  if (!dragState.isDragging) return null;

  const isActive = dragState.dropTargetIndex === index;

  return (
    <div
      onDragOver={handleDragOver}
      onDragLeave={handleDragLeave}
      onDrop={handleDrop}
      className={cn(
        "absolute inset-y-0 w-4 z-50 transition-all duration-200",
        isActive ? "w-2" : "w-4 -mx-2",
        className
      )}
    >
      {/* Snap Guide Line */}
      <div 
        className={cn(
          "absolute inset-y-4 left-1/2 -translate-x-1/2 w-1 rounded-full transition-all duration-200",
          isActive 
            ? "bg-primary shadow-[0_0_12px_rgba(var(--primary),0.5)] scale-y-100" 
            : "bg-muted-foreground/20 scale-y-75"
        )}
      />
      
      {/* Drop Indicator Dots */}
      {isActive && (
        <>
          <div className="absolute top-2 left-1/2 -translate-x-1/2 w-3 h-3 rounded-full bg-primary shadow-lg animate-pulse" />
          <div className="absolute bottom-2 left-1/2 -translate-x-1/2 w-3 h-3 rounded-full bg-primary shadow-lg animate-pulse" />
        </>
      )}
    </div>
  );
}