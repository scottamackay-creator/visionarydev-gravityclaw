import { Link } from 'react-router-dom';
import { GraduationCap, Play, ArrowRight, Sparkles, CheckCircle2 } from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Progress } from '@/components/ui/progress';
import { Badge } from '@/components/ui/badge';
import { useTutorials } from '@/hooks/useTutorials';

export function TutorialWidget() {
  const { tutorials, progress, loading, completedCount, totalXpEarned } = useTutorials();

  if (loading) {
    return (
      <Card className="bg-gradient-to-br from-primary/5 to-secondary/5">
        <CardContent className="p-4">
          <div className="h-32 animate-pulse bg-muted rounded-lg" />
        </CardContent>
      </Card>
    );
  }

  const progressPercent = tutorials.length > 0 ? (completedCount / tutorials.length) * 100 : 0;
  
  // Find next uncompleted tutorial
  const nextTutorial = tutorials.find(t => !progress[t.id]?.completed_at);

  return (
    <Card className="bg-gradient-to-br from-primary/5 to-secondary/5 border-primary/10 overflow-hidden">
      <CardHeader className="pb-2">
        <div className="flex items-center justify-between">
          <CardTitle className="text-base flex items-center gap-2">
            <GraduationCap className="w-5 h-5 text-primary" />
            Learn & Earn XP
          </CardTitle>
          <Badge variant="secondary" className="bg-yellow-500/10 text-yellow-600 border-yellow-500/20">
            <Sparkles className="w-3 h-3 mr-1" />
            {totalXpEarned} XP
          </Badge>
        </div>
      </CardHeader>
      
      <CardContent className="space-y-4">
        {/* Progress Overview */}
        <div>
          <div className="flex items-center justify-between text-sm mb-1.5">
            <span className="text-muted-foreground">Your Progress</span>
            <span className="font-medium">{completedCount}/{tutorials.length} completed</span>
          </div>
          <Progress value={progressPercent} className="h-2" />
        </div>

        {/* Next Tutorial */}
        {nextTutorial ? (
          <div className="bg-background/50 rounded-lg p-3 border border-border/50">
            <p className="text-xs text-muted-foreground mb-1">Up Next</p>
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <div className="w-8 h-8 rounded-lg bg-primary/10 flex items-center justify-center">
                  <Play className="w-4 h-4 text-primary" />
                </div>
                <div className="min-w-0">
                  <p className="font-medium text-sm truncate">{nextTutorial.title}</p>
                  <p className="text-xs text-muted-foreground">+{nextTutorial.xp_reward} XP</p>
                </div>
              </div>
              <Button size="sm" variant="ghost" asChild>
                <Link to="/tutorials">
                  Start
                  <ArrowRight className="w-4 h-4 ml-1" />
                </Link>
              </Button>
            </div>
          </div>
        ) : completedCount === tutorials.length && tutorials.length > 0 ? (
          <div className="bg-green-500/10 rounded-lg p-3 border border-green-500/20 text-center">
            <CheckCircle2 className="w-8 h-8 text-green-500 mx-auto mb-2" />
            <p className="font-medium text-green-600">All tutorials completed!</p>
            <p className="text-xs text-muted-foreground mt-1">You've earned {totalXpEarned} XP total</p>
          </div>
        ) : null}

        {/* View All Link */}
        <Button variant="outline" className="w-full" asChild>
          <Link to="/tutorials">
            <GraduationCap className="w-4 h-4 mr-2" />
            View All Tutorials
            <ArrowRight className="w-4 h-4 ml-auto" />
          </Link>
        </Button>
      </CardContent>
    </Card>
  );
}
