import { useState } from "react";
import { cn } from "@/lib/utils";
import { Trash2, Move, Settings } from "lucide-react";
import { Button } from "@/components/ui/button";

export interface CanvasElement {
  id: string;
  type: string;
  content: string;
  styles: Record<string, string>;
  position: { x: number; y: number };
}

interface EditorCanvasProps {
  elements: CanvasElement[];
  selectedElement: string | null;
  onSelectElement: (id: string | null) => void;
  onDropElement: (type: string, position: { x: number; y: number }, content?: string) => void;
  onDeleteElement: (id: string) => void;
  onUpdateElement: (id: string, updates: Partial<CanvasElement>) => void;
}

const defaultContent: Record<string, string> = {
  heading: "New Heading",
  paragraph: "This is a paragraph. Click to edit.",
  button: "Click Me",
  image: "https://via.placeholder.com/300x200",
  container: "",
  grid: "",
  section: "",
  input: "Input placeholder",
  textarea: "Textarea content",
  checkbox: "Checkbox label",
  list: "List item",
  "card-list": "",
};

export function EditorCanvas({
  elements,
  selectedElement,
  onSelectElement,
  onDropElement,
  onDeleteElement,
  onUpdateElement,
}: EditorCanvasProps) {
  const [isDragOver, setIsDragOver] = useState(false);

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragOver(true);
  };

  const handleDragLeave = () => {
    setIsDragOver(false);
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragOver(false);
    
    const rect = e.currentTarget.getBoundingClientRect();
    const x = e.clientX - rect.left;
    const y = e.clientY - rect.top;
    
    // Check if it's an asset drop (image from assets panel)
    const assetUrl = e.dataTransfer.getData("application/asset-url");
    if (assetUrl) {
      onDropElement("image", { x, y }, assetUrl);
      return;
    }
    
    // Get the component type from dataTransfer or use a default
    const componentType = e.dataTransfer.getData("text/plain") || "paragraph";
    onDropElement(componentType, { x, y });
  };

  const renderElement = (element: CanvasElement) => {
    const isSelected = selectedElement === element.id;
    
    const baseClasses = cn(
      "relative group transition-all duration-200",
      isSelected && "ring-2 ring-primary ring-offset-2 ring-offset-background"
    );

    const contentEditable = ["heading", "paragraph", "button"].includes(element.type);

    const handleContentChange = (e: React.FormEvent<HTMLElement>) => {
      const newContent = e.currentTarget.textContent || "";
      onUpdateElement(element.id, { content: newContent });
    };

    let elementContent;
    switch (element.type) {
      case "heading":
        elementContent = (
          <h2
            contentEditable={isSelected}
            suppressContentEditableWarning
            onBlur={handleContentChange}
            className="text-2xl font-bold text-foreground outline-none"
          >
            {element.content}
          </h2>
        );
        break;
      case "paragraph":
        elementContent = (
          <p
            contentEditable={isSelected}
            suppressContentEditableWarning
            onBlur={handleContentChange}
            className="text-muted-foreground outline-none"
          >
            {element.content}
          </p>
        );
        break;
      case "button":
        elementContent = (
          <button className="px-4 py-2 bg-primary text-primary-foreground rounded-md hover:bg-primary/90">
            {element.content}
          </button>
        );
        break;
      case "image":
        elementContent = (
          <img
            src={element.content}
            alt="Element"
            className="max-w-full h-auto rounded-md"
          />
        );
        break;
      case "container":
        elementContent = (
          <div className="min-h-[100px] border-2 border-dashed border-border rounded-lg p-4">
            <p className="text-muted-foreground text-sm text-center">Container</p>
          </div>
        );
        break;
      case "input":
        elementContent = (
          <input
            type="text"
            placeholder={element.content}
            className="w-full px-3 py-2 border border-border rounded-md bg-background"
          />
        );
        break;
      default:
        elementContent = (
          <div className="p-4 bg-muted rounded-md">
            <p className="text-muted-foreground text-sm">{element.type}</p>
          </div>
        );
    }

    return (
      <div
        key={element.id}
        className={baseClasses}
        onClick={(e) => {
          e.stopPropagation();
          onSelectElement(element.id);
        }}
      >
        {elementContent}
        
        {/* Element controls */}
        {isSelected && (
          <div className="absolute -top-10 left-0 flex items-center gap-1 bg-card border border-border rounded-md p-1 shadow-lg">
            <Button variant="ghost" size="icon" className="h-7 w-7">
              <Move className="w-3 h-3" />
            </Button>
            <Button variant="ghost" size="icon" className="h-7 w-7">
              <Settings className="w-3 h-3" />
            </Button>
            <Button
              variant="ghost"
              size="icon"
              className="h-7 w-7 text-destructive hover:text-destructive"
              onClick={(e) => {
                e.stopPropagation();
                onDeleteElement(element.id);
              }}
            >
              <Trash2 className="w-3 h-3" />
            </Button>
          </div>
        )}
      </div>
    );
  };

  return (
    <div
      className={cn(
        "flex-1 bg-background rounded-lg border-2 border-dashed transition-colors overflow-auto",
        isDragOver ? "border-primary bg-primary/5" : "border-border"
      )}
      onDragOver={handleDragOver}
      onDragLeave={handleDragLeave}
      onDrop={handleDrop}
      onClick={() => onSelectElement(null)}
    >
      {elements.length === 0 ? (
        <div className="h-full flex items-center justify-center">
          <div className="text-center p-8">
            <div className="w-16 h-16 rounded-full bg-muted flex items-center justify-center mx-auto mb-4">
              <Move className="w-8 h-8 text-muted-foreground" />
            </div>
            <h3 className="text-lg font-medium text-foreground mb-2">
              Drag components here
            </h3>
            <p className="text-sm text-muted-foreground max-w-sm">
              Build your layout by dragging components from the sidebar or use AI to generate them.
            </p>
          </div>
        </div>
      ) : (
        <div className="p-6 space-y-4">
          {elements.map(renderElement)}
        </div>
      )}
    </div>
  );
}

export { defaultContent };
