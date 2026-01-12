import React, { useRef, useEffect, useState } from "react";
import { cn } from "@/lib/utils";
import { useFreeformWorkspace, type SnapZone } from "./FreeformWorkspaceProvider";

interface CanvasWorkspaceProps {
  children: React.ReactNode;
}

export function CanvasWorkspace({ children }: CanvasWorkspaceProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const { setCanvasSize, dragState, updateSnapZone } = useFreeformWorkspace();
  const [activeSnapZone, setActiveSnapZone] = useState<SnapZone>(null);

  // Track canvas size
  useEffect(() => {
    if (!containerRef.current) return;

    const observer = new ResizeObserver((entries) => {
      for (const entry of entries) {
        const { width, height } = entry.contentRect;
        setCanvasSize(width, height);
      }
    });

    observer.observe(containerRef.current);
    
    // Initial size
    const { width, height } = containerRef.current.getBoundingClientRect();
    setCanvasSize(width, height);

    return () => observer.disconnect();
  }, [setCanvasSize]);

  // Detect snap zones during drag - ONLY when Shift is held
  useEffect(() => {
    if (!dragState.isDragging) {
      setActiveSnapZone(null);
      return;
    }

    const handleMouseMove = (e: MouseEvent) => {
      // Only detect snap zones if Shift is held
      if (!e.shiftKey) {
        setActiveSnapZone(null);
        updateSnapZone(null);
        return;
      }

      if (!containerRef.current) return;

      const rect = containerRef.current.getBoundingClientRect();
      const x = e.clientX - rect.left;
      const y = e.clientY - rect.top;
      const width = rect.width;
      const height = rect.height;

      const edgeThreshold = 60;
      const cornerThreshold = 100;

      let zone: SnapZone = null;

      // Check corners first
      if (x < cornerThreshold && y < cornerThreshold) {
        zone = 'top-left';
      } else if (x > width - cornerThreshold && y < cornerThreshold) {
        zone = 'top-right';
      } else if (x < cornerThreshold && y > height - cornerThreshold) {
        zone = 'bottom-left';
      } else if (x > width - cornerThreshold && y > height - cornerThreshold) {
        zone = 'bottom-right';
      }
      // Then check edges
      else if (x < edgeThreshold) {
        zone = 'left';
      } else if (x > width - edgeThreshold) {
        zone = 'right';
      } else if (y < edgeThreshold) {
        zone = 'top';
      } else if (y > height - edgeThreshold) {
        zone = 'bottom';
      }
      // Center zone for auto-tile
      else if (x > width * 0.35 && x < width * 0.65 && y > height * 0.35 && y < height * 0.65) {
        zone = 'center';
      }

      setActiveSnapZone(zone);
      updateSnapZone(zone);
    };

    document.addEventListener('mousemove', handleMouseMove);
    return () => document.removeEventListener('mousemove', handleMouseMove);
  }, [dragState.isDragging, updateSnapZone]);

  // Only show snap zones when dragging AND Shift is held
  const showSnapZones = dragState.isDragging && dragState.shiftHeld;

  return (
    <div
      ref={containerRef}
      className="relative flex-1 min-h-0 min-w-0 overflow-hidden bg-muted/20"
    >
      {/* Shift hint during drag */}
      {dragState.isDragging && !dragState.shiftHeld && (
        <div className="absolute top-2 left-1/2 -translate-x-1/2 z-50 pointer-events-none">
          <div className="bg-muted/80 backdrop-blur-sm text-muted-foreground text-xs px-3 py-1.5 rounded-full border border-border/50">
            Hold <kbd className="bg-background px-1.5 py-0.5 rounded text-foreground font-mono mx-1">Shift</kbd> to snap to edges
          </div>
        </div>
      )}

      {/* Snap zone indicators - only visible during drag with Shift held */}
      {showSnapZones && (
        <>
          {/* Left zone */}
          <div
            className={cn(
              "absolute left-0 top-0 w-16 h-full z-50 pointer-events-none transition-all duration-150",
              activeSnapZone === 'left' && "bg-primary/20 border-r-2 border-primary"
            )}
          />
          {/* Right zone */}
          <div
            className={cn(
              "absolute right-0 top-0 w-16 h-full z-50 pointer-events-none transition-all duration-150",
              activeSnapZone === 'right' && "bg-primary/20 border-l-2 border-primary"
            )}
          />
          {/* Top zone */}
          <div
            className={cn(
              "absolute left-0 top-0 w-full h-16 z-50 pointer-events-none transition-all duration-150",
              activeSnapZone === 'top' && "bg-primary/20 border-b-2 border-primary"
            )}
          />
          {/* Bottom zone */}
          <div
            className={cn(
              "absolute left-0 bottom-0 w-full h-16 z-50 pointer-events-none transition-all duration-150",
              activeSnapZone === 'bottom' && "bg-primary/20 border-t-2 border-primary"
            )}
          />
          
          {/* Corner zones */}
          <div
            className={cn(
              "absolute left-0 top-0 w-24 h-24 z-50 pointer-events-none transition-all duration-150",
              activeSnapZone === 'top-left' && "bg-primary/30 border-r-2 border-b-2 border-primary rounded-br-xl"
            )}
          />
          <div
            className={cn(
              "absolute right-0 top-0 w-24 h-24 z-50 pointer-events-none transition-all duration-150",
              activeSnapZone === 'top-right' && "bg-primary/30 border-l-2 border-b-2 border-primary rounded-bl-xl"
            )}
          />
          <div
            className={cn(
              "absolute left-0 bottom-0 w-24 h-24 z-50 pointer-events-none transition-all duration-150",
              activeSnapZone === 'bottom-left' && "bg-primary/30 border-r-2 border-t-2 border-primary rounded-tr-xl"
            )}
          />
          <div
            className={cn(
              "absolute right-0 bottom-0 w-24 h-24 z-50 pointer-events-none transition-all duration-150",
              activeSnapZone === 'bottom-right' && "bg-primary/30 border-l-2 border-t-2 border-primary rounded-tl-xl"
            )}
          />

          {/* Center auto-tile zone */}
          <div
            className={cn(
              "absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 w-32 h-32 z-50 pointer-events-none transition-all duration-150 rounded-xl flex items-center justify-center",
              activeSnapZone === 'center' && "bg-secondary/30 border-2 border-secondary"
            )}
          >
            {activeSnapZone === 'center' && (
              <span className="text-xs font-medium text-secondary-foreground">Auto-tile</span>
            )}
          </div>
        </>
      )}

      {/* Panel content */}
      {children}
    </div>
  );
}