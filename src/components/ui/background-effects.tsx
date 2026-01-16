import { forwardRef } from "react";
import { cn } from "@/lib/utils";

interface BackgroundEffectsProps {
  variant?: "hero" | "subtle" | "minimal";
  className?: string;
}

export const BackgroundEffects = forwardRef<HTMLDivElement, BackgroundEffectsProps>(
  ({ variant = "subtle", className }, ref) => {
  if (variant === "hero") {
    return (
      <div ref={ref} className={cn("absolute inset-0 overflow-hidden pointer-events-none", className)}>
        {/* GPU-optimized gradient orbs with reduced blur */}
        <div 
          className="absolute top-20 left-10 w-64 h-64 bg-teal-400/15 dark:bg-teal-400/8 rounded-full blur-2xl"
          style={{ 
            transform: 'translateZ(0)',
            willChange: 'auto'
          }}
        />
        <div 
          className="absolute top-40 right-20 w-96 h-96 bg-cyan-300/10 dark:bg-cyan-400/8 rounded-full blur-2xl"
          style={{ 
            transform: 'translateZ(0)',
            willChange: 'auto'
          }}
        />
        <div 
          className="absolute bottom-20 left-1/4 w-72 h-72 bg-teal-200/15 dark:bg-teal-500/8 rounded-full blur-2xl"
          style={{ 
            transform: 'translateZ(0)',
            willChange: 'auto'
          }}
        />
      </div>
    );
  }

  if (variant === "subtle") {
    return (
      <div ref={ref} className={cn("absolute inset-0 overflow-hidden pointer-events-none", className)}>
        <div 
          className="absolute top-0 right-0 w-96 h-96 bg-primary/5 rounded-full blur-2xl"
          style={{ transform: 'translateZ(0)' }}
        />
        <div 
          className="absolute bottom-0 left-0 w-64 h-64 bg-secondary/5 rounded-full blur-2xl"
          style={{ transform: 'translateZ(0)' }}
        />
      </div>
    );
  }

  // Minimal variant
  return (
    <div ref={ref} className={cn("absolute inset-0 overflow-hidden pointer-events-none", className)}>
      <div 
        className="absolute top-0 right-0 w-64 h-64 bg-primary/3 rounded-full blur-xl"
        style={{ transform: 'translateZ(0)' }}
      />
    </div>
  );
});

BackgroundEffects.displayName = "BackgroundEffects";
