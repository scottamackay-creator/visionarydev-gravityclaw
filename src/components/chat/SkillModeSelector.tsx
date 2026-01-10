import { GraduationCap, Sprout, Zap, Atom, Lock, Sparkles, Check } from "lucide-react";
import { cn } from "@/lib/utils";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";
import { useSkillLevel } from "@/hooks/useSkillLevel";
import { SKILL_MODES, type SkillMode } from "@/data/tutorialContent";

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
    bgClass: "bg-emerald-500/20 hover:bg-emerald-500/30 border-emerald-500/50",
    activeClass: "bg-emerald-500/30 border-emerald-400 ring-2 ring-emerald-400/50",
    iconClass: "text-emerald-400",
    glowClass: "shadow-[0_0_30px_-5px_hsl(160_84%_45%/0.5)]"
  },
  blue: {
    bgClass: "bg-blue-500/20 hover:bg-blue-500/30 border-blue-500/50",
    activeClass: "bg-blue-500/30 border-blue-400 ring-2 ring-blue-400/50",
    iconClass: "text-blue-400",
    glowClass: "shadow-[0_0_30px_-5px_hsl(217_91%_60%/0.5)]"
  },
  orange: {
    bgClass: "bg-orange-500/20 hover:bg-orange-500/30 border-orange-500/50",
    activeClass: "bg-orange-500/30 border-orange-400 ring-2 ring-orange-400/50",
    iconClass: "text-orange-400",
    glowClass: "shadow-[0_0_30px_-5px_hsl(25_95%_53%/0.5)]"
  },
  purple: {
    bgClass: "bg-purple-500/20 hover:bg-purple-500/30 border-purple-500/50",
    activeClass: "bg-purple-500/30 border-purple-400 ring-2 ring-purple-400/50",
    iconClass: "text-purple-400",
    glowClass: "shadow-[0_0_30px_-5px_hsl(280_80%_60%/0.5)]"
  }
};

export function SkillModeSelector({ selected, onSelect, className }: SkillModeSelectorProps) {
  const { isModeUnlocked, loading } = useSkillLevel();

  const handleSelect = (mode: SkillMode) => {
    if (isModeUnlocked(mode)) {
      onSelect(mode);
    }
  };

  if (loading) {
    return (
      <div className={cn("flex gap-2", className)}>
        {Object.keys(SKILL_MODES).map((key) => (
          <div key={key} className="h-10 w-24 bg-muted/30 animate-pulse rounded-lg" />
        ))}
      </div>
    );
  }

  return (
    <div className={cn("flex gap-2", className)}>
      {Object.entries(SKILL_MODES).map(([key, mode]) => {
        const Icon = ICON_MAP[mode.icon as keyof typeof ICON_MAP];
        const colors = COLOR_MAP[mode.color as keyof typeof COLOR_MAP];
        const isSelected = selected === key;
        const isLocked = !isModeUnlocked(key as SkillMode);

        return (
          <Tooltip key={key}>
            <TooltipTrigger asChild>
              <button
                onClick={() => handleSelect(key as SkillMode)}
                disabled={isLocked}
                className={cn(
                  "relative flex items-center gap-2 px-3 py-2 rounded-lg border transition-all duration-300",
                  "text-sm font-medium",
                  isLocked
                    ? "opacity-50 cursor-not-allowed bg-muted/20 border-border"
                    : isSelected
                    ? cn(colors.activeClass, colors.glowClass, "scale-[1.02]")
                    : cn(colors.bgClass, "hover:scale-[1.02]"),
                  !isLocked && "cursor-pointer"
                )}
              >
                {/* Lock indicator for locked modes */}
                {isLocked && (
                  <Lock className="w-3.5 h-3.5 text-muted-foreground absolute -top-1 -right-1 bg-background rounded-full p-0.5" />
                )}

                <Icon className={cn("w-4 h-4", colors.iconClass)} />
                <span className="hidden sm:inline">{mode.name}</span>

                {/* Active check */}
                {isSelected && (
                  <Check className="w-3 h-3 text-current" />
                )}

                {/* Tutorial badge for tutorial mode */}
                {key === 'tutorial' && isSelected && (
                  <Sparkles className="w-3 h-3 text-emerald-300 absolute -top-1 -left-1 animate-pulse" />
                )}
              </button>
            </TooltipTrigger>
            <TooltipContent side="bottom" className="max-w-[220px]">
              <p className="font-medium flex items-center gap-2">
                <Icon className={cn("w-4 h-4", colors.iconClass)} />
                {mode.name}
              </p>
              <p className="text-xs text-muted-foreground mt-1">{mode.description}</p>
              {isLocked && mode.unlockLabel && (
                <p className="text-xs text-amber-400 mt-2 flex items-center gap-1">
                  <Lock className="w-3 h-3" />
                  {mode.unlockLabel}
                </p>
              )}
            </TooltipContent>
          </Tooltip>
        );
      })}
    </div>
  );
}

export type { SkillMode };
