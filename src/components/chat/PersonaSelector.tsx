import { Shield, Smile, Brain, Lock, Sparkles } from "lucide-react";
import { cn } from "@/lib/utils";
import { useAuth } from "@/contexts/AuthContext";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";

export type Persona = "safe" | "friendly" | "mad";

interface PersonaSelectorProps {
  selected: Persona;
  onSelect: (persona: Persona) => void;
  className?: string;
}

const PERSONA_CONFIG = {
  safe: {
    id: "safe" as const,
    name: "Security Pro",
    description: "Ultra-secure mentor. OWASP compliance, encryption, zero-risk.",
    icon: Shield,
    tier: "free",
    colorClass: "persona-safe",
    bgClass: "bg-ocean-500/20 hover:bg-ocean-500/30 border-ocean-500/50",
    activeClass: "bg-ocean-500/30 border-ocean-400 ring-2 ring-ocean-400/50",
    glowClass: "shadow-[0_0_30px_-5px_hsl(199_89%_55%/0.5)]",
  },
  friendly: {
    id: "friendly" as const,
    name: "Friendly Helper",
    description: "Warm and encouraging. Step-by-step guidance with care.",
    icon: Smile,
    tier: "pro",
    colorClass: "persona-friendly",
    bgClass: "bg-teal-500/20 hover:bg-teal-500/30 border-teal-500/50",
    activeClass: "bg-teal-500/30 border-teal-400 ring-2 ring-teal-400/50",
    glowClass: "shadow-[0_0_30px_-5px_hsl(168_76%_48%/0.5)]",
  },
  mad: {
    id: "mad" as const,
    name: "Mad Scientist",
    description: "Wild visionary. Trendy tech, creative hacks, boundary-pushing.",
    icon: Brain,
    tier: "enterprise",
    colorClass: "persona-mad",
    bgClass: "bg-purple-500/20 hover:bg-purple-500/30 border-purple-500/50",
    activeClass: "bg-purple-500/30 border-purple-400 ring-2 ring-purple-400/50",
    glowClass: "shadow-[0_0_30px_-5px_hsl(280_80%_60%/0.5)]",
  },
};

const TIER_ACCESS: Record<string, Persona[]> = {
  free: ["safe"],
  pro: ["safe", "friendly"],
  enterprise: ["safe", "friendly", "mad"],
};

export function PersonaSelector({ selected, onSelect, className }: PersonaSelectorProps) {
  const { subscriptionTier } = useAuth();
  const allowedPersonas = TIER_ACCESS[subscriptionTier] || TIER_ACCESS.free;

  const handleSelect = (persona: Persona) => {
    if (allowedPersonas.includes(persona)) {
      onSelect(persona);
    }
  };

  return (
    <div className={cn("flex gap-3", className)}>
      {Object.values(PERSONA_CONFIG).map((persona) => {
        const Icon = persona.icon;
        const isSelected = selected === persona.id;
        const isLocked = !allowedPersonas.includes(persona.id);
        const requiredTier = persona.tier === "enterprise" ? "Enterprise" : "Pro";

        return (
          <Tooltip key={persona.id}>
            <TooltipTrigger asChild>
              <button
                onClick={() => handleSelect(persona.id)}
                disabled={isLocked}
                className={cn(
                  "relative flex flex-col items-center gap-2 p-4 rounded-xl border-2 transition-all duration-300",
                  "min-w-[120px] backdrop-blur-sm",
                  isLocked
                    ? "opacity-50 cursor-not-allowed bg-muted/20 border-border"
                    : isSelected
                    ? cn(persona.activeClass, persona.glowClass)
                    : persona.bgClass,
                  !isLocked && !isSelected && "hover:scale-105 cursor-pointer"
                )}
              >
                {/* Lock overlay for premium personas */}
                {isLocked && (
                  <div className="absolute inset-0 flex items-center justify-center bg-background/50 rounded-xl">
                    <div className="flex flex-col items-center gap-1">
                      <Lock className="w-5 h-5 text-muted-foreground" />
                      <span className="text-xs text-muted-foreground font-medium">
                        {requiredTier}
                      </span>
                    </div>
                  </div>
                )}

                {/* Icon */}
                <div className={cn(
                  "p-2 rounded-lg",
                  isSelected && "animate-pulse"
                )}>
                  <Icon className={cn(
                    "w-8 h-8",
                    persona.id === "safe" && "text-ocean-400",
                    persona.id === "friendly" && "text-teal-400",
                    persona.id === "mad" && "text-purple-400"
                  )} />
                </div>

                {/* Name */}
                <span className="text-sm font-semibold text-foreground">
                  {persona.name}
                </span>

                {/* Active indicator */}
                {isSelected && (
                  <Sparkles className="absolute -top-2 -right-2 w-5 h-5 text-primary animate-pulse" />
                )}
              </button>
            </TooltipTrigger>
            <TooltipContent side="bottom" className="max-w-[200px]">
              <p className="text-sm">{persona.description}</p>
              {isLocked && (
                <p className="text-xs text-muted-foreground mt-1">
                  Upgrade to {requiredTier} to unlock
                </p>
              )}
            </TooltipContent>
          </Tooltip>
        );
      })}
    </div>
  );
}
