import React, { useState, useCallback, useRef, useEffect } from "react";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Minus, Square, X, Maximize2 } from "lucide-react";
import { useFreeformWorkspace, type PanelType } from "./FreeformWorkspaceProvider";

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
    resizePanel,
    bringToFront,
    minimizePanel,
    maximizePanel,
    restorePanel,
    closePanel,
    startDrag,
    endDrag,
    dragState,
  } = useFreeformWorkspace();

  const panelRef = useRef<HTMLDivElement>(null);
  const [isResizing, setIsResizing] = useState(false);
  const [isDragging, setIsDragging] = useState(false);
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
    startDrag(panelId);
    bringToFront(panelId);
    dragStartPos.current = { x: e.clientX, y: e.clientY };
    panelStartPos.current = { x, y };
  }, [panelId, x, y, isMaximized, startDrag, bringToFront]);

  // Handle mouse down on resize corner
  const handleResizeStart = useCallback((e: React.MouseEvent) => {
    if (isMaximized) return;
    e.preventDefault();
    e.stopPropagation();
    setIsResizing(true);
    bringToFront(panelId);
    dragStartPos.current = { x: e.clientX, y: e.clientY };
    panelStartSize.current = { width, height };
  }, [panelId, width, height, isMaximized, bringToFront]);

  // Global mouse move/up handlers
  useEffect(() => {
    if (!isDragging && !isResizing) return;

    const handleMouseMove = (e: MouseEvent) => {
      if (isDragging) {
        const deltaX = e.clientX - dragStartPos.current.x;
        const deltaY = e.clientY - dragStartPos.current.y;
        const newX = Math.max(0, panelStartPos.current.x + deltaX);
        const newY = Math.max(0, panelStartPos.current.y + deltaY);
        movePanel(panelId, newX, newY);
      } else if (isResizing) {
        const deltaX = e.clientX - dragStartPos.current.x;
        const deltaY = e.clientY - dragStartPos.current.y;
        const newWidth = Math.max(200, panelStartSize.current.width + deltaX);
        const newHeight = Math.max(150, panelStartSize.current.height + deltaY);
        resizePanel(panelId, newWidth, newHeight);
      }
    };

    const handleMouseUp = () => {
      setIsDragging(false);
      setIsResizing(false);
      endDrag();
    };

    document.addEventListener("mousemove", handleMouseMove);
    document.addEventListener("mouseup", handleMouseUp);

    return () => {
      document.removeEventListener("mousemove", handleMouseMove);
      document.removeEventListener("mouseup", handleMouseUp);
    };
  }, [isDragging, isResizing, panelId, movePanel, resizePanel, endDrag]);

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

  return (
    <div
      ref={panelRef}
      onClick={handlePanelClick}
      className={cn(
        "absolute flex flex-col bg-card border border-border rounded-lg shadow-lg overflow-hidden transition-shadow",
        (isDragging || isResizing) && "shadow-2xl ring-2 ring-primary/50",
        isMaximized && "!rounded-none !border-0",
        isMinimized && "!h-auto"
      )}
      style={{
        left: isMaximized ? 0 : x,
        top: isMaximized ? 0 : y,
        width: isMaximized ? "100%" : width,
        height: isMaximized ? "100%" : isMinimized ? "auto" : height,
        zIndex,
        transition: (isDragging || isResizing) ? "none" : "box-shadow 0.2s ease",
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

      {/* Corner resize grip */}
      {!isMinimized && !isMaximized && (
        <div
          onMouseDown={handleResizeStart}
          className="absolute bottom-0 right-0 w-4 h-4 cursor-se-resize group"
        >
          <svg
            viewBox="0 0 16 16"
            className="w-4 h-4 text-muted-foreground/50 group-hover:text-primary transition-colors"
          >
            <path
              d="M14 14L14 8M14 14L8 14M10 14L14 10M14 14L12 14M14 12L14 14"
              stroke="currentColor"
              strokeWidth="1.5"
              strokeLinecap="round"
              fill="none"
            />
          </svg>
        </div>
      )}
    </div>
  );
}
