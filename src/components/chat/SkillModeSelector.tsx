import { GraduationCap, Sprout, Zap, Atom, Star, ChevronDown } from "lucide-react";
import { cn } from "@/lib/utils";
import { useSkillLevel } from "@/hooks/useSkillLevel";
import { SKILL_MODES, type SkillMode } from "@/data/tutorialContent";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Button } from "@/components/ui/button";

interface SkillModeSelectorProps {
  selected: SkillMode;
  onSelect: (mode: SkillMode) => void;
  className?: string;
}

const ICON_MAP = {
  GraduationCap,
  Sprout,
  Zap,
  Atom
};

const COLOR_MAP = {
  emerald: {
    iconClass: "text-emerald-400",
    dotClass: "bg-emerald-400"
  },
  blue: {
    iconClass: "text-blue-400",
    dotClass: "bg-blue-400"
  },
  orange: {
    iconClass: "text-orange-400",
    dotClass: "bg-orange-400"
  },
  purple: {
    iconClass: "text-purple-400",
    dotClass: "bg-purple-400"
  }
};

export function SkillModeSelector({ selected, onSelect, className }: SkillModeSelectorProps) {
  const { recommendedMode, loading } = useSkillLevel();
  const selectedMode = SKILL_MODES[selected];
  const SelectedIcon = ICON_MAP[selectedMode?.icon as keyof typeof ICON_MAP];
  const selectedColors = COLOR_MAP[selectedMode?.color as keyof typeof COLOR_MAP];

  if (loading) {
    return (
      <div className={cn("h-8 w-24 bg-muted/30 animate-pulse rounded-md", className)} />
    );
  }

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button variant="ghost" size="sm" className={cn("gap-2 h-8", className)}>
          {SelectedIcon && <SelectedIcon className={cn("w-4 h-4", selectedColors?.iconClass)} />}
          <span className="text-sm">{selectedMode?.name}</span>
          <ChevronDown className="w-3 h-3 opacity-50" />
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-56">
        {Object.entries(SKILL_MODES).map(([key, mode]) => {
          const Icon = ICON_MAP[mode.icon as keyof typeof ICON_MAP];
          const colors = COLOR_MAP[mode.color as keyof typeof COLOR_MAP];
          const isSelected = selected === key;
          const isRecommended = recommendedMode === key;

          return (
            <DropdownMenuItem
              key={key}
              onClick={() => onSelect(key as SkillMode)}
              className={cn(
                "flex items-center gap-3 cursor-pointer",
                isSelected && "bg-accent"
              )}
            >
              <Icon className={cn("w-4 h-4", colors.iconClass)} />
              <div className="flex-1">
                <div className="flex items-center gap-2">
                  <span className="font-medium">{mode.name}</span>
                  {isRecommended && (
                    <Star className="w-3 h-3 text-yellow-400 fill-yellow-400" />
                  )}
                </div>
                <p className="text-xs text-muted-foreground">{mode.description}</p>
              </div>
              {isSelected && (
                <div className={cn("w-2 h-2 rounded-full", colors.dotClass)} />
              )}
            </DropdownMenuItem>
          );
        })}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}

export type { SkillMode };
