import { useState, useEffect, useMemo } from "react";
import { 
  SLASH_COMMANDS, 
  COMMAND_CATEGORIES,
  searchCommands,
  type SlashCommand 
} from "@/utils/slashCommands";
import { 
  Palette, 
  Layers, 
  Edit3, 
  FileText, 
  Settings, 
  Sparkles 
} from "lucide-react";
import { cn } from "@/lib/utils";
import { ScrollArea } from "@/components/ui/scroll-area";

interface SlashCommandSuggestionsProps {
  input: string;
  onSelect: (command: string) => void;
  visible: boolean;
  selectedIndex: number;
  onSelectedIndexChange: (index: number) => void;
}

const categoryIcons: Record<string, React.ElementType> = {
  design: Palette,
  component: Layers,
  edit: Edit3,
  content: FileText,
  utility: Settings,
  ai: Sparkles,
};

export function SlashCommandSuggestions({
  input,
  onSelect,
  visible,
  selectedIndex,
  onSelectedIndexChange,
}: SlashCommandSuggestionsProps) {
  // Extract command being typed (after /)
  const commandQuery = useMemo(() => {
    if (!input.startsWith('/')) return '';
    const match = input.match(/^\/(\w*)$/);
    return match ? match[1] : '';
  }, [input]);

  // Filter commands
  const suggestions = useMemo(() => {
    if (commandQuery === '') {
      return SLASH_COMMANDS.slice(0, 8); // Show top 8 when just "/"
    }
    return searchCommands(commandQuery).slice(0, 8);
  }, [commandQuery]);

  // Reset selected index when suggestions change
  useEffect(() => {
    onSelectedIndexChange(0);
  }, [suggestions.length, onSelectedIndexChange]);

  if (!visible || suggestions.length === 0) return null;

  return (
    <div className="absolute bottom-full left-0 right-0 mb-2 bg-popover border border-border rounded-lg shadow-xl overflow-hidden z-50">
      <div className="px-3 py-2 border-b border-border bg-muted/30">
        <span className="text-xs text-muted-foreground font-medium">
          Slash Commands
        </span>
      </div>
      <ScrollArea className="max-h-64">
        <div className="py-1">
          {suggestions.map((cmd, index) => {
            const Icon = categoryIcons[cmd.category];
            const categoryMeta = COMMAND_CATEGORIES[cmd.category as keyof typeof COMMAND_CATEGORIES];
            const isSelected = index === selectedIndex;

            return (
              <button
                key={cmd.name}
                onClick={() => onSelect(`/${cmd.name} `)}
                onMouseEnter={() => onSelectedIndexChange(index)}
                className={cn(
                  "w-full flex items-center gap-3 px-3 py-2 text-left transition-colors",
                  isSelected 
                    ? "bg-accent text-accent-foreground" 
                    : "hover:bg-muted/50"
                )}
              >
                <div className={cn(
                  "flex items-center justify-center w-8 h-8 rounded-md",
                  isSelected ? "bg-primary/10" : "bg-muted"
                )}>
                  <Icon className={cn("h-4 w-4", categoryMeta?.color)} />
                </div>
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2">
                    <span className="font-mono font-semibold text-sm">
                      /{cmd.name}
                    </span>
                    <span className={cn(
                      "text-[10px] px-1.5 py-0.5 rounded-full",
                      isSelected 
                        ? "bg-primary/20 text-primary" 
                        : "bg-muted text-muted-foreground"
                    )}>
                      {categoryMeta?.label}
                    </span>
                  </div>
                  <p className="text-xs text-muted-foreground truncate mt-0.5">
                    {cmd.description}
                  </p>
                </div>
                {isSelected && (
                  <kbd className="hidden sm:inline-flex h-5 select-none items-center gap-1 rounded border border-border bg-background px-1.5 font-mono text-[10px] font-medium text-muted-foreground">
                    ↵
                  </kbd>
                )}
              </button>
            );
          })}
        </div>
      </ScrollArea>
      <div className="px-3 py-1.5 border-t border-border bg-muted/20 flex items-center gap-4 text-[10px] text-muted-foreground">
        <span className="flex items-center gap-1">
          <kbd className="px-1 py-0.5 bg-muted rounded">↑↓</kbd> navigate
        </span>
        <span className="flex items-center gap-1">
          <kbd className="px-1 py-0.5 bg-muted rounded">↵</kbd> select
        </span>
        <span className="flex items-center gap-1">
          <kbd className="px-1 py-0.5 bg-muted rounded">esc</kbd> close
        </span>
      </div>
    </div>
  );
}
