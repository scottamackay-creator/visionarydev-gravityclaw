import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui/tooltip';
import {
  MessageSquare,
  Code,
  Eye,
  Puzzle,
  Terminal,
  X,
  ChevronLeft,
} from 'lucide-react';
import { cn } from '@/lib/utils';
import { useFreeformWorkspace, type PanelType } from './FreeformWorkspaceProvider';

interface FocusModeBarProps {
  onExitFocusMode: () => void;
}

const PANELS: Array<{ id: PanelType; icon: typeof MessageSquare; label: string }> = [
  { id: 'chat', icon: MessageSquare, label: 'Chat' },
  { id: 'code', icon: Code, label: 'Code' },
  { id: 'preview', icon: Eye, label: 'Preview' },
  { id: 'components', icon: Puzzle, label: 'Components' },
  { id: 'console', icon: Terminal, label: 'Console' },
];

export function FocusModeBar({ onExitFocusMode }: FocusModeBarProps) {
  const { openPanel, isPanelVisible } = useFreeformWorkspace();
  const [expanded, setExpanded] = useState(false);
  
  return (
    <div 
      className={cn(
        "fixed right-0 top-1/2 -translate-y-1/2 z-50",
        "bg-card/90 backdrop-blur-sm border-l border-y border-border",
        "rounded-l-lg shadow-lg transition-all duration-200",
        expanded ? "w-44" : "w-12"
      )}
      onMouseEnter={() => setExpanded(true)}
      onMouseLeave={() => setExpanded(false)}
    >
      <div className="py-2 space-y-1">
        {/* Panel icons */}
        {PANELS.map(panel => {
          const isVisible = isPanelVisible(panel.id);
          return (
            <Tooltip key={panel.id}>
              <TooltipTrigger asChild>
                <button
                  onClick={() => openPanel(panel.id)}
                  className={cn(
                    "w-full flex items-center gap-3 px-3 py-2 transition-colors",
                    "hover:bg-muted/50",
                    isVisible && "text-primary"
                  )}
                >
                  <panel.icon className="w-5 h-5 shrink-0" />
                  {expanded && (
                    <span className="text-sm font-medium truncate">
                      {panel.label}
                    </span>
                  )}
                </button>
              </TooltipTrigger>
              {!expanded && (
                <TooltipContent side="left">
                  {panel.label}
                </TooltipContent>
              )}
            </Tooltip>
          );
        })}
        
        <div className="border-t border-border/50 my-2" />
        
        {/* Exit focus mode */}
        <Tooltip>
          <TooltipTrigger asChild>
            <button
              onClick={onExitFocusMode}
              className="w-full flex items-center gap-3 px-3 py-2 hover:bg-muted/50 text-muted-foreground hover:text-foreground transition-colors"
            >
              <ChevronLeft className="w-5 h-5 shrink-0" />
              {expanded && (
                <span className="text-sm font-medium truncate">
                  Exit Focus
                </span>
              )}
            </button>
          </TooltipTrigger>
          {!expanded && (
            <TooltipContent side="left">
              Exit Focus Mode (Esc)
            </TooltipContent>
          )}
        </Tooltip>
      </div>
    </div>
  );
}
