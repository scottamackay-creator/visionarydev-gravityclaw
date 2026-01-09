import { Label } from "@/components/ui/label";
import { Input } from "@/components/ui/input";
import { Slider } from "@/components/ui/slider";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Separator } from "@/components/ui/separator";
import { 
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import type { CanvasElement } from "./EditorCanvas";

interface PropertiesPanelProps {
  selectedElement: CanvasElement | null;
  onUpdateElement: (id: string, updates: Partial<CanvasElement>) => void;
}

export function PropertiesPanel({ selectedElement, onUpdateElement }: PropertiesPanelProps) {
  if (!selectedElement) {
    return (
      <div className="h-full flex flex-col">
        <div className="p-4 border-b border-border">
          <h3 className="font-semibold text-sm text-foreground">Properties</h3>
        </div>
        <div className="flex-1 flex items-center justify-center p-4">
          <p className="text-sm text-muted-foreground text-center">
            Select an element to edit its properties
          </p>
        </div>
      </div>
    );
  }

  const updateStyle = (key: string, value: string) => {
    onUpdateElement(selectedElement.id, {
      styles: { ...selectedElement.styles, [key]: value },
    });
  };

  return (
    <div className="h-full flex flex-col">
      <div className="p-4 border-b border-border">
        <h3 className="font-semibold text-sm text-foreground">Properties</h3>
        <p className="text-xs text-muted-foreground mt-1">
          {selectedElement.type.charAt(0).toUpperCase() + selectedElement.type.slice(1)}
        </p>
      </div>

      <ScrollArea className="flex-1">
        <div className="p-4 space-y-6">
          {/* Content */}
          <div className="space-y-3">
            <Label className="text-xs font-medium text-muted-foreground uppercase tracking-wide">
              Content
            </Label>
            <Input
              value={selectedElement.content}
              onChange={(e) =>
                onUpdateElement(selectedElement.id, { content: e.target.value })
              }
              className="h-9"
            />
          </div>

          <Separator />

          {/* Typography */}
          <div className="space-y-3">
            <Label className="text-xs font-medium text-muted-foreground uppercase tracking-wide">
              Typography
            </Label>
            
            <div className="space-y-2">
              <Label className="text-xs">Font Size</Label>
              <Select
                value={selectedElement.styles.fontSize || "base"}
                onValueChange={(value) => updateStyle("fontSize", value)}
              >
                <SelectTrigger className="h-9">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="xs">Extra Small</SelectItem>
                  <SelectItem value="sm">Small</SelectItem>
                  <SelectItem value="base">Base</SelectItem>
                  <SelectItem value="lg">Large</SelectItem>
                  <SelectItem value="xl">Extra Large</SelectItem>
                  <SelectItem value="2xl">2XL</SelectItem>
                  <SelectItem value="3xl">3XL</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-2">
              <Label className="text-xs">Font Weight</Label>
              <Select
                value={selectedElement.styles.fontWeight || "normal"}
                onValueChange={(value) => updateStyle("fontWeight", value)}
              >
                <SelectTrigger className="h-9">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="normal">Normal</SelectItem>
                  <SelectItem value="medium">Medium</SelectItem>
                  <SelectItem value="semibold">Semi Bold</SelectItem>
                  <SelectItem value="bold">Bold</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-2">
              <Label className="text-xs">Text Align</Label>
              <Select
                value={selectedElement.styles.textAlign || "left"}
                onValueChange={(value) => updateStyle("textAlign", value)}
              >
                <SelectTrigger className="h-9">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="left">Left</SelectItem>
                  <SelectItem value="center">Center</SelectItem>
                  <SelectItem value="right">Right</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>

          <Separator />

          {/* Spacing */}
          <div className="space-y-3">
            <Label className="text-xs font-medium text-muted-foreground uppercase tracking-wide">
              Spacing
            </Label>
            
            <div className="space-y-2">
              <Label className="text-xs">Padding</Label>
              <Slider
                value={[parseInt(selectedElement.styles.padding || "0")]}
                onValueChange={([value]) => updateStyle("padding", `${value}`)}
                max={64}
                step={4}
                className="w-full"
              />
            </div>

            <div className="space-y-2">
              <Label className="text-xs">Margin</Label>
              <Slider
                value={[parseInt(selectedElement.styles.margin || "0")]}
                onValueChange={([value]) => updateStyle("margin", `${value}`)}
                max={64}
                step={4}
                className="w-full"
              />
            </div>
          </div>

          <Separator />

          {/* Appearance */}
          <div className="space-y-3">
            <Label className="text-xs font-medium text-muted-foreground uppercase tracking-wide">
              Appearance
            </Label>
            
            <div className="space-y-2">
              <Label className="text-xs">Background Color</Label>
              <Input
                type="color"
                value={selectedElement.styles.backgroundColor || "#ffffff"}
                onChange={(e) => updateStyle("backgroundColor", e.target.value)}
                className="h-9 w-full"
              />
            </div>

            <div className="space-y-2">
              <Label className="text-xs">Border Radius</Label>
              <Slider
                value={[parseInt(selectedElement.styles.borderRadius || "0")]}
                onValueChange={([value]) => updateStyle("borderRadius", `${value}`)}
                max={32}
                step={2}
                className="w-full"
              />
            </div>
          </div>
        </div>
      </ScrollArea>
    </div>
  );
}
