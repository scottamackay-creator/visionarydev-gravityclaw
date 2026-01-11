import { useMemo } from "react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { 
  Sparkles, 
  Layout, 
  Smartphone, 
  Palette, 
  Zap, 
  Shield,
  Search,
  Plus,
  Wand2,
} from "lucide-react";
import { cn } from "@/lib/utils";

interface Suggestion {
  text: string;
  command: string;
  icon: React.ReactNode;
  category: 'add' | 'improve' | 'fix' | 'analyze';
}

interface InlineSuggestionsProps {
  currentInput: string;
  currentContent?: string;
  onSuggestionSelect: (command: string) => void;
  className?: string;
}

export function InlineSuggestions({
  currentInput,
  currentContent,
  onSuggestionSelect,
  className,
}: InlineSuggestionsProps) {
  const suggestions = useMemo(() => {
    const result: Suggestion[] = [];
    const content = currentContent?.toLowerCase() || '';
    const input = currentInput.toLowerCase();

    // Context-aware suggestions based on current content
    if (content) {
      // If has navigation but no footer
      if (content.includes('<nav') && !content.includes('<footer')) {
        result.push({
          text: 'Add footer',
          command: '/footer professional with links and social icons',
          icon: <Plus className="w-3 h-3" />,
          category: 'add',
        });
      }

      // If has hero but no features
      if (content.includes('hero') && !content.includes('feature')) {
        result.push({
          text: 'Add features section',
          command: '/features bento grid with icons',
          icon: <Layout className="w-3 h-3" />,
          category: 'add',
        });
      }

      // If no responsive styles detected
      if (!content.includes('@media') && !content.includes('clamp(')) {
        result.push({
          text: 'Make responsive',
          command: '/responsive make all sections mobile-friendly',
          icon: <Smartphone className="w-3 h-3" />,
          category: 'improve',
        });
      }

      // If no animations detected
      if (!content.includes('@keyframes') && !content.includes('transition')) {
        result.push({
          text: 'Add animations',
          command: '/animate add micro-interactions and hover effects',
          icon: <Sparkles className="w-3 h-3" />,
          category: 'improve',
        });
      }

      // Always offer analysis options
      if (content.length > 500) {
        result.push({
          text: 'Check accessibility',
          command: '/a11y run full WCAG 2.2 audit',
          icon: <Shield className="w-3 h-3" />,
          category: 'analyze',
        });
        result.push({
          text: 'Optimize performance',
          command: '/perf analyze Core Web Vitals',
          icon: <Zap className="w-3 h-3" />,
          category: 'analyze',
        });
      }

      // If has plain buttons, suggest enhancement
      if (content.includes('<button') && !content.includes('gradient')) {
        result.push({
          text: 'Enhance buttons',
          command: '/style buttons with gradient and glow effects',
          icon: <Palette className="w-3 h-3" />,
          category: 'improve',
        });
      }
    }

    // Input-based suggestions
    if (input.includes('color') || input.includes('theme')) {
      result.push({
        text: 'Aurora theme',
        command: '/theme aurora with animated gradients',
        icon: <Palette className="w-3 h-3" />,
        category: 'improve',
      });
    }

    if (input.includes('fix') || input.includes('broken') || input.includes('error')) {
      result.push({
        text: 'Auto-fix issues',
        command: '/fix analyze and repair all issues',
        icon: <Wand2 className="w-3 h-3" />,
        category: 'fix',
      });
    }

    if (input.includes('seo') || input.includes('search')) {
      result.push({
        text: 'SEO optimization',
        command: '/seo add meta tags, Open Graph, and semantic structure',
        icon: <Search className="w-3 h-3" />,
        category: 'improve',
      });
    }

    // Default suggestions when no content
    if (!content && result.length === 0) {
      result.push(
        {
          text: 'Hero section',
          command: '/hero bold with animated gradient background',
          icon: <Layout className="w-3 h-3" />,
          category: 'add',
        },
        {
          text: 'Full landing page',
          command: '/auto modern SaaS landing page with all sections',
          icon: <Sparkles className="w-3 h-3" />,
          category: 'add',
        },
        {
          text: 'Glassmorphic card',
          command: '/card glassmorphism with hover effects',
          icon: <Plus className="w-3 h-3" />,
          category: 'add',
        },
      );
    }

    // Limit to 4 suggestions
    return result.slice(0, 4);
  }, [currentInput, currentContent]);

  if (suggestions.length === 0) return null;

  const categoryColors = {
    add: 'bg-green-500/10 text-green-600 border-green-500/20 hover:bg-green-500/20',
    improve: 'bg-blue-500/10 text-blue-600 border-blue-500/20 hover:bg-blue-500/20',
    fix: 'bg-amber-500/10 text-amber-600 border-amber-500/20 hover:bg-amber-500/20',
    analyze: 'bg-purple-500/10 text-purple-600 border-purple-500/20 hover:bg-purple-500/20',
  };

  return (
    <div className={cn("flex flex-wrap gap-2", className)}>
      <span className="text-xs text-muted-foreground flex items-center mr-1">
        <Sparkles className="w-3 h-3 mr-1" />
        Suggestions:
      </span>
      {suggestions.map((suggestion, index) => (
        <Button
          key={index}
          variant="outline"
          size="sm"
          onClick={() => onSuggestionSelect(suggestion.command)}
          className={cn(
            "h-7 text-xs gap-1.5 transition-all",
            categoryColors[suggestion.category]
          )}
        >
          {suggestion.icon}
          {suggestion.text}
        </Button>
      ))}
    </div>
  );
}
