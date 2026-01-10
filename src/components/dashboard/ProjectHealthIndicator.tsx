import { cn } from "@/lib/utils";
import { 
  CheckCircle2, 
  AlertTriangle, 
  XCircle, 
  Loader2,
  Shield,
  Zap,
  Eye,
  Search as SearchIcon
} from "lucide-react";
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

interface HealthIndicatorProps {
  status: "healthy" | "warning" | "critical" | "scanning";
  performanceScore?: number;
  securityScore?: number;
  accessibilityScore?: number;
  seoScore?: number;
  compact?: boolean;
  showDetails?: boolean;
}

const STATUS_CONFIG = {
  healthy: {
    icon: CheckCircle2,
    color: "text-green-500",
    bgColor: "bg-green-500/10",
    borderColor: "border-green-500/30",
    label: "Healthy",
  },
  warning: {
    icon: AlertTriangle,
    color: "text-yellow-500",
    bgColor: "bg-yellow-500/10",
    borderColor: "border-yellow-500/30",
    label: "Warning",
  },
  critical: {
    icon: XCircle,
    color: "text-red-500",
    bgColor: "bg-red-500/10",
    borderColor: "border-red-500/30",
    label: "Critical",
  },
  scanning: {
    icon: Loader2,
    color: "text-blue-500",
    bgColor: "bg-blue-500/10",
    borderColor: "border-blue-500/30",
    label: "Scanning",
  },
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

export function ProjectHealthIndicator({
  status,
  performanceScore = 100,
  securityScore = 100,
  accessibilityScore = 100,
  seoScore = 100,
  compact = false,
  showDetails = true,
}: HealthIndicatorProps) {
  const config = STATUS_CONFIG[status];
  const Icon = config.icon;
  const isScanning = status === "scanning";

  const indicator = (
    <div
      className={cn(
        "flex items-center gap-1.5 rounded-full px-2 py-0.5 border transition-colors",
        config.bgColor,
        config.borderColor
      )}
    >
      <Icon
        className={cn(
          "w-3.5 h-3.5",
          config.color,
          isScanning && "animate-spin"
        )}
      />
      {!compact && (
        <span className={cn("text-xs font-medium", config.color)}>
          {config.label}
        </span>
      )}
    </div>
  );

  if (!showDetails) {
    return (
      <TooltipProvider>
        <Tooltip>
          <TooltipTrigger asChild>{indicator}</TooltipTrigger>
          <TooltipContent>
            <p>Project Status: {config.label}</p>
          </TooltipContent>
        </Tooltip>
      </TooltipProvider>
    );
  }

  return (
    <Popover>
      <PopoverTrigger asChild>
        <button className="focus:outline-none focus:ring-2 focus:ring-primary/20 rounded-full">
          {indicator}
        </button>
      </PopoverTrigger>
      <PopoverContent className="w-64 p-3" align="end">
        <div className="space-y-3">
          <div className="flex items-center justify-between">
            <h4 className="font-semibold text-sm">Project Health</h4>
            <span className={cn("text-xs font-medium", config.color)}>
              {config.label}
            </span>
          </div>

          <div className="space-y-2.5">
            <ScoreBar label="Performance" score={performanceScore} icon={Zap} />
            <ScoreBar label="Security" score={securityScore} icon={Shield} />
            <ScoreBar label="Accessibility" score={accessibilityScore} icon={Eye} />
            <ScoreBar label="SEO" score={seoScore} icon={SearchIcon} />
          </div>

          <div className="pt-2 border-t border-border">
            <p className="text-xs text-muted-foreground">
              Scans run automatically in the background
            </p>
          </div>
        </div>
      </PopoverContent>
    </Popover>
  );
}
