import { useState } from "react";
import { motion } from "framer-motion";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { 
  X, 
  Type, 
  Palette, 
  Box, 
  Layers,
  Sparkles,
  Send
} from "lucide-react";

interface ElementStyles {
  color: string;
  backgroundColor: string;
  fontSize: string;
  fontWeight: string;
  padding: string;
  margin: string;
  borderRadius: string;
}

interface ElementInspectorProps {
  element: {
    selector: string;
    tagName: string;
    textContent: string;
    styles: ElementStyles;
  } | null;
  isOpen: boolean;
  onClose: () => void;
  onApplyChanges: (prompt: string) => void;
}

export function ElementInspector({
  element,
  isOpen,
  onClose,
  onApplyChanges
}: ElementInspectorProps) {
  const [customPrompt, setCustomPrompt] = useState("");
  const [activeTab, setActiveTab] = useState("typography");

  if (!isOpen || !element) return null;

  const handleQuickEdit = (property: string, value: string) => {
    const prompt = `Change the ${property} of ${element.selector} to ${value}`;
    onApplyChanges(prompt);
  };

  const handleCustomEdit = () => {
    if (customPrompt.trim()) {
      onApplyChanges(`For the element ${element.selector}: ${customPrompt}`);
      setCustomPrompt("");
    }
  };

  return (
    <motion.div
      initial={{ x: 300, opacity: 0 }}
      animate={{ x: 0, opacity: 1 }}
      exit={{ x: 300, opacity: 0 }}
      className="fixed right-0 top-0 bottom-0 w-80 bg-card border-l border-border shadow-2xl z-50"
    >
      {/* Header */}
      <div className="flex items-center justify-between p-4 border-b border-border">
        <div>
          <h3 className="font-semibold text-foreground">Element Inspector</h3>
          <p className="text-xs text-muted-foreground font-mono">
            {element.tagName.toLowerCase()}
          </p>
        </div>
        <Button variant="ghost" size="icon" onClick={onClose}>
          <X className="w-4 h-4" />
        </Button>
      </div>

      <ScrollArea className="flex-1 h-[calc(100vh-140px)]">
        <Tabs value={activeTab} onValueChange={setActiveTab} className="p-4">
          <TabsList className="w-full grid grid-cols-4">
            <TabsTrigger value="typography" className="text-xs">
              <Type className="w-3.5 h-3.5" />
            </TabsTrigger>
            <TabsTrigger value="colors" className="text-xs">
              <Palette className="w-3.5 h-3.5" />
            </TabsTrigger>
            <TabsTrigger value="spacing" className="text-xs">
              <Box className="w-3.5 h-3.5" />
            </TabsTrigger>
            <TabsTrigger value="advanced" className="text-xs">
              <Layers className="w-3.5 h-3.5" />
            </TabsTrigger>
          </TabsList>

          <TabsContent value="typography" className="space-y-4 mt-4">
            <div className="space-y-2">
              <Label className="text-xs">Font Size</Label>
              <div className="flex gap-1">
                {["12px", "14px", "16px", "18px", "20px", "24px"].map((size) => (
                  <Button
                    key={size}
                    variant="outline"
                    size="sm"
                    className="flex-1 h-8 text-xs"
                    onClick={() => handleQuickEdit("font-size", size)}
                  >
                    {size.replace("px", "")}
                  </Button>
                ))}
              </div>
            </div>

            <div className="space-y-2">
              <Label className="text-xs">Font Weight</Label>
              <div className="flex gap-1">
                {["normal", "medium", "semibold", "bold"].map((weight) => (
                  <Button
                    key={weight}
                    variant="outline"
                    size="sm"
                    className="flex-1 h-8 text-xs"
                    onClick={() => handleQuickEdit("font-weight", weight)}
                  >
                    {weight.charAt(0).toUpperCase()}
                  </Button>
                ))}
              </div>
            </div>

            <div className="space-y-2">
              <Label className="text-xs">Text Content</Label>
              <p className="text-sm text-muted-foreground bg-muted/50 p-2 rounded-md line-clamp-3">
                {element.textContent || "(empty)"}
              </p>
            </div>
          </TabsContent>

          <TabsContent value="colors" className="space-y-4 mt-4">
            <div className="space-y-2">
              <Label className="text-xs">Text Color</Label>
              <div className="grid grid-cols-6 gap-1">
                {["#000000", "#ffffff", "#ef4444", "#22c55e", "#3b82f6", "#a855f7"].map((color) => (
                  <button
                    key={color}
                    className="w-8 h-8 rounded-md border-2 border-border hover:scale-110 transition-transform"
                    style={{ backgroundColor: color }}
                    onClick={() => handleQuickEdit("color", color)}
                  />
                ))}
              </div>
            </div>

            <div className="space-y-2">
              <Label className="text-xs">Background Color</Label>
              <div className="grid grid-cols-6 gap-1">
                {["transparent", "#f5f5f5", "#fee2e2", "#dcfce7", "#dbeafe", "#f3e8ff"].map((color) => (
                  <button
                    key={color}
                    className="w-8 h-8 rounded-md border-2 border-border hover:scale-110 transition-transform"
                    style={{ backgroundColor: color === "transparent" ? undefined : color }}
                    onClick={() => handleQuickEdit("background-color", color)}
                  >
                    {color === "transparent" && <X className="w-4 h-4 m-auto text-muted-foreground" />}
                  </button>
                ))}
              </div>
            </div>
          </TabsContent>

          <TabsContent value="spacing" className="space-y-4 mt-4">
            <div className="space-y-2">
              <Label className="text-xs">Padding</Label>
              <div className="flex gap-1">
                {["0", "4px", "8px", "16px", "24px", "32px"].map((value) => (
                  <Button
                    key={value}
                    variant="outline"
                    size="sm"
                    className="flex-1 h-8 text-xs"
                    onClick={() => handleQuickEdit("padding", value)}
                  >
                    {value.replace("px", "") || "0"}
                  </Button>
                ))}
              </div>
            </div>

            <div className="space-y-2">
              <Label className="text-xs">Margin</Label>
              <div className="flex gap-1">
                {["0", "4px", "8px", "16px", "24px", "32px"].map((value) => (
                  <Button
                    key={value}
                    variant="outline"
                    size="sm"
                    className="flex-1 h-8 text-xs"
                    onClick={() => handleQuickEdit("margin", value)}
                  >
                    {value.replace("px", "") || "0"}
                  </Button>
                ))}
              </div>
            </div>

            <div className="space-y-2">
              <Label className="text-xs">Border Radius</Label>
              <div className="flex gap-1">
                {["0", "4px", "8px", "12px", "16px", "9999px"].map((value) => (
                  <Button
                    key={value}
                    variant="outline"
                    size="sm"
                    className="flex-1 h-8 text-xs"
                    onClick={() => handleQuickEdit("border-radius", value)}
                  >
                    {value === "9999px" ? "Full" : value.replace("px", "") || "0"}
                  </Button>
                ))}
              </div>
            </div>
          </TabsContent>

          <TabsContent value="advanced" className="space-y-4 mt-4">
            <div className="p-3 rounded-lg bg-primary/5 border border-primary/20">
              <div className="flex items-center gap-2 text-primary mb-2">
                <Sparkles className="w-4 h-4" />
                <span className="text-sm font-medium">AI Edit</span>
              </div>
              <p className="text-xs text-muted-foreground mb-3">
                Describe what you want to change in natural language
              </p>
              <div className="flex gap-2">
                <Input
                  value={customPrompt}
                  onChange={(e) => setCustomPrompt(e.target.value)}
                  placeholder="Make it more modern..."
                  className="text-sm"
                  onKeyDown={(e) => e.key === "Enter" && handleCustomEdit()}
                />
                <Button size="icon" onClick={handleCustomEdit}>
                  <Send className="w-4 h-4" />
                </Button>
              </div>
            </div>

            <div className="space-y-2">
              <Label className="text-xs">Current Selector</Label>
              <code className="block text-xs bg-muted p-2 rounded-md text-muted-foreground">
                {element.selector}
              </code>
            </div>
          </TabsContent>
        </Tabs>
      </ScrollArea>

      {/* Footer */}
      <div className="p-4 border-t border-border">
        <Button className="w-full gap-2" onClick={() => onApplyChanges("Apply all pending changes")}>
          <Sparkles className="w-4 h-4" />
          Apply with AI
        </Button>
      </div>
    </motion.div>
  );
}
