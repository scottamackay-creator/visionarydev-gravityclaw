import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { TUTORIAL_TRACKS, type TutorialType } from "@/data/tutorialContent";
import { ArrowRight, Clock, GraduationCap, Sparkles, X } from "lucide-react";

interface TutorialTrackSelectorProps {
  onSelectTrack: (track: TutorialType) => void;
  onSkip: () => void;
  className?: string;
}

export function TutorialTrackSelector({ onSelectTrack, onSkip, className }: TutorialTrackSelectorProps) {
  return (
    <div className={cn(
      "fixed inset-0 z-50 flex items-center justify-center",
      "bg-background/90 backdrop-blur-lg",
      className
    )}>
      <div className="max-w-4xl w-full mx-4 p-6">
        {/* Header */}
        <div className="text-center mb-8">
          <div className="inline-flex items-center justify-center w-16 h-16 rounded-2xl bg-gradient-to-br from-emerald-500 to-teal-500 mb-4">
            <GraduationCap className="w-8 h-8 text-white" />
          </div>
          <h1 className="text-3xl font-bold text-foreground mb-2">
            Welcome to Grok Builder! 🚀
          </h1>
          <p className="text-lg text-muted-foreground max-w-xl mx-auto">
            Choose a guided tutorial to learn how to build stunning websites step-by-step.
            Each one teaches you something new!
          </p>
        </div>

        {/* Tutorial Tracks */}
        <div className="grid md:grid-cols-3 gap-4 mb-8">
          {Object.entries(TUTORIAL_TRACKS).map(([key, track]) => (
            <button
              key={key}
              onClick={() => onSelectTrack(key as TutorialType)}
              className={cn(
                "group relative p-6 rounded-2xl text-left",
                "bg-card/50 hover:bg-card border border-border/50",
                "transition-all duration-300 hover:scale-[1.02]",
                "hover:shadow-xl hover:border-primary/30"
              )}
            >
              {/* Difficulty badge */}
              <span className={cn(
                "absolute top-4 right-4 text-xs px-2 py-0.5 rounded-full",
                track.difficulty === 'Easy' && "bg-emerald-500/20 text-emerald-400",
                track.difficulty === 'Medium' && "bg-amber-500/20 text-amber-400",
                track.difficulty === 'Hard' && "bg-red-500/20 text-red-400"
              )}>
                {track.difficulty}
              </span>

              {/* Icon */}
              <div className="text-4xl mb-4">{track.icon}</div>

              {/* Content */}
              <h3 className="text-xl font-bold text-foreground mb-2 group-hover:text-primary transition-colors">
                {track.name}
              </h3>
              <p className="text-sm text-muted-foreground mb-4">
                {track.description}
              </p>

              {/* Meta */}
              <div className="flex items-center gap-4 text-xs text-muted-foreground">
                <span className="flex items-center gap-1">
                  <Clock className="w-3 h-3" />
                  {track.estimatedTime}
                </span>
                <span className="flex items-center gap-1">
                  <Sparkles className="w-3 h-3" />
                  {track.steps.length} steps
                </span>
              </div>

              {/* Hover arrow */}
              <div className="absolute bottom-4 right-4 opacity-0 group-hover:opacity-100 transition-opacity">
                <ArrowRight className="w-5 h-5 text-primary" />
              </div>
            </button>
          ))}
        </div>

        {/* Skip option */}
        <div className="text-center">
          <p className="text-sm text-muted-foreground mb-2">
            Already know what you're doing?
          </p>
          <Button
            variant="ghost"
            onClick={onSkip}
            className="text-muted-foreground hover:text-foreground"
          >
            Skip tutorial and start building
            <ArrowRight className="w-4 h-4 ml-1" />
          </Button>
        </div>
      </div>
    </div>
  );
}
