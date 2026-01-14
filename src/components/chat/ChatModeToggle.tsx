import { useState, useEffect } from "react";
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group";
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import { Lightbulb, Hammer, Keyboard } from "lucide-react";
import { cn } from "@/lib/utils";
import { motion, AnimatePresence } from "framer-motion";

export type ChatMode = "chat" | "create";

interface ChatModeToggleProps {
  mode: ChatMode;
  onModeChange: (mode: ChatMode) => void;
  showShortcutHint?: boolean;
  className?: string;
  pulse?: boolean;
}

export function ChatModeToggle({
  mode,
  onModeChange,
  showShortcutHint = true,
  className,
  pulse = false,
}: ChatModeToggleProps) {
  const [isPulsing, setIsPulsing] = useState(false);

  // Trigger pulse animation
  useEffect(() => {
    if (pulse) {
      setIsPulsing(true);
      const timer = setTimeout(() => setIsPulsing(false), 600);
      return () => clearTimeout(timer);
    }
  }, [pulse]);

  const isMac = typeof navigator !== "undefined" && /Mac|iPod|iPhone|iPad/.test(navigator.userAgent);
  const shortcutKey = isMac ? "⌘⇧M" : "Ctrl+Shift+M";

  return (
    <TooltipProvider>
      <div className={cn("flex flex-col items-center gap-0.5", className)}>
        <div
          className={cn(
            "relative rounded-full p-0.5 bg-muted/50 border border-border/50 transition-all",
            isPulsing && "ring-2 ring-primary ring-offset-2 ring-offset-background"
          )}
        >
          <AnimatePresence>
            {isPulsing && (
              <motion.div
                initial={{ scale: 1, opacity: 0.6 }}
                animate={{ scale: 1.5, opacity: 0 }}
                exit={{ opacity: 0 }}
                transition={{ duration: 0.6 }}
                className="absolute inset-0 rounded-full bg-primary"
              />
            )}
          </AnimatePresence>

          <ToggleGroup
            type="single"
            value={mode}
            onValueChange={(value) => {
              if (value) onModeChange(value as ChatMode);
            }}
            className="bg-transparent"
          >
            <Tooltip>
              <TooltipTrigger asChild>
                <ToggleGroupItem
                  value="chat"
                  aria-label="Chat Mode"
                  className={cn(
                    "h-7 w-7 rounded-full data-[state=on]:bg-amber-500/20 data-[state=on]:text-amber-600 dark:data-[state=on]:text-amber-400",
                    "hover:bg-muted transition-all duration-200"
                  )}
                >
                  <Lightbulb className="w-3.5 h-3.5" />
                </ToggleGroupItem>
              </TooltipTrigger>
              <TooltipContent side="bottom" className="text-xs">
                <p className="font-medium">Brainstorm Mode</p>
                <p className="text-muted-foreground">Discuss ideas without code</p>
              </TooltipContent>
            </Tooltip>

            <Tooltip>
              <TooltipTrigger asChild>
                <ToggleGroupItem
                  value="create"
                  aria-label="Create Mode"
                  className={cn(
                    "h-7 w-7 rounded-full data-[state=on]:bg-primary/20 data-[state=on]:text-primary",
                    "hover:bg-muted transition-all duration-200"
                  )}
                >
                  <Hammer className="w-3.5 h-3.5" />
                </ToggleGroupItem>
              </TooltipTrigger>
              <TooltipContent side="bottom" className="text-xs">
                <p className="font-medium">Create Mode</p>
                <p className="text-muted-foreground">Generate code & components</p>
              </TooltipContent>
            </Tooltip>
          </ToggleGroup>
        </div>

        {showShortcutHint && (
          <div className="flex items-center gap-0.5 text-[9px] text-muted-foreground/60">
            <Keyboard className="w-2.5 h-2.5" />
            <span>{shortcutKey}</span>
          </div>
        )}
      </div>
    </TooltipProvider>
  );
}
