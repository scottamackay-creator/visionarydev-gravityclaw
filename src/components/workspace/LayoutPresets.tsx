import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { useWorkspace, type LayoutPreset } from "./WorkspaceProvider";
import { 
  Layout, 
  Maximize, 
  Code2, 
  Palette, 
  FlaskConical 
} from "lucide-react";

interface PresetInfo {
  id: LayoutPreset;
  label: string;
  description: string;
  icon: typeof Layout;
}

const PRESETS: PresetInfo[] = [
  { 
    id: 'default', 
    label: 'Default', 
    description: 'Balanced view with all panels',
    icon: Layout 
  },
  { 
    id: 'focused', 
    label: 'Focused', 
    description: 'Maximum preview space',
    icon: Maximize 
  },
  { 
    id: 'coder', 
    label: 'Coder', 
    description: 'Code-heavy layout',
    icon: Code2 
  },
  { 
    id: 'designer', 
    label: 'Designer', 
    description: 'With component library',
    icon: Palette 
  },
  { 
    id: 'research', 
    label: 'Research', 
    description: 'Balanced for research',
    icon: FlaskConical 
  },
];

export function LayoutPresets() {
  const { activePreset, setPreset } = useWorkspace();

  const currentPreset = PRESETS.find(p => p.id === activePreset);
  const CurrentIcon = currentPreset?.icon || Layout;

  return (
    <Select value={activePreset} onValueChange={(value) => setPreset(value as LayoutPreset)}>
      <SelectTrigger className="h-9 w-[140px] gap-2 bg-card/50 border-border/50">
        <CurrentIcon className="w-4 h-4 text-muted-foreground" />
        <SelectValue />
      </SelectTrigger>
      <SelectContent>
        {PRESETS.map((preset) => (
          <SelectItem 
            key={preset.id} 
            value={preset.id}
            className="cursor-pointer"
          >
            <div className="flex items-center gap-2">
              <preset.icon className="w-4 h-4 text-muted-foreground" />
              <div className="flex flex-col">
                <span className="text-sm">{preset.label}</span>
                <span className="text-xs text-muted-foreground">{preset.description}</span>
              </div>
            </div>
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  );
}
