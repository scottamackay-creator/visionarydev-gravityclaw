import { useState } from 'react';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import {
  Search,
  Type,
  Image,
  Square,
  Columns,
  LayoutGrid,
  FormInput,
  Link,
  List,
  Table,
  ChevronDown,
  ChevronRight,
  Box,
  CircleDot,
  ToggleLeft,
  Calendar,
  Film,
  MapPin,
  Star,
  PieChart,
  Navigation,
  CreditCard,
  MessageSquare,
  Users,
  ShoppingCart,
} from 'lucide-react';
import { cn } from '@/lib/utils';

interface ElementCategory {
  name: string;
  icon: React.ElementType;
  elements: {
    type: string;
    label: string;
    icon: React.ElementType;
    defaultContent: string;
  }[];
}

const ELEMENT_CATEGORIES: ElementCategory[] = [
  {
    name: 'Layout',
    icon: LayoutGrid,
    elements: [
      { type: 'container', label: 'Container', icon: Square, defaultContent: '' },
      { type: 'grid', label: 'Grid', icon: LayoutGrid, defaultContent: '' },
      { type: 'columns', label: 'Columns', icon: Columns, defaultContent: '' },
      { type: 'section', label: 'Section', icon: Box, defaultContent: '' },
    ],
  },
  {
    name: 'Typography',
    icon: Type,
    elements: [
      { type: 'heading', label: 'Heading', icon: Type, defaultContent: 'Heading' },
      { type: 'paragraph', label: 'Paragraph', icon: Type, defaultContent: 'Your text here...' },
      { type: 'text', label: 'Text', icon: Type, defaultContent: 'Text' },
      { type: 'link', label: 'Link', icon: Link, defaultContent: 'Click here' },
      { type: 'list', label: 'List', icon: List, defaultContent: '• Item 1\n• Item 2\n• Item 3' },
    ],
  },
  {
    name: 'Media',
    icon: Image,
    elements: [
      { type: 'image', label: 'Image', icon: Image, defaultContent: '' },
      { type: 'video', label: 'Video', icon: Film, defaultContent: '' },
      { type: 'gallery', label: 'Gallery', icon: LayoutGrid, defaultContent: '' },
      { type: 'map', label: 'Map', icon: MapPin, defaultContent: '' },
    ],
  },
  {
    name: 'Forms',
    icon: FormInput,
    elements: [
      { type: 'input', label: 'Text Input', icon: FormInput, defaultContent: '' },
      { type: 'textarea', label: 'Textarea', icon: FormInput, defaultContent: '' },
      { type: 'select', label: 'Select', icon: ChevronDown, defaultContent: '' },
      { type: 'checkbox', label: 'Checkbox', icon: Square, defaultContent: 'Check me' },
      { type: 'radio', label: 'Radio', icon: CircleDot, defaultContent: 'Option' },
      { type: 'toggle', label: 'Toggle', icon: ToggleLeft, defaultContent: '' },
      { type: 'datepicker', label: 'Date Picker', icon: Calendar, defaultContent: '' },
      { type: 'button', label: 'Button', icon: Square, defaultContent: 'Click Me' },
    ],
  },
  {
    name: 'Data',
    icon: Table,
    elements: [
      { type: 'table', label: 'Table', icon: Table, defaultContent: '' },
      { type: 'chart', label: 'Chart', icon: PieChart, defaultContent: '' },
      { type: 'stats', label: 'Stats', icon: Star, defaultContent: '' },
    ],
  },
  {
    name: 'Navigation',
    icon: Navigation,
    elements: [
      { type: 'navbar', label: 'Navbar', icon: Navigation, defaultContent: '' },
      { type: 'sidebar', label: 'Sidebar', icon: Columns, defaultContent: '' },
      { type: 'breadcrumb', label: 'Breadcrumb', icon: ChevronRight, defaultContent: 'Home > Page' },
      { type: 'tabs', label: 'Tabs', icon: Square, defaultContent: '' },
    ],
  },
  {
    name: 'Content Blocks',
    icon: Box,
    elements: [
      { type: 'hero', label: 'Hero', icon: Box, defaultContent: 'Hero Section' },
      { type: 'feature', label: 'Feature', icon: Star, defaultContent: 'Feature' },
      { type: 'testimonial', label: 'Testimonial', icon: MessageSquare, defaultContent: '' },
      { type: 'pricing', label: 'Pricing', icon: CreditCard, defaultContent: '' },
      { type: 'team', label: 'Team', icon: Users, defaultContent: '' },
      { type: 'cta', label: 'CTA', icon: Square, defaultContent: 'Get Started' },
    ],
  },
  {
    name: 'E-commerce',
    icon: ShoppingCart,
    elements: [
      { type: 'product-card', label: 'Product Card', icon: ShoppingCart, defaultContent: '' },
      { type: 'cart', label: 'Cart', icon: ShoppingCart, defaultContent: '' },
      { type: 'checkout', label: 'Checkout', icon: CreditCard, defaultContent: '' },
    ],
  },
];

interface ElementPaletteProps {
  onAddElement: (type: string, content: string) => void;
}

export function ElementPalette({ onAddElement }: ElementPaletteProps) {
  const [searchQuery, setSearchQuery] = useState('');
  const [expandedCategories, setExpandedCategories] = useState<Set<string>>(
    new Set(ELEMENT_CATEGORIES.map(c => c.name))
  );

  const toggleCategory = (name: string) => {
    setExpandedCategories(prev => {
      const next = new Set(prev);
      if (next.has(name)) {
        next.delete(name);
      } else {
        next.add(name);
      }
      return next;
    });
  };

  const filteredCategories = ELEMENT_CATEGORIES.map(category => ({
    ...category,
    elements: category.elements.filter(el =>
      el.label.toLowerCase().includes(searchQuery.toLowerCase()) ||
      el.type.toLowerCase().includes(searchQuery.toLowerCase())
    ),
  })).filter(category => category.elements.length > 0);

  return (
    <div className="h-full flex flex-col">
      <div className="p-3 border-b border-border">
        <div className="relative">
          <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
          <Input
            placeholder="Search elements..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="pl-8 h-8 text-sm"
          />
        </div>
      </div>

      <ScrollArea className="flex-1">
        <div className="p-2">
          {filteredCategories.map(category => (
            <div key={category.name} className="mb-2">
              <Button
                variant="ghost"
                onClick={() => toggleCategory(category.name)}
                className="w-full justify-start h-8 px-2 gap-2 font-medium text-sm"
              >
                {expandedCategories.has(category.name) ? (
                  <ChevronDown className="w-4 h-4" />
                ) : (
                  <ChevronRight className="w-4 h-4" />
                )}
                <category.icon className="w-4 h-4" />
                {category.name}
              </Button>

              {expandedCategories.has(category.name) && (
                <div className="grid grid-cols-2 gap-1 mt-1 pl-2">
                  {category.elements.map(element => (
                    <Button
                      key={element.type}
                      variant="outline"
                      onClick={() => onAddElement(element.type, element.defaultContent)}
                      className={cn(
                        "h-auto py-2 px-2 flex flex-col items-center gap-1.5",
                        "hover:border-primary hover:bg-primary/5"
                      )}
                    >
                      <element.icon className="w-5 h-5" />
                      <span className="text-[10px] font-normal">{element.label}</span>
                    </Button>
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
