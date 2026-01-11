import { useWorkspace } from "./WorkspaceProvider";
import { cn } from "@/lib/utils";
import { Move } from "lucide-react";

export function DragOverlay() {
  const { dragState } = useWorkspace();

  if (!dragState.isDragging) return null;

  return (
    <div className="fixed inset-0 z-40 pointer-events-none">
      {/* Subtle overlay to indicate drag mode */}
      <div className="absolute inset-0 bg-background/5 backdrop-blur-[1px]" />
      
      {/* Instructional tooltip */}
      <div className="absolute bottom-8 left-1/2 -translate-x-1/2 pointer-events-none">
        <div className={cn(
          "flex items-center gap-2 px-4 py-2 rounded-full",
          "bg-card/95 border border-border shadow-xl",
          "text-sm text-muted-foreground",
          "animate-in fade-in slide-in-from-bottom-4 duration-300"
        )}>
          <Move className="w-4 h-4 text-primary" />
          <span>Drop to rearrange panels</span>
        </div>
      </div>
      
      {/* Grid pattern overlay */}
      <div 
        className="absolute inset-0 opacity-[0.02]"
        style={{
          backgroundImage: `
            linear-gradient(to right, hsl(var(--foreground)) 1px, transparent 1px),
            linear-gradient(to bottom, hsl(var(--foreground)) 1px, transparent 1px)
          `,
          backgroundSize: '48px 48px'
        }}
      />
    </div>
  );
}