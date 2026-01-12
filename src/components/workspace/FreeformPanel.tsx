import React, { useState, useCallback, useRef, useEffect } from "react";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Minus, Square, X, Maximize2 } from "lucide-react";
import { useFreeformWorkspace, type PanelType, type ResizeEdge } from "./FreeformWorkspaceProvider";

interface FreeformPanelProps {
  panelId: PanelType;
  title: string;
  icon: React.ReactNode;
  children: React.ReactNode;
}

export function FreeformPanel({ panelId, title, icon, children }: FreeformPanelProps) {
  const {
    panels,
    movePanel,
    resizePanelFromEdge,
    bringToFront,
    minimizePanel,
    maximizePanel,
    restorePanel,
    closePanel,
    startDrag,
    updateShiftHeld,
    endDrag,
  } = useFreeformWorkspace();

  const panelRef = useRef<HTMLDivElement>(null);
  const [resizeEdge, setResizeEdge] = useState<ResizeEdge | null>(null);
  const [isDragging, setIsDragging] = useState(false);
  const [shiftHeld, setShiftHeld] = useState(false);
  const dragStartPos = useRef({ x: 0, y: 0 });
  const panelStartPos = useRef({ x: 0, y: 0 });
  const panelStartSize = useRef({ width: 0, height: 0 });

  const panel = panels.find(p => p.id === panelId);
  if (!panel) return null;

  const { x, y, width, height, zIndex, isMinimized, isMaximized } = panel;

  // Handle mouse down on header for dragging
  const handleDragStart = useCallback((e: React.MouseEvent) => {
    if (isMaximized) return;
    e.preventDefault();
    setIsDragging(true);
    setShiftHeld(e.shiftKey);
    startDrag(panelId);
    updateShiftHeld(e.shiftKey);
    bringToFront(panelId);
    dragStartPos.current = { x: e.clientX, y: e.clientY };
    panelStartPos.current = { x, y };
  }, [panelId, x, y, isMaximized, startDrag, updateShiftHeld, bringToFront]);

  // Handle mouse down on resize edge/corner
  const handleResizeStart = useCallback((e: React.MouseEvent, edge: ResizeEdge) => {
    if (isMaximized) return;
    e.preventDefault();
    e.stopPropagation();
    setResizeEdge(edge);
    bringToFront(panelId);
    dragStartPos.current = { x: e.clientX, y: e.clientY };
    panelStartPos.current = { x, y };
    panelStartSize.current = { width, height };
  }, [panelId, x, y, width, height, isMaximized, bringToFront]);

  // Global mouse move/up handlers
  useEffect(() => {
    if (!isDragging && !resizeEdge) return;

    const handleMouseMove = (e: MouseEvent) => {
      if (isDragging) {
        const deltaX = e.clientX - dragStartPos.current.x;
        const deltaY = e.clientY - dragStartPos.current.y;
        const newX = Math.max(0, panelStartPos.current.x + deltaX);
        const newY = Math.max(0, panelStartPos.current.y + deltaY);
        movePanel(panelId, newX, newY);
        
        // Track shift key state during drag
        if (e.shiftKey !== shiftHeld) {
          setShiftHeld(e.shiftKey);
          updateShiftHeld(e.shiftKey);
        }
      } else if (resizeEdge) {
        const deltaX = e.clientX - dragStartPos.current.x;
        const deltaY = e.clientY - dragStartPos.current.y;
        resizePanelFromEdge(
          panelId,
          deltaX,
          deltaY,
          resizeEdge,
          panelStartPos.current.x,
          panelStartPos.current.y,
          panelStartSize.current.width,
          panelStartSize.current.height
        );
      }
    };

    const handleMouseUp = (e: MouseEvent) => {
      if (isDragging) {
        endDrag(e.shiftKey);
      }
      setIsDragging(false);
      setResizeEdge(null);
      setShiftHeld(false);
    };

    document.addEventListener("mousemove", handleMouseMove);
    document.addEventListener("mouseup", handleMouseUp);

    return () => {
      document.removeEventListener("mousemove", handleMouseMove);
      document.removeEventListener("mouseup", handleMouseUp);
    };
  }, [isDragging, resizeEdge, panelId, movePanel, resizePanelFromEdge, endDrag, shiftHeld, updateShiftHeld]);

  // Handle double-click to toggle maximize
  const handleDoubleClick = useCallback(() => {
    if (isMaximized) {
      restorePanel(panelId);
    } else {
      maximizePanel(panelId);
    }
  }, [panelId, isMaximized, maximizePanel, restorePanel]);

  // Click to bring to front
  const handlePanelClick = useCallback(() => {
    bringToFront(panelId);
  }, [panelId, bringToFront]);

  // Resize handles configuration
  const resizeHandles: { edge: ResizeEdge; className: string; cursor: string }[] = [
    // Edges
    { edge: 'n', className: 'top-0 left-3 right-3 h-2', cursor: 'n-resize' },
    { edge: 's', className: 'bottom-0 left-3 right-3 h-2', cursor: 's-resize' },
    { edge: 'e', className: 'right-0 top-3 bottom-3 w-2', cursor: 'e-resize' },
    { edge: 'w', className: 'left-0 top-3 bottom-3 w-2', cursor: 'w-resize' },
    // Corners
    { edge: 'nw', className: 'top-0 left-0 w-3 h-3', cursor: 'nw-resize' },
    { edge: 'ne', className: 'top-0 right-0 w-3 h-3', cursor: 'ne-resize' },
    { edge: 'sw', className: 'bottom-0 left-0 w-3 h-3', cursor: 'sw-resize' },
    { edge: 'se', className: 'bottom-0 right-0 w-3 h-3', cursor: 'se-resize' },
  ];

  return (
    <div
      ref={panelRef}
      onClick={handlePanelClick}
      className={cn(
        "absolute flex flex-col bg-card border border-border rounded-lg shadow-lg overflow-hidden transition-shadow",
        (isDragging || resizeEdge) && "shadow-2xl ring-2 ring-primary/50",
        isMaximized && "!rounded-none !border-0",
        isMinimized && "!h-auto"
      )}
      style={{
        left: isMaximized ? 0 : x,
        top: isMaximized ? 0 : y,
        width: isMaximized ? "100%" : width,
        height: isMaximized ? "100%" : isMinimized ? "auto" : height,
        zIndex,
        transition: (isDragging || resizeEdge) ? "none" : "box-shadow 0.2s ease",
      }}
    >
      {/* Header - draggable */}
      <div
        onMouseDown={handleDragStart}
        onDoubleClick={handleDoubleClick}
        className={cn(
          "flex items-center justify-between h-9 px-2 bg-muted/50 border-b border-border/50 shrink-0 select-none",
          !isMaximized && "cursor-grab",
          isDragging && "cursor-grabbing"
        )}
      >
        <div className="flex items-center gap-2 min-w-0">
          <span className="text-muted-foreground">{icon}</span>
          <span className="text-sm font-medium truncate">{title}</span>
          {isDragging && shiftHeld && (
            <span className="text-xs text-primary font-medium ml-2">Snap mode</span>
          )}
        </div>

        {/* Window controls */}
        <div className="flex items-center gap-0.5" onMouseDown={e => e.stopPropagation()}>
          <Button
            variant="ghost"
            size="icon"
            className="h-6 w-6 hover:bg-muted"
            onClick={() => minimizePanel(panelId)}
          >
            <Minus className="w-3 h-3" />
          </Button>
          <Button
            variant="ghost"
            size="icon"
            className="h-6 w-6 hover:bg-muted"
            onClick={() => isMaximized ? restorePanel(panelId) : maximizePanel(panelId)}
          >
            {isMaximized ? <Square className="w-3 h-3" /> : <Maximize2 className="w-3 h-3" />}
          </Button>
          <Button
            variant="ghost"
            size="icon"
            className="h-6 w-6 hover:bg-destructive/20 hover:text-destructive"
            onClick={() => closePanel(panelId)}
          >
            <X className="w-3 h-3" />
          </Button>
        </div>
      </div>

      {/* Content */}
      {!isMinimized && (
        <div className="flex-1 min-h-0 min-w-0 overflow-hidden">
          {children}
        </div>
      )}

      {/* 8-direction resize handles */}
      {!isMinimized && !isMaximized && resizeHandles.map(({ edge, className, cursor }) => (
        <div
          key={edge}
          onMouseDown={(e) => handleResizeStart(e, edge)}
          className={cn(
            "absolute opacity-0 hover:opacity-100 transition-opacity z-10",
            className,
            edge.length === 2 ? "bg-primary/20 rounded-sm" : "bg-transparent"
          )}
          style={{ cursor }}
        />
      ))}
    </div>
  );
}