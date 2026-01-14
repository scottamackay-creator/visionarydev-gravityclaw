import { cn } from "@/lib/utils";

interface BackgroundEffectsProps {
  variant?: "hero" | "subtle" | "minimal";
  className?: string;
}

export function BackgroundEffects({ variant = "subtle", className }: BackgroundEffectsProps) {
  if (variant === "hero") {
    return (
      <div className={cn("absolute inset-0 overflow-hidden pointer-events-none", className)}>
        {/* Soft gradient orbs - very subtle, low performance impact */}
        <div 
          className="absolute top-20 left-10 w-64 h-64 bg-teal-400/20 dark:bg-teal-400/10 rounded-full blur-3xl animate-gentle-float" 
        />
        <div 
          className="absolute top-40 right-20 w-96 h-96 bg-cyan-300/15 dark:bg-cyan-400/10 rounded-full blur-3xl animate-gentle-pulse" 
        />
        <div 
          className="absolute bottom-20 left-1/4 w-72 h-72 bg-teal-200/20 dark:bg-teal-500/10 rounded-full blur-3xl animate-gentle-float" 
          style={{ animationDelay: "2s" }} 
        />
        
      </div>
    );
  }

  if (variant === "subtle") {
    return (
      <div className={cn("absolute inset-0 overflow-hidden pointer-events-none", className)}>
        <div className="absolute top-0 right-0 w-96 h-96 bg-primary/5 rounded-full blur-3xl" />
        <div className="absolute bottom-0 left-0 w-64 h-64 bg-secondary/5 rounded-full blur-3xl" />
      </div>
    );
  }

  // Minimal variant
  return (
    <div className={cn("absolute inset-0 overflow-hidden pointer-events-none", className)}>
      <div className="absolute top-0 right-0 w-64 h-64 bg-primary/3 rounded-full blur-3xl" />
    </div>
  );
}
