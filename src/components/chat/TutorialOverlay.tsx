import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import { ChevronLeft, ChevronRight, X, Trophy, Sparkles } from "lucide-react";
import { type TutorialTrack, type TutorialStep } from "@/data/tutorialContent";

interface TutorialOverlayProps {
  track: TutorialTrack;
  currentStep: number;
  totalSteps: number;
  stepData: TutorialStep | null;
  onNextStep?: () => void;
  onPrevStep?: () => void;
  onExit?: () => void;
  className?: string;
}

export function TutorialOverlay({
  track,
  currentStep,
  totalSteps,
  stepData,
  onNextStep,
  onPrevStep,
  onExit,
  className
}: TutorialOverlayProps) {
  const progress = (currentStep / totalSteps) * 100;
  const isLastStep = currentStep === totalSteps;
  const isFirstStep = currentStep === 1;

  return (
    <div className={cn("shrink-0", className)}>
      {/* Progress Bar */}
      <div className="bg-gradient-to-r from-emerald-500/10 via-teal-500/10 to-emerald-500/10 border-b border-border/50">
        <div className="px-4 py-3">
          {/* Track Info */}
          <div className="flex items-center justify-between mb-2">
            <div className="flex items-center gap-2">
              <span className="text-lg">{track.icon}</span>
              <div>
                <h3 className="text-sm font-semibold text-foreground flex items-center gap-2">
                  {track.name}
                  <span className={cn(
                    "text-[10px] px-1.5 py-0.5 rounded-full",
                    track.difficulty === 'Easy' && "bg-emerald-500/20 text-emerald-400",
                    track.difficulty === 'Medium' && "bg-amber-500/20 text-amber-400",
                    track.difficulty === 'Hard' && "bg-red-500/20 text-red-400"
                  )}>
                    {track.difficulty}
                  </span>
                </h3>
                <p className="text-[10px] text-muted-foreground">
                  Step {currentStep} of {totalSteps} • {track.estimatedTime}
                </p>
              </div>
            </div>
            <Button
              variant="ghost"
              size="sm"
              className="h-7 px-2 text-muted-foreground hover:text-foreground"
              onClick={onExit}
            >
              <X className="w-4 h-4 mr-1" />
              Exit Tutorial
            </Button>
          </div>

          {/* Progress Bar */}
          <div className="relative">
            <Progress 
              value={progress} 
              className="h-2 bg-muted/50" 
            />
            {/* Step markers */}
            <div className="absolute inset-0 flex justify-between items-center px-0.5">
              {Array.from({ length: totalSteps }).map((_, i) => (
                <div
                  key={i}
                  className={cn(
                    "w-2 h-2 rounded-full transition-all duration-300",
                    i + 1 < currentStep && "bg-emerald-500 scale-100",
                    i + 1 === currentStep && "bg-emerald-400 scale-125 ring-2 ring-emerald-400/50",
                    i + 1 > currentStep && "bg-muted-foreground/30 scale-75"
                  )}
                />
              ))}
            </div>
          </div>

          {/* Current Step Info */}
          <div className="mt-3 flex items-center justify-between">
            <div className="flex items-center gap-2">
              <div className="w-8 h-8 rounded-full bg-gradient-to-br from-emerald-500 to-teal-500 flex items-center justify-center text-white text-sm font-bold">
                {currentStep}
              </div>
              <div>
                <p className="text-sm font-medium text-foreground">
                  {stepData?.title}
                </p>
                <p className="text-xs text-muted-foreground">
                  {stepData?.description}
                </p>
              </div>
            </div>

            {/* Navigation */}
            <div className="flex items-center gap-2">
              <Button
                variant="ghost"
                size="sm"
                className="h-8 px-2"
                onClick={onPrevStep}
                disabled={isFirstStep}
              >
                <ChevronLeft className="w-4 h-4" />
              </Button>
              
              {isLastStep ? (
                <Button
                  size="sm"
                  className="h-8 bg-gradient-to-r from-emerald-500 to-teal-500 text-white gap-1"
                  onClick={onNextStep}
                >
                  <Trophy className="w-4 h-4" />
                  Complete!
                </Button>
              ) : (
                <Button
                  variant="outline"
                  size="sm"
                  className="h-8 px-2"
                  onClick={onNextStep}
                >
                  Skip
                  <ChevronRight className="w-4 h-4" />
                </Button>
              )}
            </div>
          </div>

          {/* Badge Preview */}
          <div className="mt-2 flex items-center gap-2 text-xs text-muted-foreground">
            <Sparkles className="w-3 h-3 text-amber-400" />
            <span>Complete to earn the "{track.badge}" badge</span>
          </div>
        </div>
      </div>
    </div>
  );
}
