import { useState, useEffect, useCallback } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { 
  X, 
  Type, 
  Palette, 
  Image, 
  Link, 
  Trash2,
  Copy,
  MoveUp,
  MoveDown,
  Sparkles
} from "lucide-react";
import { cn } from "@/lib/utils";

interface SelectedElement {
  selector: string;
  tagName: string;
  textContent: string;
  styles: {
    color: string;
    backgroundColor: string;
    fontSize: string;
    fontWeight: string;
  };
  rect: DOMRect;
}

interface VisualEditOverlayProps {
  isActive: boolean;
  selectedElement: SelectedElement | null;
  onClose: () => void;
  onEdit: (action: string, value?: string) => void;
}

export function VisualEditOverlay({
  isActive,
  selectedElement,
  onClose,
  onEdit
}: VisualEditOverlayProps) {
  const [editMode, setEditMode] = useState<"text" | "style" | null>(null);
  const [editValue, setEditValue] = useState("");

  useEffect(() => {
    if (selectedElement) {
      setEditValue(selectedElement.textContent);
    }
  }, [selectedElement]);

  if (!isActive || !selectedElement) return null;

  const handleAction = (action: string) => {
    switch (action) {
      case "edit-text":
        setEditMode("text");
        break;
      case "edit-style":
        setEditMode("style");
        break;
      case "confirm-text":
        onEdit(`Change the text of ${selectedElement.selector} to: "${editValue}"`);
        setEditMode(null);
        break;
      default:
        onEdit(action);
    }
  };

  const quickActions = [
    { icon: Type, label: "Edit Text", action: "edit-text" },
    { icon: Palette, label: "Change Color", action: "Change the color of this element" },
    { icon: Image, label: "Replace Image", action: "Replace this image" },
    { icon: Link, label: "Edit Link", action: "Edit the link URL" },
    { icon: Copy, label: "Duplicate", action: "Duplicate this element" },
    { icon: Trash2, label: "Remove", action: "Remove this element" },
    { icon: Sparkles, label: "Enhance with AI", action: "Improve this element with AI suggestions" },
  ];

  return (
    <AnimatePresence>
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        className="fixed inset-0 z-50 pointer-events-none"
      >
        {/* Element Highlight */}
        <motion.div
          initial={{ opacity: 0, scale: 0.95 }}
          animate={{ opacity: 1, scale: 1 }}
          className="absolute border-2 border-primary rounded-md pointer-events-none"
          style={{
            top: selectedElement.rect.top - 2,
            left: selectedElement.rect.left - 2,
            width: selectedElement.rect.width + 4,
            height: selectedElement.rect.height + 4,
          }}
        >
          {/* Element Label */}
          <div className="absolute -top-6 left-0 px-2 py-0.5 bg-primary text-primary-foreground text-xs rounded-t-md font-mono">
            {selectedElement.tagName.toLowerCase()}
          </div>
        </motion.div>

        {/* Action Toolbar */}
        <motion.div
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          className="absolute pointer-events-auto bg-card border border-border rounded-xl shadow-2xl p-2"
          style={{
            top: selectedElement.rect.bottom + 10,
            left: Math.max(10, selectedElement.rect.left),
          }}
        >
          {editMode === "text" ? (
            <div className="flex items-center gap-2 p-2">
              <Input
                value={editValue}
                onChange={(e) => setEditValue(e.target.value)}
                className="min-w-[200px]"
                autoFocus
              />
              <Button size="sm" onClick={() => handleAction("confirm-text")}>
                Apply
              </Button>
              <Button size="sm" variant="ghost" onClick={() => setEditMode(null)}>
                <X className="w-4 h-4" />
              </Button>
            </div>
          ) : (
            <div className="flex items-center gap-1">
              {quickActions.map((action) => (
                <Button
                  key={action.label}
                  variant="ghost"
                  size="sm"
                  onClick={() => handleAction(action.action)}
                  className="h-9 px-3 gap-1.5"
                  title={action.label}
                >
                  <action.icon className="w-4 h-4" />
                  <span className="hidden lg:inline text-xs">{action.label}</span>
                </Button>
              ))}
              <div className="w-px h-6 bg-border mx-1" />
              <Button
                variant="ghost"
                size="icon"
                onClick={onClose}
                className="h-9 w-9"
              >
                <X className="w-4 h-4" />
              </Button>
            </div>
          )}
        </motion.div>
      </motion.div>
    </AnimatePresence>
  );
}
