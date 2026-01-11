import { useXPSystem } from '@/hooks/useXPSystem';
import { Progress } from '@/components/ui/progress';
import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui/tooltip';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { Badge } from '@/components/ui/badge';
import { Zap, Flame, Trophy, Star } from 'lucide-react';
import { cn } from '@/lib/utils';

interface XPProgressBarProps {
  compact?: boolean;
  className?: string;
}

export function XPProgressBar({ compact = false, className }: XPProgressBarProps) {
  const { 
    xpPoints, 
    level, 
    levelName, 
    levelProgress, 
    xpForNextLevel,
    streakDays,
    loading 
  } = useXPSystem();

  if (loading) {
    return (
      <div className={cn("animate-pulse bg-muted h-8 rounded-lg w-24", className)} />
    );
  }

  const content = (
    <div className="space-y-3">
      {/* Level Info */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-primary to-secondary flex items-center justify-center">
            <span className="text-lg font-bold text-primary-foreground">{level}</span>
          </div>
          <div>
            <p className="font-semibold">{levelName}</p>
            <p className="text-xs text-muted-foreground">Level {level}</p>
          </div>
        </div>
        {streakDays > 0 && (
          <Badge variant="secondary" className="gap-1">
            <Flame className="w-3 h-3 text-orange-500" />
            {streakDays} day streak
          </Badge>
        )}
      </div>

      {/* XP Progress */}
      <div className="space-y-1.5">
        <div className="flex items-center justify-between text-sm">
          <span className="flex items-center gap-1 text-muted-foreground">
            <Zap className="w-3.5 h-3.5 text-primary" />
            {xpPoints.toLocaleString()} XP
          </span>
          <span className="text-muted-foreground">
            {xpForNextLevel > 0 ? `${xpForNextLevel.toLocaleString()} XP to next level` : 'Max Level!'}
          </span>
        </div>
        <Progress value={levelProgress} className="h-2" />
      </div>

      {/* Quick Stats */}
      <div className="grid grid-cols-2 gap-2 pt-2 border-t border-border">
        <div className="flex items-center gap-2 text-sm">
          <Star className="w-4 h-4 text-yellow-500" />
          <span className="text-muted-foreground">Total XP:</span>
          <span className="font-medium">{xpPoints.toLocaleString()}</span>
        </div>
        <div className="flex items-center gap-2 text-sm">
          <Trophy className="w-4 h-4 text-amber-500" />
          <span className="text-muted-foreground">Rank:</span>
          <span className="font-medium">#{Math.max(1, 100 - level * 10)}</span>
        </div>
      </div>
    </div>
  );

  if (compact) {
    return (
      <Popover>
        <PopoverTrigger asChild>
          <button className={cn(
            "flex items-center gap-2 px-3 py-1.5 rounded-full bg-muted/50 hover:bg-muted transition-colors",
            className
          )}>
            <div className="w-6 h-6 rounded-full bg-gradient-to-br from-primary to-secondary flex items-center justify-center">
              <span className="text-xs font-bold text-primary-foreground">{level}</span>
            </div>
            <div className="flex items-center gap-1.5">
              <Zap className="w-3.5 h-3.5 text-primary" />
              <span className="text-sm font-medium">{xpPoints}</span>
            </div>
            {streakDays > 0 && (
              <div className="flex items-center gap-0.5 text-orange-500">
                <Flame className="w-3.5 h-3.5" />
                <span className="text-xs font-medium">{streakDays}</span>
              </div>
            )}
          </button>
        </PopoverTrigger>
        <PopoverContent className="w-72" align="end">
          {content}
        </PopoverContent>
      </Popover>
    );
  }

  return (
    <div className={cn("p-4 rounded-xl border border-border bg-card", className)}>
      {content}
    </div>
  );
}
