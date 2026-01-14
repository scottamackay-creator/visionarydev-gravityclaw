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
    category: "Code Folding",
    items: [
      { keys: ["Ctrl", "Shift", "["], description: "Fold region" },
      { keys: ["Ctrl", "Shift", "]"], description: "Unfold region" },
      { keys: ["Ctrl", "K", "0"], description: "Fold all" },
      { keys: ["Ctrl", "K", "J"], description: "Unfold all" },
      { keys: ["Ctrl", "."], description: "Toggle fold at cursor" },
    ],
  },
  {
    category: "Focus Mode",
    items: [
      { keys: ["F11"], description: "Toggle focus mode" },
      { keys: ["Ctrl", "Shift", "F"], description: "Toggle focus mode (alt)" },
      { keys: ["Esc"], description: "Exit focus mode" },
    ],
  },
  {
    category: "Snippets",
    items: [
      { keys: ["Ctrl", "Shift", "S"], description: "Open snippets library" },
      { keys: ["Ctrl", "Shift", "N"], description: "New snippet from selection" },
      { keys: ["Ctrl", "I"], description: "Quick insert snippet" },
    ],
  },
  {
    category: "Diff & Compare",
    items: [
      { keys: ["N"], description: "Next difference" },
      { keys: ["P"], description: "Previous difference" },
      { keys: ["Ctrl", "D"], description: "Toggle diff view" },
      { keys: ["Ctrl", "Shift", "V"], description: "Compare versions" },
    ],
  },
  {
    category: "Navigation",
    items: [
      { keys: ["Ctrl", "1"], description: "Go to chat panel" },
      { keys: ["Ctrl", "2"], description: "Go to code panel" },
      { keys: ["Ctrl", "3"], description: "Go to preview panel" },
      { keys: ["Ctrl", "G"], description: "Go to line" },
      { keys: ["Ctrl", "F"], description: "Find in code" },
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
