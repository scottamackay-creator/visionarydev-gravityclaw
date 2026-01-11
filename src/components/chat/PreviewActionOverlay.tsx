import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { 
  Palette, 
  Type, 
  Move, 
  Maximize2, 
  Minimize2,
  Sparkles,
  Sun,
  Moon,
  Plus,
  Minus,
  ArrowUp,
  ArrowDown,
  Zap,
  X
} from 'lucide-react';
import { cn } from '@/lib/utils';

interface QuickAction {
  id: string;
  label: string;
  icon: React.ElementType;
  prompt: string;
  category: 'style' | 'spacing' | 'size' | 'effect';
}

const QUICK_ACTIONS: QuickAction[] = [
  // Style
  { id: 'darker', label: 'Make darker', icon: Moon, prompt: 'Make the overall design darker with deeper colors', category: 'style' },
  { id: 'lighter', label: 'Make lighter', icon: Sun, prompt: 'Make the overall design lighter and brighter', category: 'style' },
  { id: 'colorful', label: 'More colorful', icon: Palette, prompt: 'Add more vibrant, colorful accents to the design', category: 'style' },
  { id: 'minimal', label: 'More minimal', icon: Minimize2, prompt: 'Simplify the design - remove visual clutter, use more whitespace', category: 'style' },
  
  // Spacing
  { id: 'more-space', label: 'More spacing', icon: Plus, prompt: 'Add more breathing room with increased padding and margins', category: 'spacing' },
  { id: 'less-space', label: 'Less spacing', icon: Minus, prompt: 'Make the layout more compact with reduced spacing', category: 'spacing' },
  { id: 'center', label: 'Center content', icon: Move, prompt: 'Center all main content and improve alignment', category: 'spacing' },
  
  // Size
  { id: 'bigger-text', label: 'Bigger text', icon: ArrowUp, prompt: 'Increase font sizes for better readability', category: 'size' },
  { id: 'smaller-text', label: 'Smaller text', icon: ArrowDown, prompt: 'Reduce font sizes for a more refined look', category: 'size' },
  { id: 'bigger-buttons', label: 'Bigger buttons', icon: Maximize2, prompt: 'Make buttons larger and more prominent', category: 'size' },
  
  // Effects
  { id: 'add-shadow', label: 'Add shadows', icon: Sparkles, prompt: 'Add subtle shadows and depth to elements', category: 'effect' },
  { id: 'add-animation', label: 'Add animations', icon: Zap, prompt: 'Add smooth hover animations and transitions', category: 'effect' },
];

interface PreviewActionOverlayProps {
  isVisible: boolean;
  onAction: (prompt: string) => void;
  onClose: () => void;
  isLoading?: boolean;
}

export function PreviewActionOverlay({ 
  isVisible, 
  onAction, 
  onClose,
  isLoading 
}: PreviewActionOverlayProps) {
  const [activeCategory, setActiveCategory] = useState<'style' | 'spacing' | 'size' | 'effect'>('style');
  
  if (!isVisible) return null;

  const categories = [
    { id: 'style' as const, label: 'Style', icon: Palette },
    { id: 'spacing' as const, label: 'Spacing', icon: Move },
    { id: 'size' as const, label: 'Size', icon: Type },
    { id: 'effect' as const, label: 'Effects', icon: Sparkles },
  ];

  const filteredActions = QUICK_ACTIONS.filter(a => a.category === activeCategory);

  return (
    <div className="absolute inset-x-0 bottom-0 z-20 animate-in slide-in-from-bottom-4 duration-300">
      {/* Overlay Header */}
      <div className="bg-gradient-to-t from-background via-background/95 to-transparent pt-8 pb-2 px-4">
        <div className="flex items-center justify-between mb-3">
          <div className="flex items-center gap-2">
            <Sparkles className="w-4 h-4 text-primary" />
            <span className="text-sm font-medium">Quick Modifications</span>
          </div>
          <Button
            variant="ghost"
            size="sm"
            className="h-7 w-7 p-0"
            onClick={onClose}
          >
            <X className="w-4 h-4" />
          </Button>
        </div>

        {/* Category Tabs */}
        <div className="flex gap-1 mb-3">
          {categories.map(cat => {
            const Icon = cat.icon;
            return (
              <Button
                key={cat.id}
                variant={activeCategory === cat.id ? 'default' : 'ghost'}
                size="sm"
                className={cn(
                  "h-8 gap-1.5 text-xs",
                  activeCategory === cat.id && "bg-primary text-primary-foreground"
                )}
                onClick={() => setActiveCategory(cat.id)}
              >
                <Icon className="w-3.5 h-3.5" />
                {cat.label}
              </Button>
            );
          })}
        </div>

        {/* Actions Grid */}
        <div className="grid grid-cols-2 sm:grid-cols-3 gap-2 pb-2">
          {filteredActions.map(action => {
            const Icon = action.icon;
            return (
              <Button
                key={action.id}
                variant="outline"
                size="sm"
                disabled={isLoading}
                className="h-10 gap-2 justify-start text-xs hover:bg-primary/10 hover:border-primary/50 transition-all"
                onClick={() => onAction(action.prompt)}
              >
                <Icon className="w-4 h-4 text-primary" />
                {action.label}
              </Button>
            );
          })}
        </div>
      </div>
    </div>
  );
}
