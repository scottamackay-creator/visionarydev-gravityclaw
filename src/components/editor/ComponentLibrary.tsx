import { useState } from "react";
import { 
  Type, 
  Image, 
  Square, 
  Layout, 
  FormInput, 
  List, 
  Grid3X3,
  ChevronDown,
  ChevronRight,
  GripVertical
} from "lucide-react";
import { cn } from "@/lib/utils";
import { ScrollArea } from "@/components/ui/scroll-area";

interface ComponentItem {
  id: string;
  name: string;
  icon: React.ReactNode;
  category: string;
}

const componentCategories = [
  {
    name: "Basic",
    components: [
      { id: "heading", name: "Heading", icon: <Type className="w-4 h-4" /> },
      { id: "paragraph", name: "Paragraph", icon: <Type className="w-4 h-4" /> },
      { id: "image", name: "Image", icon: <Image className="w-4 h-4" /> },
      { id: "button", name: "Button", icon: <Square className="w-4 h-4" /> },
    ],
  },
  {
    name: "Layout",
    components: [
      { id: "container", name: "Container", icon: <Layout className="w-4 h-4" /> },
      { id: "grid", name: "Grid", icon: <Grid3X3 className="w-4 h-4" /> },
      { id: "section", name: "Section", icon: <Square className="w-4 h-4" /> },
    ],
  },
  {
    name: "Forms",
    components: [
      { id: "input", name: "Input", icon: <FormInput className="w-4 h-4" /> },
      { id: "textarea", name: "Textarea", icon: <FormInput className="w-4 h-4" /> },
      { id: "checkbox", name: "Checkbox", icon: <Square className="w-4 h-4" /> },
    ],
  },
  {
    name: "Lists",
    components: [
      { id: "list", name: "List", icon: <List className="w-4 h-4" /> },
      { id: "card-list", name: "Card List", icon: <Grid3X3 className="w-4 h-4" /> },
    ],
  },
];

interface ComponentLibraryProps {
  onDragStart: (component: ComponentItem) => void;
}

export function ComponentLibrary({ onDragStart }: ComponentLibraryProps) {
  const [expandedCategories, setExpandedCategories] = useState<string[]>(["Basic", "Layout"]);

  const toggleCategory = (categoryName: string) => {
    setExpandedCategories((prev) =>
      prev.includes(categoryName)
        ? prev.filter((c) => c !== categoryName)
        : [...prev, categoryName]
    );
  };

  return (
    <div className="h-full flex flex-col">
      <div className="p-4 border-b border-border">
        <h3 className="font-semibold text-sm text-foreground">Components</h3>
        <p className="text-xs text-muted-foreground mt-1">Drag to canvas</p>
      </div>
      
      <ScrollArea className="flex-1">
        <div className="p-2 space-y-1">
          {componentCategories.map((category) => (
            <div key={category.name} className="rounded-lg overflow-hidden">
              <button
                onClick={() => toggleCategory(category.name)}
                className="w-full flex items-center gap-2 p-2 text-sm font-medium text-foreground hover:bg-muted rounded-md transition-colors"
              >
                {expandedCategories.includes(category.name) ? (
                  <ChevronDown className="w-4 h-4 text-muted-foreground" />
                ) : (
                  <ChevronRight className="w-4 h-4 text-muted-foreground" />
                )}
                {category.name}
              </button>

              {expandedCategories.includes(category.name) && (
                <div className="pl-4 space-y-1 pb-2">
                  {category.components.map((component) => (
                    <div
                      key={component.id}
                      draggable
                      onDragStart={() => onDragStart({ ...component, category: category.name })}
                      className={cn(
                        "flex items-center gap-2 p-2 text-sm rounded-md cursor-grab",
                        "text-muted-foreground hover:text-foreground",
                        "bg-background hover:bg-muted border border-transparent hover:border-border",
                        "transition-all duration-200"
                      )}
                    >
                      <GripVertical className="w-3 h-3 text-muted-foreground/50" />
                      {component.icon}
                      <span>{component.name}</span>
                    </div>
                  ))}
                </div>
              )}
            </div>
          ))}
        </div>
      </ScrollArea>
    </div>
  );
}
