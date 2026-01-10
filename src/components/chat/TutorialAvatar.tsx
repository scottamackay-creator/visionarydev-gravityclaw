import { useState, useEffect } from "react";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { X, Minimize2, Maximize2, Volume2, VolumeX } from "lucide-react";
import { type TutorialStep } from "@/data/tutorialContent";

interface TutorialAvatarProps {
  step: TutorialStep | null;
  onSendPrompt: (prompt: string) => void;
  onMinimize?: () => void;
  className?: string;
}

export function TutorialAvatar({ step, onSendPrompt, onMinimize, className }: TutorialAvatarProps) {
  const [minimized, setMinimized] = useState(false);
  const [typedMessage, setTypedMessage] = useState("");
  const [showPrompts, setShowPrompts] = useState(false);

  // Typing effect for avatar message
  useEffect(() => {
    if (!step?.avatarMessage) return;
    
    setTypedMessage("");
    setShowPrompts(false);
    let index = 0;
    const message = step.avatarMessage;
    
    const interval = setInterval(() => {
      if (index < message.length) {
        setTypedMessage(message.slice(0, index + 1));
        index++;
      } else {
        clearInterval(interval);
        setTimeout(() => setShowPrompts(true), 300);
      }
    }, 25);

    return () => clearInterval(interval);
  }, [step?.avatarMessage]);

  if (!step) return null;

  if (minimized) {
    return (
      <button
        onClick={() => setMinimized(false)}
        className={cn(
          "fixed bottom-24 right-4 z-50",
          "w-14 h-14 rounded-full",
          "bg-gradient-to-br from-emerald-500 to-teal-600",
          "flex items-center justify-center",
          "shadow-lg shadow-emerald-500/30",
          "animate-bounce hover:animate-none",
          "transition-all duration-300 hover:scale-110",
          className
        )}
      >
        <span className="text-2xl">🤖</span>
        <span className="absolute -top-1 -right-1 w-4 h-4 bg-primary rounded-full flex items-center justify-center text-[10px] text-primary-foreground font-bold">
          {step.id}
        </span>
      </button>
    );
  }

  return (
    <div
      className={cn(
        "fixed bottom-24 right-4 z-50",
        "w-80 max-w-[calc(100vw-2rem)]",
        "transition-all duration-300",
        className
      )}
    >
      {/* Avatar Bubble */}
      <div className="relative">
        {/* Speech bubble */}
        <div className="bg-gradient-to-br from-background/95 to-muted/95 backdrop-blur-xl border border-border/50 rounded-2xl shadow-2xl overflow-hidden">
          {/* Header */}
          <div className="flex items-center justify-between px-4 py-2 bg-gradient-to-r from-emerald-500/20 to-teal-500/20 border-b border-border/30">
            <div className="flex items-center gap-2">
              <div className="w-8 h-8 rounded-full bg-gradient-to-br from-emerald-500 to-teal-600 flex items-center justify-center text-lg">
                🤖
              </div>
              <div>
                <p className="text-xs font-semibold text-foreground">Grok Guide</p>
                <p className="text-[10px] text-muted-foreground">Step {step.id}: {step.title}</p>
              </div>
            </div>
            <div className="flex gap-1">
              <Button
                variant="ghost"
                size="icon"
                className="h-6 w-6"
                onClick={() => setMinimized(true)}
              >
                <Minimize2 className="w-3 h-3" />
              </Button>
            </div>
          </div>

          {/* Message */}
          <div className="p-4">
            <p className="text-sm text-foreground leading-relaxed">
              {typedMessage}
              <span className="animate-pulse">|</span>
            </p>
          </div>

          {/* Suggested Prompts */}
          {showPrompts && step.suggestedPrompts && (
            <div className="px-4 pb-4 space-y-2">
              <p className="text-xs font-medium text-muted-foreground mb-2">
                ✨ Try one of these:
              </p>
              {step.suggestedPrompts.map((prompt, index) => (
                <button
                  key={index}
                  onClick={() => onSendPrompt(prompt)}
                  className={cn(
                    "w-full text-left px-3 py-2 rounded-lg text-xs",
                    "bg-primary/10 hover:bg-primary/20 border border-primary/20",
                    "transition-all duration-200 hover:scale-[1.02]",
                    "text-foreground hover:text-primary"
                  )}
                >
                  {prompt}
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Arrow pointing to chat */}
        <div className="absolute -bottom-2 right-8 w-4 h-4 bg-muted/95 border-r border-b border-border/50 transform rotate-45" />
      </div>
    </div>
  );
}
