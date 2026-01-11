import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuCheckboxItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { useWorkspace, type PanelType } from "./WorkspaceProvider";
import { 
  Settings, 
  Eye, 
  MessageSquare, 
  Code, 
  Puzzle, 
  Terminal,
  History,
  User,
  RotateCcw,
} from "lucide-react";
import { cn } from "@/lib/utils";

interface SettingsDropdownProps {
  onOpenVersionHistory?: () => void;
  onOpenPreferences?: () => void;
}

const PANEL_OPTIONS: Array<{ id: PanelType; label: string; icon: typeof Eye }> = [
  { id: 'preview', label: 'Preview', icon: Eye },
  { id: 'chat', label: 'Chat', icon: MessageSquare },
  { id: 'code', label: 'Code', icon: Code },
  { id: 'components', label: 'Components', icon: Puzzle },
  { id: 'console', label: 'Console', icon: Terminal },
];

export function SettingsDropdown({ 
  onOpenVersionHistory,
  onOpenPreferences 
}: SettingsDropdownProps) {
  const { togglePanel, isPanelVisible, resetLayout } = useWorkspace();

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button variant="ghost" size="icon" className="h-9 w-9">
          <Settings className="w-4 h-4" />
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-56 bg-popover">
        <DropdownMenuLabel>Panels</DropdownMenuLabel>
        {PANEL_OPTIONS.map((panel) => (
          <DropdownMenuCheckboxItem
            key={panel.id}
            checked={isPanelVisible(panel.id)}
            onCheckedChange={() => togglePanel(panel.id)}
            className="gap-2"
          >
            <panel.icon className="w-4 h-4 text-muted-foreground" />
            {panel.label}
          </DropdownMenuCheckboxItem>
        ))}
        
        <DropdownMenuSeparator />
        
        {onOpenVersionHistory && (
          <DropdownMenuItem onClick={onOpenVersionHistory} className="gap-2">
            <History className="w-4 h-4" />
            Version History
          </DropdownMenuItem>
        )}
        
        {onOpenPreferences && (
          <DropdownMenuItem onClick={onOpenPreferences} className="gap-2">
            <User className="w-4 h-4" />
            Preferences
          </DropdownMenuItem>
        )}
        
        <DropdownMenuSeparator />
        
        <DropdownMenuItem onClick={resetLayout} className="gap-2">
          <RotateCcw className="w-4 h-4" />
          Reset Layout
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
