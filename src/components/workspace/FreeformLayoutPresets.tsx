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
  Focus, 
  Code, 
  Palette, 
  Search, 
  LayoutGrid,
  RotateCcw,
  Check,
} from "lucide-react";
import { useFreeformWorkspace, type LayoutPreset, type PanelType } from "./FreeformWorkspaceProvider";
import { cn } from "@/lib/utils";

const PRESETS: Array<{ id: LayoutPreset; name: string; icon: typeof Layout; description: string }> = [
  { id: 'default', name: 'Default', icon: Layout, description: 'Preview, Chat, Code' },
  { id: 'focused', name: 'Focused', icon: Focus, description: 'Large preview, compact chat' },
  { id: 'coder', name: 'Coder', icon: Code, description: 'Code-focused with preview' },
  { id: 'designer', name: 'Designer', icon: Palette, description: 'Components + preview' },
  { id: 'research', name: 'Research', icon: Search, description: 'Larger chat for research' },
];

const PANEL_TOGGLES: Array<{ id: PanelType; name: string }> = [
  { id: 'preview', name: 'Preview' },
  { id: 'chat', name: 'Chat' },
  { id: 'code', name: 'Code' },
  { id: 'components', name: 'Components' },
  { id: 'console', name: 'Console' },
];

export function FreeformLayoutPresets() {
  const { activePreset, setPreset, autoTile, resetLayout, togglePanel, isPanelVisible } = useFreeformWorkspace();

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button variant="ghost" size="sm" className="h-8 gap-1.5 text-xs">
          <Layout className="w-3.5 h-3.5" />
          <span className="hidden sm:inline">Layout</span>
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="start" className="w-56 bg-popover">
        {/* Presets */}
        <div className="px-2 py-1.5 text-xs font-medium text-muted-foreground">Presets</div>
        {PRESETS.map((preset) => (
          <DropdownMenuItem
            key={preset.id}
            onClick={() => setPreset(preset.id)}
            className="gap-2"
          >
            <preset.icon className="w-4 h-4" />
            <div className="flex-1 min-w-0">
              <div className="font-medium">{preset.name}</div>
              <div className="text-[10px] text-muted-foreground">{preset.description}</div>
            </div>
            {activePreset === preset.id && <Check className="w-3.5 h-3.5 text-primary" />}
          </DropdownMenuItem>
        ))}
        
        <DropdownMenuSeparator />
        
        {/* Panel Toggles */}
        <div className="px-2 py-1.5 text-xs font-medium text-muted-foreground">Panels</div>
        {PANEL_TOGGLES.map((panel) => (
          <DropdownMenuItem
            key={panel.id}
            onClick={() => togglePanel(panel.id)}
            className="gap-2"
          >
            <div className={cn(
              "w-3 h-3 rounded-sm border",
              isPanelVisible(panel.id) ? "bg-primary border-primary" : "border-muted-foreground"
            )} />
            <span>{panel.name}</span>
            {isPanelVisible(panel.id) && <Check className="w-3.5 h-3.5 ml-auto text-primary" />}
          </DropdownMenuItem>
        ))}
        
        <DropdownMenuSeparator />
        
        {/* Actions */}
        <DropdownMenuItem onClick={autoTile} className="gap-2">
          <LayoutGrid className="w-4 h-4" />
          <span>Auto-tile Panels</span>
        </DropdownMenuItem>
        <DropdownMenuItem onClick={resetLayout} className="gap-2">
          <RotateCcw className="w-4 h-4" />
          <span>Reset Layout</span>
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
