import { Button } from "@/components/ui/button";
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import { useWorkspace, type PanelType } from "./WorkspaceProvider";
import { 
  MessageSquare, 
  Eye, 
  Code, 
  LayoutGrid, 
  Terminal 
} from "lucide-react";
import { cn } from "@/lib/utils";

interface PanelInfo {
  id: PanelType;
  label: string;
  icon: typeof MessageSquare;
  shortcut?: string;
}

const PANELS: PanelInfo[] = [
  { id: 'preview', label: 'Preview', icon: Eye, shortcut: '⌘2' },
  { id: 'chat', label: 'Chat', icon: MessageSquare, shortcut: '⌘1' },
  { id: 'code', label: 'Code', icon: Code, shortcut: '⌘3' },
  { id: 'components', label: 'Components', icon: LayoutGrid },
  { id: 'console', label: 'Console', icon: Terminal },
];

export function PanelToolbar() {
  const { togglePanel, isPanelVisible } = useWorkspace();

  return (
    <div className="flex items-center gap-0.5 bg-muted/50 rounded-lg p-1">
      {PANELS.map((panel) => {
        const isActive = isPanelVisible(panel.id);
        return (
          <Tooltip key={panel.id}>
            <TooltipTrigger asChild>
              <Button
                variant={isActive ? "secondary" : "ghost"}
                size="sm"
                className={cn(
                  "h-8 w-8 p-0",
                  isActive && "bg-primary/20 text-primary"
                )}
                onClick={() => togglePanel(panel.id)}
              >
                <panel.icon className="w-4 h-4" />
              </Button>
            </TooltipTrigger>
            <TooltipContent side="bottom" className="flex items-center gap-2">
              <span>{panel.label}</span>
              {panel.shortcut && (
                <kbd className="text-[10px] bg-muted px-1 py-0.5 rounded">{panel.shortcut}</kbd>
              )}
            </TooltipContent>
          </Tooltip>
        );
      })}
    </div>
  );
}
