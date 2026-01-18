import { forwardRef } from "react";
import { cn } from "@/lib/utils";

interface PoweredByGrokProps {
  className?: string;
}

export const PoweredByGrok = forwardRef<HTMLDivElement, PoweredByGrokProps>(
  ({ className }, ref) => {
    return (
      <div
        ref={ref}
        className={cn(
          "text-[10px] text-muted-foreground/40 flex items-center gap-1",
          className
        )}
      >
        <span>powered by</span>
        <span className="font-medium">Gabriel AI</span>
      </div>
    );
  }
);

PoweredByGrok.displayName = "PoweredByGrok";
