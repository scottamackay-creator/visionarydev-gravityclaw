import { Button } from "@/components/ui/button";
import { ScrollArea } from "@/components/ui/scroll-area";
import { themeTransformations, ThemeTransformation } from "@/utils/themeTransformations";
import { cn } from "@/lib/utils";

interface StyleSuggestionsProps {
  selectedTransforms: string[];
  onToggleTransform: (transformId: string) => void;
  onHoverTransform: (transform: ThemeTransformation | null) => void;
  className?: string;
}

export function StyleSuggestions({
  selectedTransforms,
  onToggleTransform,
  onHoverTransform,
  className
}: StyleSuggestionsProps) {
  return (
    <div className={cn("space-y-3", className)}>
      <div className="flex items-center justify-between">
        <h3 className="font-medium text-sm">Style Suggestions</h3>
        {selectedTransforms.length > 0 && (
          <span className="text-xs text-muted-foreground">
            {selectedTransforms.length} applied
          </span>
        )}
      </div>
      
      <ScrollArea className="h-[320px] pr-2">
        <div className="grid grid-cols-2 gap-2">
          {themeTransformations.map((transform) => {
            const isSelected = selectedTransforms.includes(transform.id);
            
            return (
              <Button
                key={transform.id}
                variant={isSelected ? "default" : "outline"}
                size="sm"
                className={cn(
                  "h-auto py-2 px-3 justify-start text-left flex-col items-start gap-0.5 transition-all",
                  isSelected && "ring-2 ring-primary ring-offset-1 ring-offset-background"
                )}
                onClick={() => onToggleTransform(transform.id)}
                onMouseEnter={() => onHoverTransform(transform)}
                onMouseLeave={() => onHoverTransform(null)}
              >
                <div className="flex items-center gap-1.5 w-full">
                  <span className="text-base">{transform.icon}</span>
                  <span className="font-medium text-xs truncate">{transform.name}</span>
                </div>
                <span className="text-[10px] text-muted-foreground line-clamp-1 w-full">
                  {transform.description}
                </span>
              </Button>
            );
          })}
        </div>
      </ScrollArea>
      
      {selectedTransforms.length > 0 && (
        <p className="text-xs text-muted-foreground">
          💡 Transformations stack! Try combining styles.
        </p>
      )}
    </div>
  );
}
