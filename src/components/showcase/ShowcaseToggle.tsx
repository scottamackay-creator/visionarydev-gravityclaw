import { useState, useEffect } from "react";
import { Switch } from "@/components/ui/switch";
import { Label } from "@/components/ui/label";
import { ShowcaseBadge } from "./ShowcaseBadge";
import { useShowcase } from "@/hooks/useShowcase";
import { motion, AnimatePresence } from "framer-motion";
import { Sparkles, Eye, EyeOff, Trophy } from "lucide-react";
import confetti from "canvas-confetti";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";

interface ShowcaseToggleProps {
  projectId: string;
  projectTitle: string;
  score: number;
  category?: string;
  onToggle?: (enabled: boolean) => void;
}

export const ShowcaseToggle = ({
  projectId,
  projectTitle,
  score,
  category,
  onToggle,
}: ShowcaseToggleProps) => {
  const { enableShowcase, disableShowcase, getShowcaseTier, isEligibleForShowcase, checkProjectShowcaseStatus } = useShowcase();
  const [enabled, setEnabled] = useState(false);
  const [loading, setLoading] = useState(false);
  const [showConfirmDialog, setShowConfirmDialog] = useState(false);
  const [isFirstShowcase, setIsFirstShowcase] = useState(true);
  const [initialLoading, setInitialLoading] = useState(true);

  const tier = getShowcaseTier(score);
  const eligible = isEligibleForShowcase(score);

  useEffect(() => {
    const checkStatus = async () => {
      const status = await checkProjectShowcaseStatus(projectId);
      setEnabled(!!status);
      setInitialLoading(false);
    };
    checkStatus();
  }, [projectId]);

  const triggerConfetti = () => {
    const count = 200;
    const defaults = {
      origin: { y: 0.7 },
      zIndex: 9999,
    };

    function fire(particleRatio: number, opts: confetti.Options) {
      confetti({
        ...defaults,
        ...opts,
        particleCount: Math.floor(count * particleRatio),
      });
    }

    fire(0.25, { spread: 26, startVelocity: 55, colors: ['#ffd700', '#ffb700'] });
    fire(0.2, { spread: 60, colors: ['#a855f7', '#8b5cf6'] });
    fire(0.35, { spread: 100, decay: 0.91, scalar: 0.8, colors: ['#3b82f6', '#06b6d4'] });
    fire(0.1, { spread: 120, startVelocity: 25, decay: 0.92, scalar: 1.2, colors: ['#10b981', '#34d399'] });
  };

  const handleToggle = async (value: boolean) => {
    if (value && isFirstShowcase) {
      setShowConfirmDialog(true);
      return;
    }
    
    await performToggle(value);
  };

  const performToggle = async (value: boolean) => {
    if (!tier) return;
    
    setLoading(true);
    
    try {
      let success = false;
      if (value) {
        success = await enableShowcase(projectId, score, tier, category);
        if (success && isFirstShowcase) {
          triggerConfetti();
          setIsFirstShowcase(false);
        }
      } else {
        success = await disableShowcase(projectId);
      }
      
      if (success) {
        setEnabled(value);
        onToggle?.(value);
      }
    } finally {
      setLoading(false);
      setShowConfirmDialog(false);
    }
  };

  if (!eligible) {
    return (
      <div className="flex items-center gap-2 text-sm text-muted-foreground">
        <EyeOff className="w-4 h-4" />
        <span>Score 80+ required to showcase</span>
      </div>
    );
  }

  if (initialLoading) {
    return (
      <div className="flex items-center gap-2">
        <div className="w-9 h-5 bg-muted rounded-full animate-pulse" />
        <span className="text-sm text-muted-foreground">Loading...</span>
      </div>
    );
  }

  return (
    <>
      <div className="flex items-center gap-3">
        <Switch
          id={`showcase-${projectId}`}
          checked={enabled}
          onCheckedChange={handleToggle}
          disabled={loading}
        />
        <Label
          htmlFor={`showcase-${projectId}`}
          className="flex items-center gap-2 cursor-pointer"
        >
          <AnimatePresence mode="wait">
            {enabled ? (
              <motion.div
                key="enabled"
                initial={{ opacity: 0, scale: 0.8 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0, scale: 0.8 }}
                className="flex items-center gap-2"
              >
                <Eye className="w-4 h-4 text-primary" />
                <span className="text-sm font-medium">Showcased</span>
                {tier && <ShowcaseBadge tier={tier} size="sm" animate={false} />}
              </motion.div>
            ) : (
              <motion.div
                key="disabled"
                initial={{ opacity: 0, scale: 0.8 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0, scale: 0.8 }}
                className="flex items-center gap-2"
              >
                <EyeOff className="w-4 h-4 text-muted-foreground" />
                <span className="text-sm text-muted-foreground">Enable Showcase</span>
              </motion.div>
            )}
          </AnimatePresence>
        </Label>
      </div>

      {/* First-time confirmation dialog */}
      <Dialog open={showConfirmDialog} onOpenChange={setShowConfirmDialog}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <Trophy className="w-5 h-5 text-primary" />
              Showcase Your Project!
            </DialogTitle>
            <DialogDescription asChild>
              <div className="space-y-3">
                <p>
                  You're about to showcase <strong>"{projectTitle}"</strong> to the entire VisionaryDev.Pro community!
                </p>
                <div className="flex items-center gap-2 p-3 rounded-lg bg-muted">
                  <Sparkles className="w-5 h-5 text-primary" />
                  <div>
                    <div className="font-medium text-foreground">Your Tier</div>
                    {tier && <ShowcaseBadge tier={tier} size="md" />}
                  </div>
                </div>
                <p className="text-sm">
                  Your project will appear on the landing page and showcase gallery, inspiring other builders!
                </p>
              </div>
            </DialogDescription>
          </DialogHeader>
          <DialogFooter className="gap-2">
            <Button variant="outline" onClick={() => setShowConfirmDialog(false)}>
              Maybe Later
            </Button>
            <Button
              onClick={() => performToggle(true)}
              disabled={loading}
              className="gap-2"
            >
              <Sparkles className="w-4 h-4" />
              {loading ? 'Showcasing...' : 'Showcase Now!'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
};
