import { useEffect } from "react";
import { Dialog, DialogContent } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { motion } from "framer-motion";
import { Trophy, ExternalLink, Copy, Twitter, Share2, Sparkles, Rocket } from "lucide-react";
import confetti from "canvas-confetti";
import { toast } from "sonner";

interface PublishSuccessModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  publishedUrl: string;
  projectTitle: string;
  isFirstPublish?: boolean;
}

export function PublishSuccessModal({
  open,
  onOpenChange,
  publishedUrl,
  projectTitle,
  isFirstPublish = false,
}: PublishSuccessModalProps) {
  useEffect(() => {
    if (open) {
      // Extra celebration for first publish
      if (isFirstPublish) {
        confetti({
          particleCount: 150,
          spread: 100,
          origin: { y: 0.5 },
          colors: ['#22c55e', '#3b82f6', '#a855f7', '#f59e0b'],
        });
        // Second burst
        setTimeout(() => {
          confetti({
            particleCount: 75,
            angle: 60,
            spread: 55,
            origin: { x: 0 },
          });
          confetti({
            particleCount: 75,
            angle: 120,
            spread: 55,
            origin: { x: 1 },
          });
        }, 250);
      } else {
        confetti({
          particleCount: 100,
          spread: 70,
          origin: { y: 0.6 },
        });
      }
    }
  }, [open, isFirstPublish]);

  const handleCopyUrl = () => {
    navigator.clipboard.writeText(publishedUrl);
    toast.success("URL copied to clipboard!");
  };

  const handleTwitterShare = () => {
    const text = `Just published "${projectTitle}" with VisionaryDev.Pro! 🚀\n\nCheck it out: ${publishedUrl}`;
    window.open(`https://twitter.com/intent/tweet?text=${encodeURIComponent(text)}`, "_blank");
  };

  const handleLinkedInShare = () => {
    window.open(`https://www.linkedin.com/sharing/share-offsite/?url=${encodeURIComponent(publishedUrl)}`, "_blank");
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md p-0 overflow-hidden border-border/50 bg-card">
        {/* Header gradient */}
        <div className="h-2 bg-gradient-to-r from-green-500 via-emerald-500 to-teal-500" />

        <div className="p-6 text-center">
          <motion.div
            initial={{ scale: 0, rotate: -180 }}
            animate={{ scale: 1, rotate: 0 }}
            transition={{ type: "spring", duration: 0.6 }}
            className="inline-flex items-center justify-center w-20 h-20 rounded-full bg-gradient-to-br from-green-500 to-emerald-500 mb-4 shadow-lg"
          >
            <Trophy className="w-10 h-10 text-white" />
          </motion.div>

          <motion.h2
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.2 }}
            className="text-2xl font-bold text-foreground mb-1"
          >
            {isFirstPublish ? "🎉 First Publish!" : "Your Site is Live!"}
          </motion.h2>

          <motion.p
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ delay: 0.3 }}
            className="text-muted-foreground text-sm mb-4"
          >
            {isFirstPublish
              ? "Congratulations on publishing your first site! Share it with the world!"
              : "Your changes are now live and accessible to everyone."}
          </motion.p>

          {isFirstPublish && (
            <motion.div
              initial={{ opacity: 0, scale: 0.9 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ delay: 0.4 }}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-amber-500/10 text-amber-600 border border-amber-500/20 mb-4"
            >
              <Sparkles className="w-4 h-4" />
              <span className="text-sm font-medium">+100 XP Achievement Unlocked!</span>
            </motion.div>
          )}

          {/* URL Display */}
          <motion.div
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.5 }}
            className="flex items-center gap-2 p-3 rounded-lg bg-muted/50 border border-border/50 mb-6"
          >
            <div className="flex-1 text-left truncate">
              <p className="text-xs text-muted-foreground">Published at</p>
              <p className="text-sm font-mono text-foreground truncate">{publishedUrl}</p>
            </div>
            <Button variant="ghost" size="icon" className="h-8 w-8 shrink-0" onClick={handleCopyUrl}>
              <Copy className="w-4 h-4" />
            </Button>
          </motion.div>

          {/* Action Buttons */}
          <motion.div
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.6 }}
            className="grid grid-cols-2 gap-3 mb-4"
          >
            <Button
              className="gap-2 bg-gradient-to-r from-primary to-secondary"
              onClick={() => window.open(publishedUrl, "_blank")}
            >
              <ExternalLink className="w-4 h-4" />
              View Site
            </Button>
            <Button variant="outline" className="gap-2" onClick={handleTwitterShare}>
              <Twitter className="w-4 h-4" />
              Share
            </Button>
          </motion.div>

          {/* Secondary Actions */}
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ delay: 0.7 }}
            className="flex items-center justify-center gap-4 text-xs text-muted-foreground"
          >
            <button
              onClick={handleLinkedInShare}
              className="flex items-center gap-1 hover:text-foreground transition-colors"
            >
              <Share2 className="w-3.5 h-3.5" />
              LinkedIn
            </button>
            <span>•</span>
            <button
              onClick={() => onOpenChange(false)}
              className="flex items-center gap-1 hover:text-foreground transition-colors"
            >
              <Rocket className="w-3.5 h-3.5" />
              Keep Building
            </button>
          </motion.div>
        </div>
      </DialogContent>
    </Dialog>
  );
}
