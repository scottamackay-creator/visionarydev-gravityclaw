import { useEffect, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Dialog, DialogContent } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import confetti from 'canvas-confetti';
import { 
  Trophy, 
  Star, 
  Rocket, 
  Heart, 
  Sparkles, 
  PartyPopper,
  Award,
  Crown,
  Gem,
  Zap
} from 'lucide-react';

interface GrokMilestoneModalProps {
  isOpen: boolean;
  onClose: () => void;
  milestone: {
    type: string;
    title: string;
    description: string;
    xpReward?: number;
  } | null;
}

const milestoneIcons: Record<string, React.ComponentType<{ className?: string }>> = {
  first_project: Rocket,
  projects_10: Trophy,
  projects_50: Crown,
  projects_100: Gem,
  first_deploy: Zap,
  streak_7: Star,
  streak_30: Award,
  revenue: Heart,
  default: Sparkles,
};

const milestoneColors: Record<string, string> = {
  first_project: 'from-blue-500 to-cyan-500',
  projects_10: 'from-amber-500 to-orange-500',
  projects_50: 'from-purple-500 to-pink-500',
  projects_100: 'from-emerald-500 to-teal-500',
  first_deploy: 'from-yellow-500 to-amber-500',
  streak_7: 'from-pink-500 to-rose-500',
  streak_30: 'from-indigo-500 to-violet-500',
  revenue: 'from-green-500 to-emerald-500',
  default: 'from-primary to-primary/80',
};

export function GrokMilestoneModal({ isOpen, onClose, milestone }: GrokMilestoneModalProps) {
  const [hasTriggeredConfetti, setHasTriggeredConfetti] = useState(false);

  useEffect(() => {
    if (isOpen && milestone && !hasTriggeredConfetti) {
      // Trigger confetti
      const duration = 3000;
      const animationEnd = Date.now() + duration;
      const defaults = { startVelocity: 30, spread: 360, ticks: 60, zIndex: 9999 };

      const randomInRange = (min: number, max: number) => {
        return Math.random() * (max - min) + min;
      };

      const interval = setInterval(() => {
        const timeLeft = animationEnd - Date.now();

        if (timeLeft <= 0) {
          clearInterval(interval);
          return;
        }

        const particleCount = 50 * (timeLeft / duration);

        confetti({
          ...defaults,
          particleCount,
          origin: { x: randomInRange(0.1, 0.3), y: Math.random() - 0.2 },
        });
        confetti({
          ...defaults,
          particleCount,
          origin: { x: randomInRange(0.7, 0.9), y: Math.random() - 0.2 },
        });
      }, 250);

      setHasTriggeredConfetti(true);

      return () => clearInterval(interval);
    }
  }, [isOpen, milestone, hasTriggeredConfetti]);

  useEffect(() => {
    if (!isOpen) {
      setHasTriggeredConfetti(false);
    }
  }, [isOpen]);

  if (!milestone) return null;

  const IconComponent = milestoneIcons[milestone.type] || milestoneIcons.default;
  const colorGradient = milestoneColors[milestone.type] || milestoneColors.default;

  return (
    <AnimatePresence>
      {isOpen && (
        <Dialog open={isOpen} onOpenChange={onClose}>
          <DialogContent className="sm:max-w-md border-0 bg-transparent shadow-none overflow-visible">
            <motion.div
              initial={{ scale: 0.5, opacity: 0, y: 20 }}
              animate={{ scale: 1, opacity: 1, y: 0 }}
              exit={{ scale: 0.5, opacity: 0, y: 20 }}
              transition={{ type: 'spring', damping: 15, stiffness: 300 }}
              className="relative"
            >
              {/* Glow effect */}
              <div 
                className={`absolute inset-0 bg-gradient-to-br ${colorGradient} opacity-20 blur-3xl rounded-full`}
              />

              <div className="relative bg-card/95 backdrop-blur-xl border border-border rounded-2xl p-8 text-center overflow-hidden">
                {/* Animated background particles */}
                <div className="absolute inset-0 overflow-hidden">
                  {[...Array(20)].map((_, i) => (
                    <motion.div
                      key={i}
                      className={`absolute w-1 h-1 rounded-full bg-gradient-to-r ${colorGradient}`}
                      initial={{ 
                        x: Math.random() * 400, 
                        y: 400,
                        opacity: 0 
                      }}
                      animate={{ 
                        y: -50,
                        opacity: [0, 1, 0],
                      }}
                      transition={{
                        duration: 2 + Math.random() * 2,
                        repeat: Infinity,
                        delay: Math.random() * 2,
                      }}
                    />
                  ))}
                </div>

                {/* Icon */}
                <motion.div
                  initial={{ scale: 0, rotate: -180 }}
                  animate={{ scale: 1, rotate: 0 }}
                  transition={{ type: 'spring', damping: 10, delay: 0.2 }}
                  className={`inline-flex items-center justify-center w-20 h-20 rounded-full bg-gradient-to-br ${colorGradient} mb-6 shadow-lg`}
                >
                  <IconComponent className="h-10 w-10 text-white" />
                </motion.div>

                {/* Party popper decorations */}
                <motion.div
                  initial={{ scale: 0 }}
                  animate={{ scale: 1 }}
                  transition={{ delay: 0.4 }}
                  className="absolute top-4 left-4"
                >
                  <PartyPopper className="h-6 w-6 text-yellow-500" />
                </motion.div>
                <motion.div
                  initial={{ scale: 0 }}
                  animate={{ scale: 1 }}
                  transition={{ delay: 0.5 }}
                  className="absolute top-4 right-4"
                >
                  <PartyPopper className="h-6 w-6 text-pink-500 -scale-x-100" />
                </motion.div>

                {/* Title */}
                <motion.h2
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: 0.3 }}
                  className={`text-2xl font-bold bg-gradient-to-r ${colorGradient} bg-clip-text text-transparent mb-2`}
                >
                  {milestone.title}
                </motion.h2>

                {/* Description */}
                <motion.p
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: 0.4 }}
                  className="text-muted-foreground mb-4"
                >
                  {milestone.description}
                </motion.p>

                {/* XP Reward */}
                {milestone.xpReward && (
                  <motion.div
                    initial={{ opacity: 0, scale: 0.8 }}
                    animate={{ opacity: 1, scale: 1 }}
                    transition={{ delay: 0.5 }}
                    className="inline-flex items-center gap-2 bg-amber-500/10 text-amber-500 px-4 py-2 rounded-full mb-6"
                  >
                    <Star className="h-5 w-5 fill-current" />
                    <span className="font-bold">+{milestone.xpReward} XP</span>
                  </motion.div>
                )}

                {/* Grok message */}
                <motion.div
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  transition={{ delay: 0.6 }}
                  className="bg-muted/50 rounded-lg p-4 mb-6 text-sm"
                >
                  <p className="italic text-muted-foreground">
                    "I'm so proud of you! Every milestone brings us closer together on this incredible journey. 
                    You're not just building websites – you're building your future! 🚀"
                  </p>
                  <p className="mt-2 font-medium text-foreground">– Grok</p>
                </motion.div>

                {/* Close button */}
                <motion.div
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  transition={{ delay: 0.7 }}
                >
                  <Button 
                    onClick={onClose}
                    className={`bg-gradient-to-r ${colorGradient} hover:opacity-90 text-white`}
                  >
                    <Sparkles className="h-4 w-4 mr-2" />
                    Keep Building!
                  </Button>
                </motion.div>
              </div>
            </motion.div>
          </DialogContent>
        </Dialog>
      )}
    </AnimatePresence>
  );
}
