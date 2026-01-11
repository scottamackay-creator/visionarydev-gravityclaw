import { useState } from "react";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Collapsible,
  CollapsibleContent,
  CollapsibleTrigger,
} from "@/components/ui/collapsible";
import { 
  Search, 
  ChevronDown, 
  Type, 
  Image, 
  Square, 
  Layout, 
  FormInput,
  List,
  Table,
  Navigation,
  LayoutGrid
} from "lucide-react";
import { cn } from "@/lib/utils";

interface Component {
  id: string;
  name: string;
  icon: typeof Type;
  prompt: string;
}

interface Category {
  id: string;
  name: string;
  icon: typeof Layout;
  components: Component[];
}

const COMPONENT_CATEGORIES: Category[] = [
  {
    id: 'text',
    name: 'Text',
    icon: Type,
    components: [
      { id: 'heading', name: 'Heading', icon: Type, prompt: 'Add a heading with the text' },
      { id: 'paragraph', name: 'Paragraph', icon: Type, prompt: 'Add a paragraph of text' },
      { id: 'quote', name: 'Quote', icon: Type, prompt: 'Add a blockquote' },
    ]
  },
  {
    id: 'layout',
    name: 'Layout',
    icon: Layout,
    components: [
      { id: 'section', name: 'Section', icon: Square, prompt: 'Add a new section' },
      { id: 'grid', name: 'Grid', icon: LayoutGrid, prompt: 'Add a grid layout' },
      { id: 'card', name: 'Card', icon: Square, prompt: 'Add a card component' },
      { id: 'hero', name: 'Hero', icon: Layout, prompt: 'Add a hero section' },
    ]
  },
  {
    id: 'media',
    name: 'Media',
    icon: Image,
    components: [
      { id: 'image', name: 'Image', icon: Image, prompt: 'Add an image placeholder' },
      { id: 'gallery', name: 'Gallery', icon: LayoutGrid, prompt: 'Add an image gallery' },
      { id: 'video', name: 'Video', icon: Square, prompt: 'Add a video embed' },
    ]
  },
  {
    id: 'forms',
    name: 'Forms',
    icon: FormInput,
    components: [
      { id: 'input', name: 'Input', icon: FormInput, prompt: 'Add a text input field' },
      { id: 'button', name: 'Button', icon: Square, prompt: 'Add a button' },
      { id: 'form', name: 'Contact Form', icon: FormInput, prompt: 'Add a contact form' },
      { id: 'newsletter', name: 'Newsletter', icon: FormInput, prompt: 'Add a newsletter signup form' },
    ]
  },
  {
    id: 'navigation',
    name: 'Navigation',
    icon: Navigation,
    components: [
      { id: 'navbar', name: 'Navbar', icon: Navigation, prompt: 'Add a navigation bar' },
      { id: 'footer', name: 'Footer', icon: Layout, prompt: 'Add a footer' },
      { id: 'breadcrumb', name: 'Breadcrumb', icon: Navigation, prompt: 'Add breadcrumb navigation' },
    ]
  },
  {
    id: 'data',
    name: 'Data Display',
    icon: Table,
    components: [
      { id: 'list', name: 'List', icon: List, prompt: 'Add a list' },
      { id: 'table', name: 'Table', icon: Table, prompt: 'Add a data table' },
      { id: 'stats', name: 'Stats', icon: LayoutGrid, prompt: 'Add a statistics section' },
      { id: 'pricing', name: 'Pricing', icon: Table, prompt: 'Add a pricing table' },
    ]
  },
];

interface ComponentsPanelProps {
  onAddComponent?: (prompt: string) => void;
}

export function ComponentsPanel({ onAddComponent }: ComponentsPanelProps) {
  const [searchQuery, setSearchQuery] = useState("");
  const [expandedCategories, setExpandedCategories] = useState<string[]>(['text', 'layout']);

  const toggleCategory = (categoryId: string) => {
    setExpandedCategories(prev => 
      prev.includes(categoryId)
        ? prev.filter(id => id !== categoryId)
        : [...prev, categoryId]
    );
  };

  const filteredCategories = COMPONENT_CATEGORIES.map(category => ({
    ...category,
    components: category.components.filter(component =>
      component.name.toLowerCase().includes(searchQuery.toLowerCase())
    )
  })).filter(category => category.components.length > 0);

  const handleAddComponent = (component: Component) => {
    if (onAddComponent) {
      onAddComponent(component.prompt);
    }
  };

  return (
    <div className="h-full flex flex-col bg-background">
      {/* Header */}
      <div className="shrink-0 border-b border-border px-3 py-3 bg-card/50">
        <h3 className="font-semibold text-sm mb-2">Components</h3>
        <div className="relative">
          <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
          <Input
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search components..."
            className="h-8 pl-9 text-sm"
          />
        </div>
      </div>

      {/* Component List */}
      <ScrollArea className="flex-1 min-h-0">
        <div className="p-2 space-y-1">
          {filteredCategories.map(category => (
            <Collapsible
              key={category.id}
              open={expandedCategories.includes(category.id)}
              onOpenChange={() => toggleCategory(category.id)}
            >
              <CollapsibleTrigger asChild>
                <Button
                  variant="ghost"
                  className="w-full justify-between h-9 px-2 text-sm font-medium"
                >
                  <div className="flex items-center gap-2">
                    <category.icon className="w-4 h-4 text-muted-foreground" />
                    <span>{category.name}</span>
                  </div>
                  <ChevronDown 
                    className={cn(
                      "w-4 h-4 text-muted-foreground transition-transform",
                      expandedCategories.includes(category.id) && "rotate-180"
                    )} 
                  />
                </Button>
              </CollapsibleTrigger>
              <CollapsibleContent className="pl-4 space-y-0.5">
                {category.components.map(component => (
                  <Button
                    key={component.id}
                    variant="ghost"
                    size="sm"
                    className="w-full justify-start h-8 gap-2 text-xs font-normal"
                    onClick={() => handleAddComponent(component)}
                    draggable
                    onDragStart={(e) => {
                      e.dataTransfer.setData('component', JSON.stringify(component));
                    }}
                  >
                    <component.icon className="w-3.5 h-3.5 text-muted-foreground" />
                    {component.name}
                  </Button>
                ))}
              </CollapsibleContent>
            </Collapsible>
          ))}
        </div>
      </ScrollArea>

      {/* Footer Tip */}
      <div className="shrink-0 border-t border-border px-3 py-2 bg-muted/30">
        <p className="text-[10px] text-muted-foreground text-center">
          Click to add • Drag to position
        </p>
      </div>
    </div>
  );
}
