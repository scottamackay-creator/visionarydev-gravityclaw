import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
  DropdownMenuSeparator,
} from "@/components/ui/dropdown-menu";
import { 
  Layout, 
  MessageSquare, 
  Monitor, 
  Code, 
  Rocket, 
  Grid3X3,
  RotateCcw,
  ChevronDown 
} from "lucide-react";
import { useControlRoomWorkspace, type ControlRoomLayoutPreset } from "./ControlRoomWorkspaceProvider";
import { cn } from "@/lib/utils";

const PRESETS: { id: ControlRoomLayoutPreset; label: string; icon: React.ReactNode; description: string }[] = [
  { id: 'balanced', label: 'Balanced', icon: <Layout className="h-4 w-4" />, description: 'Navigator, chat, and preview' },
  { id: 'chat-focus', label: 'Chat Focus', icon: <MessageSquare className="h-4 w-4" />, description: 'Large chat, smaller preview' },
  { id: 'preview-focus', label: 'Preview Focus', icon: <Monitor className="h-4 w-4" />, description: 'Large preview, compact chat' },
  { id: 'code-review', label: 'Code Review', icon: <Code className="h-4 w-4" />, description: 'Code diff and preview side by side' },
  { id: 'deployment', label: 'Deployment', icon: <Rocket className="h-4 w-4" />, description: 'Deploy controls and logs visible' },
];

export function ControlRoomLayoutPresets() {
  const { activePreset, setPreset, autoTile, resetLayout } = useControlRoomWorkspace();

  const currentPreset = PRESETS.find(p => p.id === activePreset) || PRESETS[0];

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button variant="ghost" size="sm" className="gap-2 h-8 text-xs">
          {currentPreset.icon}
          <span className="hidden sm:inline">{currentPreset.label}</span>
          <ChevronDown className="h-3 w-3 opacity-50" />
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="start" className="w-56 bg-popover">
        {PRESETS.map((preset) => (
          <DropdownMenuItem
            key={preset.id}
            onClick={() => setPreset(preset.id)}
            className={cn(
              "flex items-start gap-3 py-2",
              activePreset === preset.id && "bg-accent"
            )}
          >
            <div className="mt-0.5 text-muted-foreground">{preset.icon}</div>
            <div className="flex-1">
              <div className="font-medium text-sm">{preset.label}</div>
              <div className="text-xs text-muted-foreground">{preset.description}</div>
            </div>
          </DropdownMenuItem>
        ))}
        <DropdownMenuSeparator />
        <DropdownMenuItem onClick={autoTile} className="gap-2">
          <Grid3X3 className="h-4 w-4" />
          <span>Auto-tile panels</span>
        </DropdownMenuItem>
        <DropdownMenuItem onClick={resetLayout} className="gap-2">
          <RotateCcw className="h-4 w-4" />
          <span>Reset layout</span>
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
