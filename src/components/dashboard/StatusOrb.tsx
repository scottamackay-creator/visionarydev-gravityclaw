import { cn } from "@/lib/utils";
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import { Progress } from "@/components/ui/progress";
import { Zap, Shield, Eye, Search as SearchIcon } from "lucide-react";

export type OrbStatus = "healthy" | "warning" | "critical" | "scanning";

interface StatusOrbProps {
  status: OrbStatus;
  performanceScore?: number;
  securityScore?: number;
  accessibilityScore?: number;
  seoScore?: number;
  showDetails?: boolean;
  size?: "sm" | "md" | "lg";
}

const STATUS_CONFIG = {
  healthy: {
    color: "bg-green-500",
    glow: "shadow-[0_0_12px_2px_hsl(142_76%_36%/0.6)]",
    pulseColor: "bg-green-400",
    label: "Ready to publish",
    description: "All systems healthy",
  },
  warning: {
    color: "bg-yellow-500",
    glow: "shadow-[0_0_12px_2px_hsl(48_96%_53%/0.6)]",
    pulseColor: "bg-yellow-400",
    label: "Minor issues",
    description: "Some issues detected, but still publishable",
  },
  critical: {
    color: "bg-red-500",
    glow: "shadow-[0_0_12px_2px_hsl(0_84%_60%/0.6)]",
    pulseColor: "bg-red-400",
    label: "Issues detected",
    description: "Critical issues need attention",
  },
  scanning: {
    color: "bg-blue-500",
    glow: "shadow-[0_0_12px_2px_hsl(217_91%_60%/0.5)]",
    pulseColor: "bg-blue-400",
    label: "Validating",
    description: "Running health checks...",
  },
};

const SIZE_CONFIG = {
  sm: { orb: "w-3 h-3", pulse: "w-3 h-3" },
  md: { orb: "w-4 h-4", pulse: "w-4 h-4" },
  lg: { orb: "w-5 h-5", pulse: "w-5 h-5" },
};

function ScoreBar({ label, score, icon: Icon }: { label: string; score: number; icon: React.ElementType }) {
  const getScoreColor = (score: number) => {
    if (score >= 80) return "[&>div]:bg-green-500";
    if (score >= 60) return "[&>div]:bg-yellow-500";
    return "[&>div]:bg-red-500";
  };

  return (
    <div className="space-y-1">
      <div className="flex items-center justify-between text-xs">
        <span className="flex items-center gap-1.5 text-muted-foreground">
          <Icon className="w-3 h-3" />
          {label}
        </span>
        <span className="font-medium">{score}</span>
      </div>
      <Progress value={score} className={cn("h-1.5", getScoreColor(score))} />
    </div>
  );
}

export function StatusOrb({
  status,
  performanceScore = 100,
  securityScore = 100,
  accessibilityScore = 100,
  seoScore = 100,
  showDetails = true,
  size = "md",
}: StatusOrbProps) {
  const config = STATUS_CONFIG[status];
  const sizeConfig = SIZE_CONFIG[size];
  const isScanning = status === "scanning";

  const orb = (
    <div className="relative flex items-center justify-center">
      {/* Pulse animation ring */}
      <div
        className={cn(
          "absolute rounded-full animate-ping opacity-75",
          sizeConfig.pulse,
          config.pulseColor,
          isScanning && "animate-pulse"
        )}
        style={{ animationDuration: isScanning ? "1s" : "2s" }}
      />
      
      {/* Main orb */}
      <div
        className={cn(
          "relative rounded-full transition-all duration-500",
          sizeConfig.orb,
          config.color,
          config.glow
        )}
      />
    </div>
  );

  if (!showDetails) {
    return (
      <TooltipProvider>
        <Tooltip>
          <TooltipTrigger asChild>
            <button className="focus:outline-none p-1">{orb}</button>
          </TooltipTrigger>
          <TooltipContent>
            <p className="font-medium">{config.label}</p>
            <p className="text-xs text-muted-foreground">{config.description}</p>
          </TooltipContent>
        </Tooltip>
      </TooltipProvider>
    );
  }

  return (
    <Popover>
      <PopoverTrigger asChild>
        <button className="focus:outline-none focus:ring-2 focus:ring-primary/20 rounded-full p-1">
          {orb}
        </button>
      </PopoverTrigger>
      <PopoverContent className="w-64 p-3" align="end">
        <div className="space-y-3">
          <div className="flex items-center gap-2">
            <div className={cn("w-3 h-3 rounded-full", config.color)} />
            <div>
              <h4 className="font-semibold text-sm">{config.label}</h4>
              <p className="text-xs text-muted-foreground">{config.description}</p>
            </div>
          </div>

          <div className="space-y-2.5">
            <ScoreBar label="Performance" score={performanceScore} icon={Zap} />
            <ScoreBar label="Security" score={securityScore} icon={Shield} />
            <ScoreBar label="Accessibility" score={accessibilityScore} icon={Eye} />
            <ScoreBar label="SEO" score={seoScore} icon={SearchIcon} />
          </div>

          <div className="pt-2 border-t border-border">
            <p className="text-xs text-muted-foreground">
              {status === "scanning" 
                ? "Validation in progress..." 
                : "Click to see details • Auto-scans on changes"}
            </p>
          </div>
        </div>
      </PopoverContent>
    </Popover>
  );
}
