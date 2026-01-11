import { useRef, useState, useCallback } from "react";
import { useWorkspace, type PanelType } from "./WorkspaceProvider";
import { GripVertical } from "lucide-react";
import { cn } from "@/lib/utils";

interface DraggablePanelProps {
  panelId: PanelType;
  title: string;
  icon: React.ReactNode;
  children: React.ReactNode;
  className?: string;
}

export function DraggablePanel({ 
  panelId, 
  title, 
  icon, 
  children, 
  className 
}: DraggablePanelProps) {
  const { dragState, startDrag, endDrag } = useWorkspace();
  const panelRef = useRef<HTMLDivElement>(null);
  const [isHovering, setIsHovering] = useState(false);

  const handleDragStart = useCallback((e: React.DragEvent) => {
    e.dataTransfer.effectAllowed = 'move';
    e.dataTransfer.setData('text/plain', panelId);
    
    // Create a custom drag image
    if (panelRef.current) {
      const rect = panelRef.current.getBoundingClientRect();
      const dragImage = document.createElement('div');
      dragImage.className = 'fixed pointer-events-none z-50 bg-card/90 border border-primary rounded-lg shadow-2xl px-4 py-2 flex items-center gap-2';
      dragImage.innerHTML = `<span class="font-medium text-sm">${title}</span>`;
      dragImage.style.width = `${Math.min(rect.width, 200)}px`;
      document.body.appendChild(dragImage);
      e.dataTransfer.setDragImage(dragImage, 10, 10);
      
      // Remove after a short delay
      setTimeout(() => dragImage.remove(), 0);
    }
    
    startDrag(panelId);
  }, [panelId, startDrag, title]);

  const handleDragEnd = useCallback(() => {
    endDrag();
  }, [endDrag]);

  const isDragging = dragState.isDragging && dragState.draggedPanel === panelId;

  return (
    <div
      ref={panelRef}
      className={cn(
        "h-full flex flex-col overflow-hidden transition-all duration-200",
        isDragging && "opacity-50 scale-[0.98]",
        className
      )}
    >
      {/* Draggable Header */}
      <div
        draggable
        onDragStart={handleDragStart}
        onDragEnd={handleDragEnd}
        onMouseEnter={() => setIsHovering(true)}
        onMouseLeave={() => setIsHovering(false)}
        className={cn(
          "shrink-0 flex items-center gap-2 px-3 py-2 border-b border-border bg-card/50 cursor-grab active:cursor-grabbing transition-colors",
          isHovering && "bg-muted/50",
          isDragging && "bg-primary/10"
        )}
      >
        <GripVertical 
          className={cn(
            "w-4 h-4 text-muted-foreground/50 transition-colors",
            isHovering && "text-muted-foreground"
          )} 
        />
        <div className="flex items-center gap-2 flex-1 min-w-0">
          <span className="text-muted-foreground">{icon}</span>
          <span className="font-medium text-sm truncate">{title}</span>
        </div>
      </div>
      
      {/* Panel Content */}
      <div className="flex-1 min-h-0 overflow-hidden">
        {children}
      </div>
    </div>
  );
}