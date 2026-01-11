import { useRef, useState, useCallback } from "react";
import { useWorkspace, type PanelType } from "./WorkspaceProvider";
import { Button } from "@/components/ui/button";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";
import { GripVertical, Minus, Maximize2, Minimize2 } from "lucide-react";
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
  const { 
    dragState, 
    startDrag, 
    endDrag, 
    minimizePanel, 
    maximizePanel, 
    restorePanel, 
    isMinimized, 
    isMaximized 
  } = useWorkspace();
  const panelRef = useRef<HTMLDivElement>(null);
  const [isHovering, setIsHovering] = useState(false);
  
  const minimized = isMinimized(panelId);
  const maximized = isMaximized(panelId);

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
        draggable={!minimized && !maximized}
        onDragStart={handleDragStart}
        onDragEnd={handleDragEnd}
        onMouseEnter={() => setIsHovering(true)}
        onMouseLeave={() => setIsHovering(false)}
        className={cn(
          "shrink-0 flex items-center gap-1.5 px-2 py-1.5 border-b border-border/50 bg-card/30 transition-colors",
          !minimized && !maximized && "cursor-grab active:cursor-grabbing",
          isHovering && "bg-muted/30",
          isDragging && "bg-primary/10"
        )}
      >
        {!minimized && !maximized && (
          <GripVertical 
            className={cn(
              "w-3.5 h-3.5 text-muted-foreground/40 transition-colors shrink-0",
              isHovering && "text-muted-foreground/70"
            )} 
          />
        )}
        <div className="flex items-center gap-1.5 flex-1 min-w-0">
          <span className="text-muted-foreground/70">{icon}</span>
          <span className="font-medium text-xs text-muted-foreground truncate">{title}</span>
        </div>
        
        {/* Panel Controls */}
        <div className={cn(
          "flex items-center gap-0.5 transition-opacity",
          isHovering ? "opacity-100" : "opacity-0"
        )}>
          {maximized ? (
            <Tooltip>
              <TooltipTrigger asChild>
                <Button
                  variant="ghost"
                  size="icon"
                  className="h-6 w-6"
                  onClick={(e) => {
                    e.stopPropagation();
                    restorePanel(panelId);
                  }}
                >
                  <Minimize2 className="w-3 h-3" />
                </Button>
              </TooltipTrigger>
              <TooltipContent side="bottom">Restore</TooltipContent>
            </Tooltip>
          ) : (
            <>
              <Tooltip>
                <TooltipTrigger asChild>
                  <Button
                    variant="ghost"
                    size="icon"
                    className="h-6 w-6"
                    onClick={(e) => {
                      e.stopPropagation();
                      minimized ? restorePanel(panelId) : minimizePanel(panelId);
                    }}
                  >
                    <Minus className="w-3 h-3" />
                  </Button>
                </TooltipTrigger>
                <TooltipContent side="bottom">{minimized ? 'Restore' : 'Minimize'}</TooltipContent>
              </Tooltip>
              <Tooltip>
                <TooltipTrigger asChild>
                  <Button
                    variant="ghost"
                    size="icon"
                    className="h-6 w-6"
                    onClick={(e) => {
                      e.stopPropagation();
                      maximizePanel(panelId);
                    }}
                  >
                    <Maximize2 className="w-3 h-3" />
                  </Button>
                </TooltipTrigger>
                <TooltipContent side="bottom">Maximize</TooltipContent>
              </Tooltip>
            </>
          )}
        </div>
      </div>
      
      {/* Panel Content */}
      <div className={cn(
        "flex-1 min-h-0 overflow-hidden transition-all duration-200",
        minimized && "h-0 overflow-hidden"
      )}>
        {!minimized && children}
      </div>
    </div>
  );
}