import { Clock, Star, Play, CheckCircle2, Sparkles } from 'lucide-react';
import { Card, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Progress } from '@/components/ui/progress';
import type { Tutorial, TutorialProgress } from '@/hooks/useTutorials';

interface TutorialCardProps {
  tutorial: Tutorial;
  progress?: TutorialProgress;
  onStart: () => void;
  onContinue: () => void;
}

const difficultyColors = {
  beginner: 'bg-green-500/10 text-green-500 border-green-500/20',
  intermediate: 'bg-yellow-500/10 text-yellow-500 border-yellow-500/20',
  advanced: 'bg-red-500/10 text-red-500 border-red-500/20',
};

export function TutorialCard({ tutorial, progress, onStart, onContinue }: TutorialCardProps) {
  const isCompleted = !!progress?.completed_at;
  const hasStarted = !!progress && !isCompleted;
  const stepCount = tutorial.steps?.length || 0;
  const currentStep = progress?.current_step || 0;
  const progressPercent = stepCount > 0 ? (currentStep / stepCount) * 100 : 0;

  const formatDuration = (seconds: number | null) => {
    if (!seconds) return '2 min';
    const mins = Math.floor(seconds / 60);
    return `${mins} min`;
  };

  return (
    <Card className="group relative overflow-hidden bg-card hover:bg-accent/5 transition-all duration-300 border-border/50 hover:border-primary/30 hover:shadow-lg hover:shadow-primary/5">
      {tutorial.is_featured && (
        <div className="absolute top-3 right-3 z-10">
          <Badge variant="secondary" className="bg-primary/10 text-primary border-primary/20">
            <Star className="w-3 h-3 mr-1 fill-primary" />
            Featured
          </Badge>
        </div>
      )}
      
      {isCompleted && (
        <div className="absolute top-3 left-3 z-10">
          <Badge className="bg-green-500/10 text-green-500 border-green-500/20">
            <CheckCircle2 className="w-3 h-3 mr-1" />
            Completed
          </Badge>
        </div>
      )}

      <CardContent className="p-5">
        <div className="flex items-start gap-4">
          {/* Thumbnail / Play Icon */}
          <div className="relative w-20 h-20 rounded-xl bg-gradient-to-br from-primary/20 to-secondary/20 flex items-center justify-center shrink-0 group-hover:scale-105 transition-transform">
            {tutorial.thumbnail_url ? (
              <img 
                src={tutorial.thumbnail_url} 
                alt={tutorial.title}
                className="w-full h-full object-cover rounded-xl"
              />
            ) : (
              <Play className="w-8 h-8 text-primary" />
            )}
            {isCompleted && (
              <div className="absolute inset-0 bg-green-500/20 rounded-xl flex items-center justify-center">
                <CheckCircle2 className="w-8 h-8 text-green-500" />
              </div>
            )}
          </div>

          {/* Content */}
          <div className="flex-1 min-w-0">
            <div className="flex items-center gap-2 mb-1.5">
              <Badge 
                variant="outline" 
                className={difficultyColors[tutorial.difficulty as keyof typeof difficultyColors] || difficultyColors.beginner}
              >
                {tutorial.difficulty}
              </Badge>
              <span className="text-xs text-muted-foreground flex items-center gap-1">
                <Clock className="w-3 h-3" />
                {formatDuration(tutorial.duration_seconds)}
              </span>
            </div>

            <h3 className="font-semibold text-foreground group-hover:text-primary transition-colors truncate">
              {tutorial.title}
            </h3>
            
            <p className="text-sm text-muted-foreground mt-1 line-clamp-2">
              {tutorial.description}
            </p>

            {/* Progress bar if started */}
            {hasStarted && (
              <div className="mt-3">
                <div className="flex items-center justify-between text-xs text-muted-foreground mb-1">
                  <span>Progress</span>
                  <span>{currentStep}/{stepCount} steps</span>
                </div>
                <Progress value={progressPercent} className="h-1.5" />
              </div>
            )}

            {/* XP Reward */}
            <div className="flex items-center justify-between mt-3">
              <div className="flex items-center gap-1 text-sm">
                <Sparkles className="w-4 h-4 text-yellow-500" />
                <span className="font-medium text-yellow-500">+{tutorial.xp_reward} XP</span>
              </div>

              {isCompleted ? (
                <Button size="sm" variant="ghost" className="text-green-500" disabled>
                  <CheckCircle2 className="w-4 h-4 mr-1" />
                  Done
                </Button>
              ) : hasStarted ? (
                <Button size="sm" onClick={onContinue}>
                  Continue
                </Button>
              ) : (
                <Button size="sm" variant="outline" onClick={onStart}>
                  <Play className="w-4 h-4 mr-1" />
                  Start
                </Button>
              )}
            </div>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}
