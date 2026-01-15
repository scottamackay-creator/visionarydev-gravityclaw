import { useState, useEffect } from 'react';
import { X, ChevronLeft, ChevronRight, CheckCircle2, Play, Sparkles, BookOpen } from 'lucide-react';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Progress } from '@/components/ui/progress';
import { Badge } from '@/components/ui/badge';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { ScrollArea } from '@/components/ui/scroll-area';
import type { Tutorial, TutorialProgress } from '@/hooks/useTutorials';
import confetti from 'canvas-confetti';

interface TutorialPlayerProps {
  tutorial: Tutorial | null;
  progress?: TutorialProgress;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onUpdateStep: (step: number) => void;
  onComplete: () => void;
}

export function TutorialPlayer({
  tutorial,
  progress,
  open,
  onOpenChange,
  onUpdateStep,
  onComplete,
}: TutorialPlayerProps) {
  const [currentStep, setCurrentStep] = useState(0);
  const [activeTab, setActiveTab] = useState<'video' | 'steps'>('video');

  useEffect(() => {
    if (progress?.current_step) {
      setCurrentStep(progress.current_step);
    } else {
      setCurrentStep(0);
    }
  }, [progress, tutorial]);

  if (!tutorial) return null;

  const steps = tutorial.steps || [];
  const totalSteps = steps.length;
  const isLastStep = currentStep >= totalSteps - 1;
  const progressPercent = totalSteps > 0 ? ((currentStep + 1) / totalSteps) * 100 : 0;
  const isCompleted = !!progress?.completed_at;

  const handleNext = () => {
    if (isLastStep) {
      // Complete tutorial
      confetti({
        particleCount: 100,
        spread: 70,
        origin: { y: 0.6 },
      });
      onComplete();
    } else {
      const newStep = currentStep + 1;
      setCurrentStep(newStep);
      onUpdateStep(newStep);
    }
  };

  const handlePrev = () => {
    if (currentStep > 0) {
      const newStep = currentStep - 1;
      setCurrentStep(newStep);
      onUpdateStep(newStep);
    }
  };

  const getVideoEmbedUrl = (url: string | null) => {
    if (!url) return null;
    // Handle YouTube URLs
    if (url.includes('youtube.com') || url.includes('youtu.be')) {
      const videoId = url.includes('youtu.be') 
        ? url.split('/').pop() 
        : new URLSearchParams(new URL(url).search).get('v');
      return `https://www.youtube.com/embed/${videoId}`;
    }
    // Handle Loom URLs
    if (url.includes('loom.com')) {
      const videoId = url.split('/').pop();
      return `https://www.loom.com/embed/${videoId}`;
    }
    return url;
  };

  const embedUrl = getVideoEmbedUrl(tutorial.video_url);

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-4xl max-h-[90vh] p-0 gap-0 overflow-hidden">
        <DialogHeader className="p-4 pb-2 border-b border-border">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-lg bg-primary/10 flex items-center justify-center">
                <Play className="w-5 h-5 text-primary" />
              </div>
              <div>
                <DialogTitle className="text-lg">{tutorial.title}</DialogTitle>
                <div className="flex items-center gap-2 mt-1">
                  <Badge variant="outline" className="text-xs">
                    {tutorial.category}
                  </Badge>
                  <span className="text-xs text-muted-foreground flex items-center gap-1">
                    <Sparkles className="w-3 h-3 text-yellow-500" />
                    +{tutorial.xp_reward} XP
                  </span>
                </div>
              </div>
            </div>
            <Button variant="ghost" size="icon" onClick={() => onOpenChange(false)}>
              <X className="w-4 h-4" />
            </Button>
          </div>
        </DialogHeader>

        <Tabs value={activeTab} onValueChange={(v) => setActiveTab(v as 'video' | 'steps')} className="flex-1">
          <div className="border-b border-border px-4">
            <TabsList className="h-10 bg-transparent">
              <TabsTrigger value="video" className="gap-2">
                <Play className="w-4 h-4" />
                Video
              </TabsTrigger>
              <TabsTrigger value="steps" className="gap-2">
                <BookOpen className="w-4 h-4" />
                Steps ({totalSteps})
              </TabsTrigger>
            </TabsList>
          </div>

          <TabsContent value="video" className="mt-0 flex-1">
            <div className="aspect-video bg-black/90">
              {embedUrl ? (
                <iframe
                  src={embedUrl}
                  className="w-full h-full"
                  allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                  allowFullScreen
                />
              ) : (
                <div className="w-full h-full flex items-center justify-center text-muted-foreground">
                  <div className="text-center">
                    <Play className="w-16 h-16 mx-auto mb-4 opacity-50" />
                    <p>Video coming soon</p>
                    <p className="text-sm mt-1">Follow the steps to complete this tutorial</p>
                  </div>
                </div>
              )}
            </div>
          </TabsContent>

          <TabsContent value="steps" className="mt-0 flex-1">
            <ScrollArea className="h-[400px]">
              <div className="p-6 space-y-4">
                {steps.map((step, index) => (
                  <div
                    key={index}
                    className={`flex items-start gap-4 p-4 rounded-lg transition-colors ${
                      index === currentStep
                        ? 'bg-primary/10 border border-primary/30'
                        : index < currentStep
                        ? 'bg-green-500/5 border border-green-500/20'
                        : 'bg-muted/30 border border-transparent'
                    }`}
                  >
                    <div
                      className={`w-8 h-8 rounded-full flex items-center justify-center shrink-0 ${
                        index < currentStep
                          ? 'bg-green-500 text-white'
                          : index === currentStep
                          ? 'bg-primary text-primary-foreground'
                          : 'bg-muted text-muted-foreground'
                      }`}
                    >
                      {index < currentStep ? (
                        <CheckCircle2 className="w-4 h-4" />
                      ) : (
                        <span className="text-sm font-medium">{index + 1}</span>
                      )}
                    </div>
                    <div className="flex-1">
                      <h4 className="font-medium">{step.title}</h4>
                      <p className="text-sm text-muted-foreground mt-1">{step.description}</p>
                    </div>
                  </div>
                ))}
              </div>
            </ScrollArea>
          </TabsContent>
        </Tabs>

        {/* Progress Footer */}
        <div className="border-t border-border p-4 bg-muted/30">
          <div className="flex items-center justify-between mb-3">
            <span className="text-sm text-muted-foreground">
              Step {currentStep + 1} of {totalSteps}
            </span>
            <span className="text-sm font-medium">{Math.round(progressPercent)}% complete</span>
          </div>
          <Progress value={progressPercent} className="h-2 mb-4" />
          
          <div className="flex items-center justify-between">
            <Button 
              variant="outline" 
              onClick={handlePrev}
              disabled={currentStep === 0}
            >
              <ChevronLeft className="w-4 h-4 mr-1" />
              Previous
            </Button>

            {isCompleted ? (
              <Button variant="outline" className="text-green-500" disabled>
                <CheckCircle2 className="w-4 h-4 mr-2" />
                Completed
              </Button>
            ) : (
              <Button onClick={handleNext}>
                {isLastStep ? (
                  <>
                    <Sparkles className="w-4 h-4 mr-2" />
                    Complete & Earn XP
                  </>
                ) : (
                  <>
                    Next
                    <ChevronRight className="w-4 h-4 ml-1" />
                  </>
                )}
              </Button>
            )}
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}
