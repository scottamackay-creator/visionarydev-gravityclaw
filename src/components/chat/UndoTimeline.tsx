import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import { ScrollArea } from "@/components/ui/scroll-area";
import { 
  Undo2, 
  Redo2, 
  History, 
  Clock, 
  Trash2,
  Check,
  ChevronLeft,
  ChevronRight,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { useCommandHistory } from "@/hooks/useCommandHistory";
import { formatDistanceToNow } from "date-fns";
import type { Json } from "@/integrations/supabase/types";

interface UndoTimelineProps {
  projectId: string;
  onRestore?: (state: Json) => void;
  className?: string;
}

export function UndoTimeline({ projectId, onRestore, className }: UndoTimelineProps) {
  const [isOpen, setIsOpen] = useState(false);
  const { 
    history, 
    currentIndex, 
    loading, 
    loadHistory, 
    undo, 
    redo, 
    canUndo, 
    canRedo,
    clearHistory,
  } = useCommandHistory({ projectId });

  const handleOpen = (open: boolean) => {
    setIsOpen(open);
    if (open && history.length === 0) {
      loadHistory();
    }
  };

  const handleUndo = async () => {
    const state = await undo();
    if (state && onRestore) {
      onRestore(state);
    }
  };

  const handleRedo = async () => {
    const state = await redo();
    if (state && onRestore) {
      onRestore(state);
    }
  };

  const handleJumpTo = async (index: number) => {
    // Calculate steps needed
    if (index === currentIndex) return;
    
    const entry = history[index];
    if (entry?.before_state && onRestore) {
      onRestore(entry.before_state);
    }
  };

  return (
    <TooltipProvider>
      <div className={cn("flex items-center gap-1", className)}>
        {/* Undo button */}
        <Tooltip>
          <TooltipTrigger asChild>
            <Button
              variant="ghost"
              size="icon"
              className="h-8 w-8"
              disabled={!canUndo}
              onClick={handleUndo}
            >
              <Undo2 className="w-4 h-4" />
            </Button>
          </TooltipTrigger>
          <TooltipContent>
            <p>Undo (Ctrl+Z)</p>
          </TooltipContent>
        </Tooltip>

        {/* Redo button */}
        <Tooltip>
          <TooltipTrigger asChild>
            <Button
              variant="ghost"
              size="icon"
              className="h-8 w-8"
              disabled={!canRedo}
              onClick={handleRedo}
            >
              <Redo2 className="w-4 h-4" />
            </Button>
          </TooltipTrigger>
          <TooltipContent>
            <p>Redo (Ctrl+Shift+Z)</p>
          </TooltipContent>
        </Tooltip>

        {/* Timeline popover */}
        <Popover open={isOpen} onOpenChange={handleOpen}>
          <PopoverTrigger asChild>
            <Button
              variant="ghost"
              size="sm"
              className="gap-2 h-8"
            >
              <History className="w-4 h-4" />
              <span className="hidden sm:inline">History</span>
              {history.length > 0 && (
                <Badge variant="secondary" className="h-5 px-1.5 text-xs">
                  {history.length}
                </Badge>
              )}
            </Button>
          </PopoverTrigger>
          <PopoverContent className="w-80 p-0" align="end">
            <div className="p-3 border-b border-border">
              <div className="flex items-center justify-between">
                <h4 className="font-medium flex items-center gap-2">
                  <Clock className="w-4 h-4 text-muted-foreground" />
                  Change History
                </h4>
                {history.length > 0 && (
                  <Button
                    variant="ghost"
                    size="sm"
                    className="h-7 text-xs text-muted-foreground"
                    onClick={clearHistory}
                  >
                    <Trash2 className="w-3 h-3 mr-1" />
                    Clear
                  </Button>
                )}
              </div>
            </div>

            <ScrollArea className="max-h-[300px]">
              {loading ? (
                <div className="p-4 text-center text-sm text-muted-foreground">
                  Loading history...
                </div>
              ) : history.length === 0 ? (
                <div className="p-4 text-center text-sm text-muted-foreground">
                  No history yet. Changes will appear here.
                </div>
              ) : (
                <div className="p-2 space-y-1">
                  {history.map((entry, index) => (
                    <button
                      key={entry.id}
                      onClick={() => handleJumpTo(index)}
                      className={cn(
                        "w-full text-left p-2 rounded-lg transition-colors",
                        "hover:bg-muted/50",
                        index === currentIndex && "bg-primary/10 border border-primary/20",
                        index < currentIndex && "opacity-50"
                      )}
                    >
                      <div className="flex items-start gap-2">
                        <div className={cn(
                          "w-6 h-6 rounded-full flex items-center justify-center shrink-0 text-xs font-medium",
                          index === currentIndex 
                            ? "bg-primary text-primary-foreground" 
                            : "bg-muted text-muted-foreground"
                        )}>
                          {index === currentIndex ? (
                            <Check className="w-3 h-3" />
                          ) : (
                            history.length - index
                          )}
                        </div>
                        <div className="flex-1 min-w-0">
                          <p className="text-sm font-medium truncate">
                            {entry.description || entry.command}
                          </p>
                          <p className="text-xs text-muted-foreground">
                            {formatDistanceToNow(new Date(entry.executed_at), { addSuffix: true })}
                          </p>
                        </div>
                        {index === currentIndex && (
                          <Badge variant="outline" className="shrink-0 text-xs">
                            Current
                          </Badge>
                        )}
                      </div>
                    </button>
                  ))}
                </div>
              )}
            </ScrollArea>

            {/* Visual timeline */}
            {history.length > 1 && (
              <div className="p-3 border-t border-border">
                <div className="flex items-center justify-between mb-2">
                  <Button
                    variant="ghost"
                    size="icon"
                    className="h-6 w-6"
                    disabled={!canUndo}
                    onClick={handleUndo}
                  >
                    <ChevronLeft className="w-4 h-4" />
                  </Button>
                  <div className="flex items-center gap-1">
                    {history.slice(0, 10).map((_, i) => (
                      <button
                        key={i}
                        onClick={() => handleJumpTo(i)}
                        className={cn(
                          "w-2 h-2 rounded-full transition-all",
                          i === currentIndex 
                            ? "w-3 h-3 bg-primary" 
                            : i < currentIndex 
                              ? "bg-muted" 
                              : "bg-muted-foreground/30"
                        )}
                      />
                    ))}
                    {history.length > 10 && (
                      <span className="text-xs text-muted-foreground ml-1">
                        +{history.length - 10}
                      </span>
                    )}
                  </div>
                  <Button
                    variant="ghost"
                    size="icon"
                    className="h-6 w-6"
                    disabled={!canRedo}
                    onClick={handleRedo}
                  >
                    <ChevronRight className="w-4 h-4" />
                  </Button>
                </div>
              </div>
            )}
          </PopoverContent>
        </Popover>
      </div>
    </TooltipProvider>
  );
}
