import { useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { useAchievements, ACHIEVEMENTS } from '@/hooks/useAchievements';
import { Trophy, Lock, Check, Zap, ChevronRight } from 'lucide-react';
import { cn } from '@/lib/utils';
import { formatDistanceToNow } from 'date-fns';

interface AchievementsPanelProps {
  compact?: boolean;
  className?: string;
}

export function AchievementsPanel({ compact = false, className }: AchievementsPanelProps) {
  const { achievements, earnedCount, totalCount, hasAchievement, loading } = useAchievements();
  const [showAll, setShowAll] = useState(false);

  if (loading) {
    return (
      <Card className={cn("border-border/50", className)}>
        <CardContent className="p-4">
          <div className="animate-pulse space-y-3">
            <div className="h-4 bg-muted rounded w-1/3" />
            <div className="flex gap-2">
              {[1, 2, 3].map(i => (
                <div key={i} className="w-12 h-12 bg-muted rounded-lg" />
              ))}
            </div>
          </div>
        </CardContent>
      </Card>
    );
  }

  const allAchievements = Object.entries(ACHIEVEMENTS).map(([key, value]) => ({
    key,
    ...value,
    earned: hasAchievement(value.id),
    earnedAt: achievements.find(a => a.achievementId === value.id)?.earnedAt
  }));

  const earnedAchievements = allAchievements.filter(a => a.earned);
  const lockedAchievements = allAchievements.filter(a => !a.earned);

  if (compact) {
    return (
      <Popover>
        <PopoverTrigger asChild>
          <button className={cn(
            "flex items-center gap-2 px-3 py-1.5 rounded-full bg-muted/50 hover:bg-muted transition-colors",
            className
          )}>
            <Trophy className="w-4 h-4 text-amber-500" />
            <span className="text-sm font-medium">{earnedCount}/{totalCount}</span>
          </button>
        </PopoverTrigger>
        <PopoverContent className="w-80" align="end">
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <h4 className="font-semibold flex items-center gap-2">
                <Trophy className="w-4 h-4 text-amber-500" />
                Achievements
              </h4>
              <Badge variant="secondary">{earnedCount}/{totalCount}</Badge>
            </div>

            {/* Recent achievements */}
            {earnedAchievements.length > 0 ? (
              <div className="space-y-2">
                <p className="text-xs text-muted-foreground font-medium">Recent</p>
                {earnedAchievements.slice(0, 3).map((achievement) => (
                  <div key={achievement.id} className="flex items-center gap-3 p-2 rounded-lg bg-primary/5">
                    <span className="text-2xl">{achievement.icon}</span>
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-medium truncate">{achievement.name}</p>
                      <p className="text-xs text-muted-foreground truncate">{achievement.description}</p>
                    </div>
                    <div className="flex items-center gap-1 text-xs text-primary shrink-0">
                      <Zap className="w-3 h-3" />
                      {achievement.xpReward}
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <div className="text-center py-4">
                <Trophy className="w-8 h-8 text-muted-foreground/50 mx-auto mb-2" />
                <p className="text-sm text-muted-foreground">No achievements yet</p>
                <p className="text-xs text-muted-foreground">Keep building to unlock!</p>
              </div>
            )}

            {/* Next achievement to unlock */}
            {lockedAchievements.length > 0 && (
              <div className="pt-2 border-t border-border">
                <p className="text-xs text-muted-foreground font-medium mb-2">Next to unlock</p>
                <div className="flex items-center gap-3 p-2 rounded-lg bg-muted/50">
                  <div className="w-10 h-10 rounded-lg bg-muted flex items-center justify-center">
                    <Lock className="w-4 h-4 text-muted-foreground" />
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-medium truncate">{lockedAchievements[0].name}</p>
                    <p className="text-xs text-muted-foreground truncate">{lockedAchievements[0].description}</p>
                  </div>
                </div>
              </div>
            )}
          </div>
        </PopoverContent>
      </Popover>
    );
  }

  return (
    <Card className={cn("border-border/50", className)}>
      <CardHeader className="pb-3">
        <CardTitle className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Trophy className="w-5 h-5 text-amber-500" />
            Achievements
          </div>
          <Badge variant="outline">{earnedCount}/{totalCount}</Badge>
        </CardTitle>
      </CardHeader>
      <CardContent>
        {/* Earned achievements grid */}
        <div className="mb-4">
          <p className="text-xs text-muted-foreground font-medium mb-2">Earned</p>
          {earnedAchievements.length > 0 ? (
            <div className="grid grid-cols-4 gap-2">
              {earnedAchievements.slice(0, showAll ? undefined : 8).map((achievement) => (
                <Popover key={achievement.id}>
                  <PopoverTrigger asChild>
                    <button className="w-12 h-12 rounded-lg bg-primary/10 hover:bg-primary/20 flex items-center justify-center text-2xl transition-colors">
                      {achievement.icon}
                    </button>
                  </PopoverTrigger>
                  <PopoverContent className="w-64" side="top">
                    <div className="space-y-2">
                      <div className="flex items-center gap-2">
                        <span className="text-2xl">{achievement.icon}</span>
                        <div>
                          <p className="font-semibold">{achievement.name}</p>
                          <p className="text-xs text-muted-foreground">{achievement.description}</p>
                        </div>
                      </div>
                      <div className="flex items-center justify-between text-sm">
                        <span className="text-muted-foreground">
                          Earned {achievement.earnedAt ? formatDistanceToNow(new Date(achievement.earnedAt), { addSuffix: true }) : 'recently'}
                        </span>
                        <span className="flex items-center gap-1 text-primary">
                          <Zap className="w-3 h-3" />
                          {achievement.xpReward} XP
                        </span>
                      </div>
                    </div>
                  </PopoverContent>
                </Popover>
              ))}
            </div>
          ) : (
            <p className="text-sm text-muted-foreground">Start building to earn achievements!</p>
          )}
        </div>

        {earnedAchievements.length > 8 && (
          <Button 
            variant="ghost" 
            size="sm" 
            className="w-full text-xs"
            onClick={() => setShowAll(!showAll)}
          >
            {showAll ? 'Show less' : `Show all ${earnedAchievements.length}`}
            <ChevronRight className={cn("w-3 h-3 ml-1 transition-transform", showAll && "rotate-90")} />
          </Button>
        )}

        {/* Locked achievements preview */}
        {lockedAchievements.length > 0 && (
          <div className="pt-4 border-t border-border">
            <p className="text-xs text-muted-foreground font-medium mb-2">Locked ({lockedAchievements.length})</p>
            <div className="grid grid-cols-4 gap-2">
              {lockedAchievements.slice(0, 4).map((achievement) => (
                <Popover key={achievement.id}>
                  <PopoverTrigger asChild>
                    <button className="w-12 h-12 rounded-lg bg-muted/50 hover:bg-muted flex items-center justify-center transition-colors">
                      <Lock className="w-4 h-4 text-muted-foreground" />
                    </button>
                  </PopoverTrigger>
                  <PopoverContent className="w-64" side="top">
                    <div className="space-y-2">
                      <div className="flex items-center gap-2">
                        <div className="w-10 h-10 rounded-lg bg-muted flex items-center justify-center">
                          <Lock className="w-4 h-4 text-muted-foreground" />
                        </div>
                        <div>
                          <p className="font-semibold">{achievement.name}</p>
                          <p className="text-xs text-muted-foreground">{achievement.description}</p>
                        </div>
                      </div>
                      <div className="text-sm text-primary flex items-center gap-1">
                        <Zap className="w-3 h-3" />
                        {achievement.xpReward} XP reward
                      </div>
                    </div>
                  </PopoverContent>
                </Popover>
              ))}
            </div>
          </div>
        )}
      </CardContent>
    </Card>
  );
}
