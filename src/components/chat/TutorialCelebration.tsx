import { useEffect, useState } from "react";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Trophy, Star, Sparkles, PartyPopper, ArrowRight } from "lucide-react";

interface TutorialCelebrationProps {
  message: string;
  badgeName?: string;
  isComplete?: boolean;
  onContinue: () => void;
  onClose: () => void;
  className?: string;
}

export function TutorialCelebration({
  message,
  badgeName,
  isComplete = false,
  onContinue,
  onClose,
  className
}: TutorialCelebrationProps) {
  const [showConfetti, setShowConfetti] = useState(true);
  const [particles, setParticles] = useState<Array<{ id: number; x: number; y: number; color: string; delay: number }>>([]);

  // Generate confetti particles
  useEffect(() => {
    const colors = ['#10b981', '#14b8a6', '#06b6d4', '#8b5cf6', '#f59e0b', '#ec4899'];
    const newParticles = Array.from({ length: 50 }).map((_, i) => ({
      id: i,
      x: Math.random() * 100,
      y: Math.random() * 100,
      color: colors[Math.floor(Math.random() * colors.length)],
      delay: Math.random() * 0.5
    }));
    setParticles(newParticles);

    const timer = setTimeout(() => setShowConfetti(false), 3000);
    return () => clearTimeout(timer);
  }, []);

  return (
    <div className={cn(
      "fixed inset-0 z-[100] flex items-center justify-center",
      "bg-background/80 backdrop-blur-md",
      className
    )}>
      {/* Confetti */}
      {showConfetti && (
        <div className="absolute inset-0 overflow-hidden pointer-events-none">
          {particles.map((p) => (
            <div
              key={p.id}
              className="absolute w-2 h-2 rounded-full animate-confetti"
              style={{
                left: `${p.x}%`,
                top: '-10%',
                backgroundColor: p.color,
                animationDelay: `${p.delay}s`
              }}
            />
          ))}
        </div>
      )}

      {/* Celebration Card */}
      <div className={cn(
        "relative max-w-md w-full mx-4 p-8 rounded-3xl",
        "bg-gradient-to-br from-background via-background to-emerald-950/20",
        "border border-emerald-500/30",
        "shadow-2xl shadow-emerald-500/20",
        "animate-scale-in"
      )}>
        {/* Glow effect */}
        <div className="absolute inset-0 rounded-3xl bg-gradient-to-br from-emerald-500/10 to-teal-500/10 blur-xl" />
        
        <div className="relative z-10">
          {/* Icon */}
          <div className="flex justify-center mb-6">
            <div className={cn(
              "w-20 h-20 rounded-full flex items-center justify-center",
              "bg-gradient-to-br from-emerald-500 to-teal-500",
              "shadow-lg shadow-emerald-500/30",
              "animate-bounce"
            )}>
              {isComplete ? (
                <Trophy className="w-10 h-10 text-white" />
              ) : (
                <Star className="w-10 h-10 text-white" />
              )}
            </div>
          </div>

          {/* Message */}
          <div className="text-center mb-6">
            <h2 className="text-2xl font-bold text-foreground mb-2 flex items-center justify-center gap-2">
              {isComplete ? (
                <>
                  <PartyPopper className="w-6 h-6 text-amber-400" />
                  Tutorial Complete!
                  <PartyPopper className="w-6 h-6 text-amber-400 scale-x-[-1]" />
                </>
              ) : (
                <>
                  <Sparkles className="w-5 h-5 text-emerald-400" />
                  Step Complete!
                  <Sparkles className="w-5 h-5 text-emerald-400" />
                </>
              )}
            </h2>
            <p className="text-muted-foreground">{message}</p>
          </div>

          {/* Badge earned */}
          {isComplete && badgeName && (
            <div className="mb-6 p-4 rounded-xl bg-gradient-to-r from-amber-500/10 to-orange-500/10 border border-amber-500/30">
              <div className="flex items-center gap-3">
                <div className="w-12 h-12 rounded-full bg-gradient-to-br from-amber-500 to-orange-500 flex items-center justify-center text-2xl">
                  🏆
                </div>
                <div>
                  <p className="text-xs text-amber-400 font-medium">Badge Earned!</p>
                  <p className="text-lg font-bold text-foreground">{badgeName}</p>
                </div>
              </div>
            </div>
          )}

          {/* Actions */}
          <div className="flex gap-3">
            {isComplete ? (
              <>
                <Button
                  variant="outline"
                  className="flex-1"
                  onClick={onClose}
                >
                  View Dashboard
                </Button>
                <Button
                  className="flex-1 bg-gradient-to-r from-emerald-500 to-teal-500 text-white"
                  onClick={onContinue}
                >
                  Start New Project
                  <ArrowRight className="w-4 h-4 ml-1" />
                </Button>
              </>
            ) : (
              <Button
                className="w-full bg-gradient-to-r from-emerald-500 to-teal-500 text-white"
                onClick={onContinue}
              >
                Continue to Next Step
                <ArrowRight className="w-4 h-4 ml-1" />
              </Button>
            )}
          </div>
        </div>
      </div>

      {/* CSS for animations */}
      <style>{`
        @keyframes confetti {
          0% {
            transform: translateY(0) rotate(0deg);
            opacity: 1;
          }
          100% {
            transform: translateY(100vh) rotate(720deg);
            opacity: 0;
          }
        }
        .animate-confetti {
          animation: confetti 3s ease-out forwards;
        }
        @keyframes scale-in {
          0% {
            transform: scale(0.8);
            opacity: 0;
          }
          100% {
            transform: scale(1);
            opacity: 1;
          }
        }
        .animate-scale-in {
          animation: scale-in 0.4s cubic-bezier(0.4, 0, 0.2, 1) forwards;
        }
      `}</style>
    </div>
  );
}
