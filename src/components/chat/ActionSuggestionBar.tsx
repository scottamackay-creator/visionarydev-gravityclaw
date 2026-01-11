import { useState, useEffect, useMemo } from 'react';
import { Button } from '@/components/ui/button';
import { ScrollArea, ScrollBar } from '@/components/ui/scroll-area';
import { 
  Palette, 
  Layout, 
  Type, 
  Smartphone, 
  Sparkles,
  Image,
  Moon,
  Zap,
  MessageSquare,
  DollarSign,
  Users,
  Star,
  Shield,
  Search
} from 'lucide-react';
import { cn } from '@/lib/utils';

interface ActionSuggestion {
  id: string;
  label: string;
  prompt: string;
  icon: React.ElementType;
  category: 'design' | 'content' | 'features' | 'polish';
}

// Context-aware suggestions based on what's in the preview
const ALL_SUGGESTIONS: ActionSuggestion[] = [
  // Design
  { id: 'colors', label: 'Change colors', prompt: 'Change the color scheme to something more modern and vibrant', icon: Palette, category: 'design' },
  { id: 'layout', label: 'Adjust layout', prompt: 'Improve the layout with better spacing and alignment', icon: Layout, category: 'design' },
  { id: 'typography', label: 'Better fonts', prompt: 'Use more modern, professional typography with better font hierarchy', icon: Type, category: 'design' },
  { id: 'dark-mode', label: 'Add dark mode', prompt: 'Add a dark mode toggle with a beautiful dark theme', icon: Moon, category: 'design' },
  { id: 'images', label: 'Add images', prompt: 'Add relevant placeholder images to make it more visual', icon: Image, category: 'design' },
  
  // Content
  { id: 'pricing', label: 'Add pricing', prompt: 'Add a professional pricing section with 3 tiers', icon: DollarSign, category: 'content' },
  { id: 'testimonials', label: 'Add testimonials', prompt: 'Add a testimonials section with customer reviews', icon: MessageSquare, category: 'content' },
  { id: 'features', label: 'Add features', prompt: 'Add a features section showcasing the main benefits', icon: Star, category: 'content' },
  { id: 'team', label: 'Add team', prompt: 'Add a team section with team member profiles', icon: Users, category: 'content' },
  { id: 'cta', label: 'Stronger CTA', prompt: 'Make the call-to-action more prominent and compelling', icon: Zap, category: 'content' },
  
  // Features
  { id: 'mobile', label: 'Mobile menu', prompt: 'Add a hamburger mobile menu that works perfectly on phones', icon: Smartphone, category: 'features' },
  { id: 'animations', label: 'Add animations', prompt: 'Add smooth scroll animations and hover effects', icon: Sparkles, category: 'features' },
  { id: 'contact', label: 'Contact form', prompt: 'Add a working contact form with validation', icon: MessageSquare, category: 'features' },
  
  // Polish
  { id: 'seo', label: 'Improve SEO', prompt: 'Optimize the SEO with better meta tags, heading structure, and accessibility', icon: Search, category: 'polish' },
  { id: 'security', label: 'Security check', prompt: 'Review and improve the security of all links and scripts', icon: Shield, category: 'polish' },
];

interface ActionSuggestionBarProps {
  previewContent?: string;
  onSuggestionClick: (prompt: string) => void;
  isLoading?: boolean;
  className?: string;
}

export function ActionSuggestionBar({ 
  previewContent, 
  onSuggestionClick, 
  isLoading,
  className 
}: ActionSuggestionBarProps) {
  const [visibleCategory, setVisibleCategory] = useState<string | null>(null);

  // Analyze preview to determine relevant suggestions
  const relevantSuggestions = useMemo(() => {
    if (!previewContent) return ALL_SUGGESTIONS.slice(0, 6);

    const content = previewContent.toLowerCase();
    const suggestions: ActionSuggestion[] = [];

    // Check what's missing and suggest adding it
    if (!content.includes('pricing') && !content.includes('$')) {
      suggestions.push(ALL_SUGGESTIONS.find(s => s.id === 'pricing')!);
    }
    if (!content.includes('testimonial') && !content.includes('review')) {
      suggestions.push(ALL_SUGGESTIONS.find(s => s.id === 'testimonials')!);
    }
    if (!content.includes('hamburger') && !content.includes('mobile-menu')) {
      suggestions.push(ALL_SUGGESTIONS.find(s => s.id === 'mobile')!);
    }
    if (!content.includes('@media') || !content.includes('768px')) {
      suggestions.push(ALL_SUGGESTIONS.find(s => s.id === 'mobile')!);
    }
    if (!content.includes('animation') && !content.includes('transition')) {
      suggestions.push(ALL_SUGGESTIONS.find(s => s.id === 'animations')!);
    }
    if (!content.includes('dark') && !content.includes('theme')) {
      suggestions.push(ALL_SUGGESTIONS.find(s => s.id === 'dark-mode')!);
    }
    
    // Always suggest design improvements
    suggestions.push(
      ALL_SUGGESTIONS.find(s => s.id === 'colors')!,
      ALL_SUGGESTIONS.find(s => s.id === 'typography')!,
      ALL_SUGGESTIONS.find(s => s.id === 'cta')!
    );

    // Remove duplicates and limit
    return [...new Map(suggestions.filter(Boolean).map(s => [s.id, s])).values()].slice(0, 8);
  }, [previewContent]);

  if (isLoading) return null;

  return (
    <div className={cn("py-2", className)}>
      <div className="flex items-center gap-2 mb-2">
        <Sparkles className="w-3.5 h-3.5 text-primary" />
        <span className="text-xs font-medium text-muted-foreground">Quick improvements</span>
      </div>
      <ScrollArea className="w-full whitespace-nowrap">
        <div className="flex gap-2 pb-2">
          {relevantSuggestions.map((suggestion) => {
            const Icon = suggestion.icon;
            return (
              <Button
                key={suggestion.id}
                variant="outline"
                size="sm"
                className="shrink-0 gap-1.5 h-8 text-xs hover:bg-primary/10 hover:border-primary/50 transition-colors"
                onClick={() => onSuggestionClick(suggestion.prompt)}
              >
                <Icon className="w-3.5 h-3.5" />
                {suggestion.label}
              </Button>
            );
          })}
        </div>
        <ScrollBar orientation="horizontal" />
      </ScrollArea>
    </div>
  );
}
