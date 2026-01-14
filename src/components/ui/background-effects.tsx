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
        
        {/* Subtle grid pattern overlay */}
        <div 
          className="absolute inset-0 opacity-[0.03] dark:opacity-[0.02]"
          style={{
            backgroundImage: `url("data:image/svg+xml,%3Csvg width='60' height='60' viewBox='0 0 60 60' xmlns='http://www.w3.org/2000/svg'%3E%3Cg fill='none' fill-rule='evenodd'%3E%3Cg fill='%23000000' fill-opacity='1'%3E%3Cpath d='M36 34v-4h-2v4h-4v2h4v4h2v-4h4v-2h-4zm0-30V0h-2v4h-4v2h4v4h2V6h4V4h-4zM6 34v-4H4v4H0v2h4v4h2v-4h4v-2H6zM6 4V0H4v4H0v2h4v4h2V6h4V4H6z'/%3E%3C/g%3E%3C/g%3E%3C/svg%3E")`
          }}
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
