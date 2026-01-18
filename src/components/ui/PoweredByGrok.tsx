import { cn } from "@/lib/utils";

interface PoweredByGrokProps {
  className?: string;
}

export function PoweredByGrok({ className }: PoweredByGrokProps) {
  return (
    <div className={cn(
      "text-[10px] text-muted-foreground/40 flex items-center gap-1",
      className
    )}>
      <span>powered by</span>
      <span className="font-medium">Grok 4.1</span>
    </div>
  );
}
