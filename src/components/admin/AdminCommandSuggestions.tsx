import { useState, useEffect, useMemo } from "react";
import { ADMIN_COMMANDS, ADVANCED_COMMANDS } from "@/utils/advancedCommands";
import { type SlashCommand } from "@/utils/slashCommands";
import { 
  Palette, 
  Layers, 
  Edit3, 
  FileText, 
  Settings, 
  Sparkles,
  Shield
} from "lucide-react";
import { cn } from "@/lib/utils";
import { ScrollArea } from "@/components/ui/scroll-area";

interface AdminCommandSuggestionsProps {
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
  admin: Shield,
};

const categoryColors: Record<string, string> = {
  design: "text-pink-500",
  component: "text-blue-500",
  edit: "text-green-500",
  content: "text-amber-500",
  utility: "text-slate-500",
  ai: "text-purple-500",
  admin: "text-red-500",
};

// Combine admin and advanced commands for the control room
const CONTROL_ROOM_COMMANDS = [...ADMIN_COMMANDS, ...ADVANCED_COMMANDS];

function searchCommands(query: string): SlashCommand[] {
  const lowerQuery = query.toLowerCase();
  return CONTROL_ROOM_COMMANDS.filter(
    (cmd) =>
      cmd.name.toLowerCase().includes(lowerQuery) ||
      cmd.description.toLowerCase().includes(lowerQuery) ||
      cmd.category.toLowerCase().includes(lowerQuery)
  );
}

export function AdminCommandSuggestions({
  input,
  onSelect,
  visible,
  selectedIndex,
  onSelectedIndexChange,
}: AdminCommandSuggestionsProps) {
  // Extract command being typed (after /)
  const commandQuery = useMemo(() => {
    if (!input.startsWith('/')) return '';
    const match = input.match(/^\/(\w*)$/);
    return match ? match[1] : '';
  }, [input]);

  // Filter commands - prioritize admin commands
  const suggestions = useMemo(() => {
    if (commandQuery === '') {
      // Show admin commands first when just "/"
      return [...ADMIN_COMMANDS, ...ADVANCED_COMMANDS.slice(0, 4)].slice(0, 10);
    }
    return searchCommands(commandQuery).slice(0, 10);
  }, [commandQuery]);

  // Reset selected index when suggestions change
  useEffect(() => {
    onSelectedIndexChange(0);
  }, [suggestions.length, onSelectedIndexChange]);

  if (!visible || suggestions.length === 0) return null;

  return (
    <div className="absolute bottom-full left-0 right-0 mb-2 bg-popover border border-border rounded-lg shadow-xl overflow-hidden z-50">
      <div className="px-3 py-2 border-b border-border bg-muted/30 flex items-center justify-between">
        <span className="text-xs text-muted-foreground font-medium flex items-center gap-2">
          <Shield className="h-3 w-3 text-red-500" />
          Admin Commands
        </span>
        <span className="text-[10px] text-muted-foreground">
          {suggestions.length} available
        </span>
      </div>
      <ScrollArea className="max-h-72">
        <div className="py-1">
          {suggestions.map((cmd, index) => {
            const Icon = categoryIcons[cmd.category] || Settings;
            const colorClass = categoryColors[cmd.category] || "text-muted-foreground";
            const isSelected = index === selectedIndex;
            const isAdminCmd = cmd.category === 'admin';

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
                  isSelected ? "bg-primary/10" : "bg-muted",
                  isAdminCmd && "ring-1 ring-red-500/30"
                )}>
                  <Icon className={cn("h-4 w-4", colorClass)} />
                </div>
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2">
                    <span className="font-mono font-semibold text-sm">
                      /{cmd.name}
                    </span>
                    <span className={cn(
                      "text-[10px] px-1.5 py-0.5 rounded-full",
                      isAdminCmd
                        ? "bg-red-500/20 text-red-500"
                        : isSelected 
                          ? "bg-primary/20 text-primary" 
                          : "bg-muted text-muted-foreground"
                    )}>
                      {cmd.category}
                    </span>
                  </div>
                  <p className="text-xs text-muted-foreground truncate mt-0.5">
                    {cmd.description}
                  </p>
                  {cmd.syntax && (
                    <p className="text-[10px] font-mono text-muted-foreground/70 truncate">
                      {cmd.syntax}
                    </p>
                  )}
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
        <span className="flex items-center gap-1">
          <kbd className="px-1 py-0.5 bg-muted rounded">tab</kbd> autocomplete
        </span>
      </div>
    </div>
  );
}
