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
    <div className={cn("flex gap-2", className)}>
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
                  "relative flex items-center gap-2 px-3 py-2 rounded-lg border transition-all duration-200",
                  "text-sm font-medium",
                  isLocked
                    ? "opacity-50 cursor-not-allowed bg-muted/20 border-border"
                    : isSelected
                    ? cn(persona.activeClass, "scale-[1.02]")
                    : cn(persona.bgClass, "hover:scale-[1.02]"),
                  !isLocked && "cursor-pointer"
                )}
              >
                {/* Lock indicator for premium */}
                {isLocked && (
                  <Lock className="w-3.5 h-3.5 text-muted-foreground absolute -top-1 -right-1 bg-background rounded-full p-0.5" />
                )}

                <Icon className={cn(
                  "w-4 h-4",
                  persona.id === "safe" && "text-ocean-400",
                  persona.id === "friendly" && "text-teal-400",
                  persona.id === "mad" && "text-purple-400"
                )} />
                <span className="hidden sm:inline">{persona.name}</span>

                {/* Active dot */}
                {isSelected && (
                  <span className="absolute -bottom-1 left-1/2 -translate-x-1/2 w-1.5 h-1.5 rounded-full bg-primary" />
                )}
              </button>
            </TooltipTrigger>
            <TooltipContent side="bottom" className="max-w-[200px]">
              <p className="font-medium">{persona.name}</p>
              <p className="text-xs text-muted-foreground mt-1">{persona.description}</p>
              {isLocked && (
                <p className="text-xs text-primary mt-1">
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
