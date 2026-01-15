import { useState, useEffect, useCallback } from 'react';
import { cn } from '@/lib/utils';
import { Button } from '@/components/ui/button';
import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui/tooltip';
import { PanelLeft, ChevronLeft, ChevronRight, FileCode } from 'lucide-react';

interface ControlRoomSidebarProps {
  children: React.ReactNode;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  className?: string;
}

const SIDEBAR_COLLAPSED_WIDTH = 48;
const SIDEBAR_EXPANDED_WIDTH = 256;
const STORAGE_KEY = 'visionarydev-control-room-sidebar';

export function ControlRoomSidebar({
  children,
  open,
  onOpenChange,
  className,
}: ControlRoomSidebarProps) {
  // Keyboard shortcut: Cmd+B / Ctrl+B to toggle
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key === 'b') {
        e.preventDefault();
        onOpenChange(!open);
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [open, onOpenChange]);

  const width = open ? SIDEBAR_EXPANDED_WIDTH : SIDEBAR_COLLAPSED_WIDTH;

  return (
    <aside
      className={cn(
        "shrink-0 h-full border-r border-border/50 bg-card/50 backdrop-blur-sm",
        "flex flex-col transition-all duration-200 ease-in-out",
        className
      )}
      style={{ width }}
    >
      {/* Sidebar Header */}
      <div className="shrink-0 h-10 flex items-center justify-between px-2 border-b border-border/30">
        {open ? (
          <>
            <div className="flex items-center gap-2 px-1">
              <FileCode className="h-3.5 w-3.5 text-muted-foreground" />
              <span className="text-xs font-medium">Components</span>
            </div>
            <Tooltip>
              <TooltipTrigger asChild>
                <Button
                  variant="ghost"
                  size="sm"
                  className="h-6 w-6 p-0"
                  onClick={() => onOpenChange(false)}
                >
                  <ChevronLeft className="h-3.5 w-3.5" />
                </Button>
              </TooltipTrigger>
              <TooltipContent side="right" className="text-xs">
                Collapse sidebar (⌘B)
              </TooltipContent>
            </Tooltip>
          </>
        ) : (
          <Tooltip>
            <TooltipTrigger asChild>
              <Button
                variant="ghost"
                size="sm"
                className="h-6 w-6 p-0 mx-auto"
                onClick={() => onOpenChange(true)}
              >
                <ChevronRight className="h-3.5 w-3.5" />
              </Button>
            </TooltipTrigger>
            <TooltipContent side="right" className="text-xs">
              Expand sidebar (⌘B)
            </TooltipContent>
          </Tooltip>
        )}
      </div>

      {/* Sidebar Content */}
      <div className="flex-1 overflow-hidden">
        {open ? (
          children
        ) : (
          <div className="p-1 space-y-1">
            <Tooltip>
              <TooltipTrigger asChild>
                <Button
                  variant="ghost"
                  size="sm"
                  className="w-full h-8 p-0"
                  onClick={() => onOpenChange(true)}
                >
                  <PanelLeft className="h-4 w-4" />
                </Button>
              </TooltipTrigger>
              <TooltipContent side="right" className="text-xs">
                Open Navigator
              </TooltipContent>
            </Tooltip>
          </div>
        )}
      </div>
    </aside>
  );
}

// Hook for managing sidebar state with persistence
export function useControlRoomSidebar() {
  const [open, setOpen] = useState(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      return saved !== null ? JSON.parse(saved) : true;
    } catch {
      return true;
    }
  });

  const handleOpenChange = useCallback((newOpen: boolean) => {
    setOpen(newOpen);
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(newOpen));
    } catch (e) {
      console.error('Failed to save sidebar state:', e);
    }
  }, []);

  return {
    open,
    setOpen: handleOpenChange,
    width: open ? SIDEBAR_EXPANDED_WIDTH : SIDEBAR_COLLAPSED_WIDTH,
  };
}

export { SIDEBAR_COLLAPSED_WIDTH, SIDEBAR_EXPANDED_WIDTH };
