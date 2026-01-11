import { useEffect, useState } from "react";
import { Loader2, Search, BarChart3, Sparkles, Rocket, AlertCircle } from "lucide-react";
import { cn } from "@/lib/utils";

type ResearchStage = 
  | "idle" 
  | "searching" 
  | "analyzing" 
  | "synthesizing" 
  | "complete" 
  | "error";

interface ResearchStatusIndicatorProps {
  stage: ResearchStage;
  message: string;
  className?: string;
}

const stageConfig: Record<ResearchStage, { icon: React.ElementType; color: string; bgColor: string }> = {
  idle: { icon: Search, color: "text-muted-foreground", bgColor: "bg-muted/50" },
  searching: { icon: Search, color: "text-blue-400", bgColor: "bg-blue-500/10" },
  analyzing: { icon: BarChart3, color: "text-purple-400", bgColor: "bg-purple-500/10" },
  synthesizing: { icon: Sparkles, color: "text-amber-400", bgColor: "bg-amber-500/10" },
  complete: { icon: Rocket, color: "text-emerald-400", bgColor: "bg-emerald-500/10" },
  error: { icon: AlertCircle, color: "text-red-400", bgColor: "bg-red-500/10" },
};

export function ResearchStatusIndicator({ 
  stage, 
  message, 
  className 
}: ResearchStatusIndicatorProps) {
  const [dots, setDots] = useState("");
  const config = stageConfig[stage];
  const Icon = config.icon;
  const isActive = stage !== "idle" && stage !== "complete" && stage !== "error";

  useEffect(() => {
    if (!isActive) {
      setDots("");
      return;
    }

    const interval = setInterval(() => {
      setDots(prev => prev.length >= 3 ? "" : prev + ".");
    }, 400);

    return () => clearInterval(interval);
  }, [isActive]);

  if (stage === "idle") return null;

  return (
    <div
      className={cn(
        "flex items-center gap-3 px-4 py-3 rounded-xl border transition-all duration-300",
        config.bgColor,
        "border-white/10",
        stage === "complete" && "animate-pulse",
        className
      )}
    >
      <div className={cn("relative", isActive && "animate-pulse")}>
        {isActive ? (
          <Loader2 className={cn("w-5 h-5 animate-spin", config.color)} />
        ) : (
          <Icon className={cn("w-5 h-5", config.color)} />
        )}
      </div>
      
      <span className={cn("text-sm font-medium", config.color)}>
        {message}{isActive ? dots : ""}
      </span>

      {stage === "complete" && (
        <div className="ml-auto flex gap-1">
          {[1, 2, 3].map((i) => (
            <div
              key={i}
              className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-bounce"
              style={{ animationDelay: `${i * 100}ms` }}
            />
          ))}
        </div>
      )}
    </div>
  );
}
