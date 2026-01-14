import React from 'react';
import { useNavigate } from 'react-router-dom';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Progress } from '@/components/ui/progress';
import { 
  Trophy, 
  Rocket, 
  Star, 
  Zap, 
  Target, 
  BookOpen, 
  Code, 
  Palette,
  ChevronRight,
  Sparkles
} from 'lucide-react';
import { useGrowthSuggestions, type GrowthSuggestion } from '@/hooks/useGrowthSuggestions';
import { cn } from '@/lib/utils';

const iconMap = {
  trophy: Trophy,
  rocket: Rocket,
  star: Star,
  zap: Zap,
  target: Target,
  book: BookOpen,
  code: Code,
  palette: Palette,
};

const typeColors = {
  challenge: 'bg-amber-500/10 text-amber-500 border-amber-500/20',
  skill_upgrade: 'bg-purple-500/10 text-purple-500 border-purple-500/20',
  next_step: 'bg-blue-500/10 text-blue-500 border-blue-500/20',
  achievement: 'bg-green-500/10 text-green-500 border-green-500/20',
};

const typeLabels = {
  challenge: 'Challenge',
  skill_upgrade: 'Upgrade',
  next_step: 'Next Step',
  achievement: 'Achievement',
};

interface SuggestionCardProps {
  suggestion: GrowthSuggestion;
  onAction?: () => void;
  compact?: boolean;
}

const SuggestionCard = React.forwardRef<HTMLDivElement, SuggestionCardProps>(
  function SuggestionCard({ suggestion, onAction, compact }, ref) {
  const navigate = useNavigate();
  const Icon = iconMap[suggestion.icon];

  const handleAction = () => {
    if (suggestion.actionRoute) {
      navigate(suggestion.actionRoute);
    }
    onAction?.();
  };

  if (compact) {
    return (
      <div 
        ref={ref}
        className={cn(
          "flex items-center gap-3 p-3 rounded-lg border transition-all duration-200",
          "hover:bg-accent/50 cursor-pointer group",
          suggestion.priority === 'high' && "border-primary/30 bg-primary/5"
        )}
        onClick={handleAction}
      >
        <div className={cn(
          "w-8 h-8 rounded-full flex items-center justify-center shrink-0",
          typeColors[suggestion.type]
        )}>
          <Icon className="w-4 h-4" />
        </div>
        <div className="flex-1 min-w-0">
          <p className="text-sm font-medium truncate">{suggestion.title}</p>
          {suggestion.progress !== undefined && (
            <Progress value={suggestion.progress} className="h-1 mt-1" />
          )}
        </div>
        <ChevronRight className="w-4 h-4 text-muted-foreground opacity-0 group-hover:opacity-100 transition-opacity" />
      </div>
    );
  }

  return (
    <Card ref={ref as React.Ref<HTMLDivElement>} className={cn(
      "transition-all duration-300 hover:shadow-md",
      suggestion.priority === 'high' && "border-primary/30 bg-gradient-to-br from-primary/5 to-transparent"
    )}>
      <CardContent className="pt-4">
        <div className="flex items-start gap-3">
          <div className={cn(
            "w-10 h-10 rounded-lg flex items-center justify-center shrink-0",
            typeColors[suggestion.type]
          )}>
            <Icon className="w-5 h-5" />
          </div>
          <div className="flex-1 min-w-0">
            <div className="flex items-center gap-2 mb-1">
              <h4 className="text-sm font-semibold">{suggestion.title}</h4>
              <Badge variant="outline" className={cn("text-[10px] px-1.5", typeColors[suggestion.type])}>
                {typeLabels[suggestion.type]}
              </Badge>
            </div>
            <p className="text-xs text-muted-foreground mb-3">{suggestion.description}</p>
            
            {suggestion.progress !== undefined && (
              <div className="mb-3">
                <div className="flex justify-between text-xs mb-1">
                  <span className="text-muted-foreground">Progress</span>
                  <span className="font-medium">{suggestion.progress}%</span>
                </div>
                <Progress value={suggestion.progress} className="h-1.5" />
              </div>
            )}
            
            <Button 
              size="sm" 
              variant={suggestion.priority === 'high' ? 'default' : 'secondary'}
              className="h-7 text-xs"
              onClick={handleAction}
            >
              {suggestion.actionLabel}
              <ChevronRight className="w-3 h-3 ml-1" />
            </Button>
          </div>
        </div>
      </CardContent>
    </Card>
  );
});

interface GrowthSuggestionsProps {
  className?: string;
  maxItems?: number;
  compact?: boolean;
  showHeader?: boolean;
}

export function GrowthSuggestions({ 
  className, 
  maxItems = 5, 
  compact = false,
  showHeader = true
}: GrowthSuggestionsProps) {
  const { 
    suggestions, 
    topChallenges, 
    topUpgrades,
    loading, 
    hasHighPriority 
  } = useGrowthSuggestions();

  if (loading) {
    return (
      <div className={cn("space-y-3 animate-pulse", className)}>
        {Array.from({ length: 3 }).map((_, i) => (
          <div key={i} className="h-20 bg-muted/50 rounded-lg" />
        ))}
      </div>
    );
  }

  const displaySuggestions = suggestions.slice(0, maxItems);

  if (displaySuggestions.length === 0) {
    return (
      <Card className={className}>
        <CardContent className="py-8 text-center">
          <Sparkles className="w-8 h-8 text-muted-foreground mx-auto mb-2" />
          <p className="text-sm text-muted-foreground">
            You're all caught up! Keep building amazing things.
          </p>
        </CardContent>
      </Card>
    );
  }

  if (compact) {
    return (
      <div className={cn("space-y-2", className)}>
        {showHeader && (
          <div className="flex items-center gap-2 mb-3">
            <Sparkles className="w-4 h-4 text-primary" />
            <h3 className="text-sm font-semibold">Growth Suggestions</h3>
            {hasHighPriority && (
              <Badge variant="default" className="text-[10px] h-4 px-1.5">
                New
              </Badge>
            )}
          </div>
        )}
        {displaySuggestions.map(suggestion => (
          <SuggestionCard 
            key={suggestion.id} 
            suggestion={suggestion} 
            compact 
          />
        ))}
      </div>
    );
  }

  return (
    <div className={cn("space-y-4", className)}>
      {showHeader && (
        <Card className="border-primary/20 bg-gradient-to-br from-primary/5 to-transparent">
          <CardHeader className="pb-2">
            <CardTitle className="text-lg flex items-center gap-2">
              <Sparkles className="w-5 h-5 text-primary" />
              Your Growth Path
            </CardTitle>
            <CardDescription>
              Personalized suggestions based on your activity
            </CardDescription>
          </CardHeader>
        </Card>
      )}

      {/* Priority upgrades */}
      {topUpgrades.length > 0 && (
        <div className="space-y-2">
          <h4 className="text-xs font-semibold text-muted-foreground uppercase tracking-wide px-1">
            Ready to Level Up
          </h4>
          {topUpgrades.map(suggestion => (
            <SuggestionCard key={suggestion.id} suggestion={suggestion} />
          ))}
        </div>
      )}

      {/* Challenges */}
      {topChallenges.length > 0 && (
        <div className="space-y-2">
          <h4 className="text-xs font-semibold text-muted-foreground uppercase tracking-wide px-1">
            Challenges
          </h4>
          {topChallenges.map(suggestion => (
            <SuggestionCard key={suggestion.id} suggestion={suggestion} />
          ))}
        </div>
      )}

      {/* Other suggestions */}
      {displaySuggestions
        .filter(s => s.type !== 'challenge' && s.type !== 'skill_upgrade')
        .slice(0, 2)
        .map(suggestion => (
          <SuggestionCard key={suggestion.id} suggestion={suggestion} />
        ))
      }
    </div>
  );
}
