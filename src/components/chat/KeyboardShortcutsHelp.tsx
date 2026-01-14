import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Separator } from "@/components/ui/separator";
import { Keyboard } from "lucide-react";

interface KeyboardShortcutsHelpProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

const shortcuts = [
  {
    category: "General",
    items: [
      { keys: ["Ctrl", "K"], description: "Open command palette" },
      { keys: ["Ctrl", "S"], description: "Save project" },
      { keys: ["Ctrl", "Z"], description: "Undo" },
      { keys: ["Ctrl", "Shift", "Z"], description: "Redo" },
      { keys: ["?"], description: "Show this help" },
    ],
  },
  {
    category: "Mode Toggle",
    items: [
      { keys: ["Ctrl", "Shift", "M"], description: "Toggle Chat/Create mode" },
      { keys: ["Ctrl", "Shift", "C"], description: "Switch to Create mode" },
      { keys: ["Ctrl", "Shift", "B"], description: "Switch to Brainstorm mode" },
      { keys: ["Ctrl", "Shift", "R"], description: "Open Rewind panel" },
    ],
  },
  {
    category: "Chat",
    items: [
      { keys: ["Ctrl", "Enter"], description: "Send message" },
      { keys: ["/"], description: "Start slash command" },
      { keys: ["↑", "↓"], description: "Navigate command suggestions" },
      { keys: ["Enter"], description: "Select command" },
      { keys: ["Esc"], description: "Close suggestions" },
    ],
  },
  {
    category: "Editor",
    items: [
      { keys: ["Ctrl", "E"], description: "Toggle code editor" },
      { keys: ["Ctrl", "P"], description: "Preview modes" },
      { keys: ["Ctrl", "B"], description: "Toggle sidebar" },
      { keys: ["Ctrl", "/"], description: "Toggle comments" },
      { keys: ["F11"], description: "Fullscreen preview" },
    ],
  },
  {
    category: "Navigation",
    items: [
      { keys: ["Ctrl", "1"], description: "Go to chat panel" },
      { keys: ["Ctrl", "2"], description: "Go to code panel" },
      { keys: ["Ctrl", "3"], description: "Go to preview panel" },
    ],
  },
];

export function KeyboardShortcutsHelp({ open, onOpenChange }: KeyboardShortcutsHelpProps) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-2xl max-h-[80vh] overflow-auto">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Keyboard className="h-5 w-5" />
            Keyboard Shortcuts
          </DialogTitle>
        </DialogHeader>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mt-4">
          {shortcuts.map((section) => (
            <div key={section.category}>
              <h3 className="font-semibold text-sm text-muted-foreground mb-3">
                {section.category}
              </h3>
              <div className="space-y-2">
                {section.items.map((shortcut, index) => (
                  <div
                    key={index}
                    className="flex items-center justify-between py-1.5"
                  >
                    <span className="text-sm text-foreground">
                      {shortcut.description}
                    </span>
                    <div className="flex items-center gap-1">
                      {shortcut.keys.map((key, keyIndex) => (
                        <span key={keyIndex} className="flex items-center">
                          <kbd className="inline-flex h-6 min-w-6 items-center justify-center rounded border border-border bg-muted px-1.5 font-mono text-xs font-medium text-muted-foreground">
                            {key === "Ctrl" ? "⌘" : key}
                          </kbd>
                          {keyIndex < shortcut.keys.length - 1 && (
                            <span className="mx-0.5 text-muted-foreground">+</span>
                          )}
                        </span>
                      ))}
                    </div>
                  </div>
                ))}
              </div>
              {section.category !== shortcuts[shortcuts.length - 1].category && (
                <Separator className="mt-4 md:hidden" />
              )}
            </div>
          ))}
        </div>

        <div className="mt-6 pt-4 border-t border-border">
          <p className="text-xs text-muted-foreground text-center">
            Press <kbd className="px-1.5 py-0.5 bg-muted rounded text-[10px]">?</kbd> anytime to show this help
          </p>
        </div>
      </DialogContent>
    </Dialog>
  );
}
