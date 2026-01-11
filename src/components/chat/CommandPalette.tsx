import { useState, useEffect, useCallback, useMemo } from "react";
import { 
  Command, 
  CommandEmpty, 
  CommandGroup, 
  CommandInput, 
  CommandItem, 
  CommandList,
  CommandSeparator 
} from "@/components/ui/command";
import { Dialog, DialogContent } from "@/components/ui/dialog";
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
  Sparkles,
  Keyboard,
  Clock,
  Star
} from "lucide-react";
import { cn } from "@/lib/utils";

interface CommandPaletteProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onSelectCommand: (command: string) => void;
  recentCommands?: string[];
  favoriteCommands?: string[];
}

const categoryIcons: Record<string, React.ElementType> = {
  design: Palette,
  component: Layers,
  edit: Edit3,
  content: FileText,
  utility: Settings,
  ai: Sparkles,
};

export function CommandPalette({ 
  open, 
  onOpenChange, 
  onSelectCommand,
  recentCommands = [],
  favoriteCommands = []
}: CommandPaletteProps) {
  const [search, setSearch] = useState("");

  // Filter commands based on search
  const filteredCommands = useMemo(() => {
    if (!search) return SLASH_COMMANDS;
    return searchCommands(search.replace(/^\//, ''));
  }, [search]);

  // Group commands by category
  const groupedCommands = useMemo(() => {
    const groups: Record<string, SlashCommand[]> = {};
    for (const cmd of filteredCommands) {
      if (!groups[cmd.category]) {
        groups[cmd.category] = [];
      }
      groups[cmd.category].push(cmd);
    }
    return groups;
  }, [filteredCommands]);

  // Get recent command objects
  const recentCommandObjects = useMemo(() => {
    return recentCommands
      .slice(0, 5)
      .map(name => SLASH_COMMANDS.find(c => c.name === name))
      .filter(Boolean) as SlashCommand[];
  }, [recentCommands]);

  // Get favorite command objects
  const favoriteCommandObjects = useMemo(() => {
    return favoriteCommands
      .map(name => SLASH_COMMANDS.find(c => c.name === name))
      .filter(Boolean) as SlashCommand[];
  }, [favoriteCommands]);

  const handleSelect = useCallback((command: SlashCommand) => {
    onSelectCommand(`/${command.name} `);
    onOpenChange(false);
    setSearch("");
  }, [onSelectCommand, onOpenChange]);

  // Keyboard shortcut to open
  useEffect(() => {
    const down = (e: KeyboardEvent) => {
      if ((e.key === 'k' && (e.metaKey || e.ctrlKey)) || e.key === '/') {
        if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) {
          // Only trigger on '/' if not already in an input
          if (e.key === '/') return;
        }
        e.preventDefault();
        onOpenChange(!open);
      }
    };

    document.addEventListener('keydown', down);
    return () => document.removeEventListener('keydown', down);
  }, [open, onOpenChange]);

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="overflow-hidden p-0 shadow-2xl border-border/50 bg-background/95 backdrop-blur-xl max-w-2xl">
        <Command className="[&_[cmdk-group-heading]]:px-2 [&_[cmdk-group-heading]]:font-medium [&_[cmdk-group-heading]]:text-muted-foreground">
          <div className="flex items-center border-b border-border px-3">
            <Keyboard className="mr-2 h-4 w-4 shrink-0 text-muted-foreground" />
            <CommandInput
              placeholder="Type a command or search..."
              value={search}
              onValueChange={setSearch}
              className="flex h-12 w-full rounded-md bg-transparent py-3 text-sm outline-none placeholder:text-muted-foreground disabled:cursor-not-allowed disabled:opacity-50"
            />
            <kbd className="pointer-events-none inline-flex h-5 select-none items-center gap-1 rounded border border-border bg-muted px-1.5 font-mono text-[10px] font-medium text-muted-foreground opacity-100">
              <span className="text-xs">⌘</span>K
            </kbd>
          </div>
          <CommandList className="max-h-[400px] overflow-y-auto p-2">
            <CommandEmpty>No commands found.</CommandEmpty>

            {/* Recent Commands */}
            {!search && recentCommandObjects.length > 0 && (
              <>
                <CommandGroup heading="Recent">
                  {recentCommandObjects.map((cmd) => {
                    const Icon = categoryIcons[cmd.category];
                    return (
                      <CommandItem
                        key={`recent-${cmd.name}`}
                        value={cmd.name}
                        onSelect={() => handleSelect(cmd)}
                        className="flex items-center gap-3 px-3 py-2 cursor-pointer"
                      >
                        <Clock className="h-4 w-4 text-muted-foreground" />
                        <div className="flex flex-col flex-1">
                          <span className="font-medium">/{cmd.name}</span>
                          <span className="text-xs text-muted-foreground truncate">
                            {cmd.description}
                          </span>
                        </div>
                      </CommandItem>
                    );
                  })}
                </CommandGroup>
                <CommandSeparator />
              </>
            )}

            {/* Favorite Commands */}
            {!search && favoriteCommandObjects.length > 0 && (
              <>
                <CommandGroup heading="Favorites">
                  {favoriteCommandObjects.map((cmd) => {
                    const Icon = categoryIcons[cmd.category];
                    return (
                      <CommandItem
                        key={`fav-${cmd.name}`}
                        value={cmd.name}
                        onSelect={() => handleSelect(cmd)}
                        className="flex items-center gap-3 px-3 py-2 cursor-pointer"
                      >
                        <Star className="h-4 w-4 text-yellow-500" />
                        <div className="flex flex-col flex-1">
                          <span className="font-medium">/{cmd.name}</span>
                          <span className="text-xs text-muted-foreground truncate">
                            {cmd.description}
                          </span>
                        </div>
                      </CommandItem>
                    );
                  })}
                </CommandGroup>
                <CommandSeparator />
              </>
            )}

            {/* All Commands by Category */}
            {Object.entries(groupedCommands).map(([category, commands]) => {
              const Icon = categoryIcons[category];
              const categoryMeta = COMMAND_CATEGORIES[category as keyof typeof COMMAND_CATEGORIES];
              
              return (
                <CommandGroup 
                  key={category} 
                  heading={
                    <span className={cn("flex items-center gap-2", categoryMeta?.color)}>
                      <Icon className="h-4 w-4" />
                      {categoryMeta?.label || category}
                    </span>
                  }
                >
                  {commands.map((cmd) => (
                    <CommandItem
                      key={cmd.name}
                      value={`${cmd.name} ${cmd.description}`}
                      onSelect={() => handleSelect(cmd)}
                      className="flex items-center gap-3 px-3 py-2 cursor-pointer group"
                    >
                      <div className="flex flex-col flex-1 min-w-0">
                        <div className="flex items-center gap-2">
                          <span className="font-mono font-medium text-foreground">
                            /{cmd.name}
                          </span>
                          <span className="text-xs text-muted-foreground font-normal truncate">
                            {cmd.syntax.replace(`/${cmd.name}`, '')}
                          </span>
                        </div>
                        <span className="text-xs text-muted-foreground truncate">
                          {cmd.description}
                        </span>
                      </div>
                      <span className="text-xs text-muted-foreground opacity-0 group-hover:opacity-100 transition-opacity">
                        Enter
                      </span>
                    </CommandItem>
                  ))}
                </CommandGroup>
              );
            })}
          </CommandList>

          {/* Footer with hints */}
          <div className="flex items-center justify-between border-t border-border px-3 py-2 text-xs text-muted-foreground">
            <div className="flex items-center gap-4">
              <span className="flex items-center gap-1">
                <kbd className="px-1.5 py-0.5 bg-muted rounded text-[10px]">↑↓</kbd>
                Navigate
              </span>
              <span className="flex items-center gap-1">
                <kbd className="px-1.5 py-0.5 bg-muted rounded text-[10px]">↵</kbd>
                Select
              </span>
              <span className="flex items-center gap-1">
                <kbd className="px-1.5 py-0.5 bg-muted rounded text-[10px]">Esc</kbd>
                Close
              </span>
            </div>
            <span className="text-muted-foreground/50">
              {SLASH_COMMANDS.length} commands available
            </span>
          </div>
        </Command>
      </DialogContent>
    </Dialog>
  );
}
