import { useState, useEffect } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Progress } from '@/components/ui/progress';
import { Badge } from '@/components/ui/badge';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/contexts/AuthContext';
import { 
  Target, 
  Zap, 
  Check, 
  Clock, 
  Flame,
  Gift,
  ArrowRight
} from 'lucide-react';
import { cn } from '@/lib/utils';

interface Challenge {
  id: string;
  name: string;
  description: string;
  xpReward: number;
  type: 'daily' | 'weekly';
  target: number;
  current: number;
  completed: boolean;
}

// Daily challenge templates
const DAILY_CHALLENGES = [
  { id: 'send_5_messages', name: 'Conversationalist', description: 'Send 5 messages to Grok', xpReward: 25, target: 5 },
  { id: 'generate_preview', name: 'Preview Pro', description: 'Generate a preview', xpReward: 30, target: 1 },
  { id: 'save_project', name: 'Safe Keeper', description: 'Save a project', xpReward: 20, target: 1 },
  { id: 'publish_project', name: 'Go Live', description: 'Publish a project', xpReward: 75, target: 1 },
  { id: 'explore_template', name: 'Explorer', description: 'Start a project from Quick Start', xpReward: 35, target: 1 },
];

const WEEKLY_CHALLENGES = [
  { id: 'publish_3', name: 'Publishing Spree', description: 'Publish 3 projects this week', xpReward: 150, target: 3 },
  { id: 'streak_5', name: 'Streak Week', description: 'Build 5 days in a row', xpReward: 100, target: 5 },
  { id: 'perfect_score', name: 'Perfectionist', description: 'Get a 95+ health score', xpReward: 125, target: 1 },
];

interface DailyChallengeProps {
  compact?: boolean;
  className?: string;
}

export function DailyChallenge({ compact = false, className }: DailyChallengeProps) {
  const { user } = useAuth();
  const [challenges, setChallenges] = useState<Challenge[]>([]);
  const [loading, setLoading] = useState(true);

  // Get today's challenges (pseudo-random based on date)
  const getTodaysChallenges = () => {
    const today = new Date().toDateString();
    const seed = today.split('').reduce((acc, char) => acc + char.charCodeAt(0), 0);
    
    // Pick 2 random daily challenges
    const shuffled = [...DAILY_CHALLENGES].sort(() => (seed % 2) - 0.5);
    const dailies = shuffled.slice(0, 2).map(c => ({
      ...c,
      type: 'daily' as const,
      current: 0,
      completed: false
    }));

    // Pick 1 weekly challenge
    const weeklyIndex = seed % WEEKLY_CHALLENGES.length;
    const weekly = {
      ...WEEKLY_CHALLENGES[weeklyIndex],
      type: 'weekly' as const,
      current: 0,
      completed: false
    };

    return [...dailies, weekly];
  };

  useEffect(() => {
    if (!user) {
      setLoading(false);
      return;
    }

    const loadChallenges = async () => {
      const today = new Date().toISOString().split('T')[0];
      
      // Get today's challenge progress
      const { data, error } = await supabase
        .from('daily_challenges')
        .select('*')
        .eq('user_id', user.id)
        .eq('challenge_date', today);

      const templateChallenges = getTodaysChallenges();

      if (data && data.length > 0) {
        // Merge with existing progress
        const merged = templateChallenges.map(tc => {
          const existing = data.find(d => d.challenge_id === tc.id);
          if (existing) {
            return {
              ...tc,
              completed: existing.completed,
              current: existing.completed ? tc.target : 0
            };
          }
          return tc;
        });
        setChallenges(merged);
      } else {
        setChallenges(templateChallenges);
      }
      
      setLoading(false);
    };

    loadChallenges();
  }, [user]);

  const completedCount = challenges.filter(c => c.completed).length;
  const totalXP = challenges.filter(c => c.completed).reduce((acc, c) => acc + c.xpReward, 0);

  if (loading) {
    return (
      <Card className={cn("border-border/50", className)}>
        <CardContent className="p-4">
          <div className="animate-pulse space-y-3">
            <div className="h-4 bg-muted rounded w-1/3" />
            <div className="h-12 bg-muted rounded" />
            <div className="h-12 bg-muted rounded" />
          </div>
        </CardContent>
      </Card>
    );
  }

  if (compact) {
    return (
      <Card className={cn("border-border/50 overflow-hidden", className)}>
        <div className="p-4">
          <div className="flex items-center justify-between mb-3">
            <div className="flex items-center gap-2">
              <Target className="w-4 h-4 text-primary" />
              <span className="font-semibold text-sm">Daily Challenges</span>
            </div>
            <Badge variant="secondary" className="text-xs">
              {completedCount}/{challenges.length}
            </Badge>
          </div>
          
          <div className="space-y-2">
            {challenges.slice(0, 2).map((challenge) => (
              <div 
                key={challenge.id}
                className={cn(
                  "flex items-center justify-between p-2 rounded-lg transition-colors",
                  challenge.completed 
                    ? "bg-primary/10" 
                    : "bg-muted/50"
                )}
              >
                <div className="flex items-center gap-2">
                  {challenge.completed ? (
                    <Check className="w-4 h-4 text-primary" />
                  ) : (
                    <Clock className="w-4 h-4 text-muted-foreground" />
                  )}
                  <span className={cn(
                    "text-sm",
                    challenge.completed && "line-through text-muted-foreground"
                  )}>
                    {challenge.name}
                  </span>
                </div>
                <div className="flex items-center gap-1 text-xs text-primary">
                  <Zap className="w-3 h-3" />
                  {challenge.xpReward}
                </div>
              </div>
            ))}
          </div>

          {completedCount > 0 && (
            <div className="mt-3 pt-3 border-t border-border flex items-center justify-between text-sm">
              <span className="text-muted-foreground">Earned today</span>
              <span className="font-semibold text-primary flex items-center gap-1">
                <Zap className="w-3.5 h-3.5" />
                {totalXP} XP
              </span>
            </div>
          )}
        </div>
      </Card>
    );
  }

  return (
    <Card className={cn("border-border/50", className)}>
      <CardHeader className="pb-3">
        <CardTitle className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Target className="w-5 h-5 text-primary" />
            Daily Challenges
          </div>
          <Badge variant="outline" className="gap-1">
            <Flame className="w-3 h-3 text-orange-500" />
            {completedCount}/{challenges.length}
          </Badge>
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-3">
        {challenges.map((challenge) => (
          <div 
            key={challenge.id}
            className={cn(
              "p-3 rounded-lg border transition-all",
              challenge.completed 
                ? "bg-primary/5 border-primary/30" 
                : "bg-muted/30 border-border/50"
            )}
          >
            <div className="flex items-start justify-between gap-2">
              <div className="flex items-start gap-3">
                <div className={cn(
                  "w-8 h-8 rounded-lg flex items-center justify-center shrink-0",
                  challenge.completed 
                    ? "bg-primary text-primary-foreground" 
                    : "bg-muted"
                )}>
                  {challenge.completed ? (
                    <Check className="w-4 h-4" />
                  ) : challenge.type === 'weekly' ? (
                    <Gift className="w-4 h-4 text-muted-foreground" />
                  ) : (
                    <Target className="w-4 h-4 text-muted-foreground" />
                  )}
                </div>
                <div>
                  <div className="flex items-center gap-2">
                    <span className={cn(
                      "font-medium text-sm",
                      challenge.completed && "line-through text-muted-foreground"
                    )}>
                      {challenge.name}
                    </span>
                    {challenge.type === 'weekly' && (
                      <Badge variant="secondary" className="text-xs">Weekly</Badge>
                    )}
                  </div>
                  <p className="text-xs text-muted-foreground">{challenge.description}</p>
                </div>
              </div>
              <div className="flex items-center gap-1 text-sm font-medium text-primary shrink-0">
                <Zap className="w-4 h-4" />
                {challenge.xpReward}
              </div>
            </div>
            
            {!challenge.completed && challenge.target > 1 && (
              <div className="mt-3">
                <div className="flex items-center justify-between text-xs text-muted-foreground mb-1">
                  <span>Progress</span>
                  <span>{challenge.current}/{challenge.target}</span>
                </div>
                <Progress value={(challenge.current / challenge.target) * 100} className="h-1.5" />
              </div>
            )}
          </div>
        ))}

        {completedCount === challenges.length && (
          <div className="p-4 rounded-lg bg-gradient-to-r from-primary/20 to-secondary/20 text-center">
            <Gift className="w-8 h-8 text-primary mx-auto mb-2" />
            <p className="font-semibold">All Challenges Complete! 🎉</p>
            <p className="text-sm text-muted-foreground">
              You earned {totalXP} XP today
            </p>
          </div>
        )}
      </CardContent>
    </Card>
  );
}
