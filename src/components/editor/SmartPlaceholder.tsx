import { useState } from "react";
import { cn } from "@/lib/utils";
import { Sparkles, Image, Film, Wand2 } from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";
import { AIMediaGeneratorModal } from "./AIMediaGeneratorModal";

export interface PlaceholderContext {
  sectionType?: string;
  nearbyText?: string;
  suggestedPrompt?: string;
  aspectRatio?: string;
}

interface SmartPlaceholderProps {
  type: "image" | "video";
  aspectRatio?: string;
  context?: PlaceholderContext;
  onGenerate: (url: string) => void;
  className?: string;
}

export function SmartPlaceholder({
  type,
  aspectRatio = "16:9",
  context,
  onGenerate,
  className,
}: SmartPlaceholderProps) {
  const [isHovered, setIsHovered] = useState(false);
  const [isModalOpen, setIsModalOpen] = useState(false);

  const handleGenerated = (url: string) => {
    onGenerate(url);
    setIsModalOpen(false);
  };

  const Icon = type === "video" ? Film : Image;

  // Calculate aspect ratio dimensions
  const getAspectRatioPadding = () => {
    const ratios: Record<string, string> = {
      "1:1": "100%",
      "16:9": "56.25%",
      "4:3": "75%",
      "9:16": "177.78%",
      "3:2": "66.67%",
      "2:3": "150%",
    };
    return ratios[aspectRatio] || "56.25%";
  };

  return (
    <>
      <div
        className={cn(
          "relative cursor-pointer overflow-hidden rounded-lg transition-all duration-300",
          "border-2 border-dashed",
          isHovered ? "border-primary bg-primary/10" : "border-muted-foreground/30 bg-muted/20",
          className
        )}
        style={{ paddingBottom: getAspectRatioPadding() }}
        onMouseEnter={() => setIsHovered(true)}
        onMouseLeave={() => setIsHovered(false)}
        onClick={() => setIsModalOpen(true)}
      >
        {/* Animated gradient border */}
        <AnimatePresence>
          {isHovered && (
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="absolute inset-0 pointer-events-none"
            >
              <div className="absolute inset-0 bg-gradient-to-r from-primary/20 via-purple-500/20 to-primary/20 animate-pulse" />
              <div className="absolute inset-0 bg-[radial-gradient(circle_at_50%_50%,hsl(var(--primary)/0.1),transparent_70%)]" />
            </motion.div>
          )}
        </AnimatePresence>

        {/* Center content */}
        <div className="absolute inset-0 flex flex-col items-center justify-center gap-3">
          <motion.div
            animate={{
              scale: isHovered ? 1.1 : 1,
              rotate: isHovered ? [0, -5, 5, 0] : 0,
            }}
            transition={{ duration: 0.3 }}
            className={cn(
              "relative flex items-center justify-center",
              "w-16 h-16 rounded-full",
              isHovered
                ? "bg-gradient-to-br from-primary to-purple-600 shadow-lg shadow-primary/30"
                : "bg-muted"
            )}
          >
            <Icon
              className={cn(
                "w-7 h-7 transition-colors",
                isHovered ? "text-primary-foreground" : "text-muted-foreground"
              )}
            />
            
            {/* Sparkle animation */}
            <AnimatePresence>
              {isHovered && (
                <motion.div
                  initial={{ scale: 0, opacity: 0 }}
                  animate={{ scale: 1, opacity: 1 }}
                  exit={{ scale: 0, opacity: 0 }}
                  className="absolute -top-1 -right-1"
                >
                  <Sparkles className="w-5 h-5 text-yellow-400 animate-pulse" />
                </motion.div>
              )}
            </AnimatePresence>
          </motion.div>

          <motion.div
            animate={{ opacity: isHovered ? 1 : 0.7, y: isHovered ? 0 : 2 }}
            className="text-center"
          >
            <div className="flex items-center gap-2 justify-center">
              <Wand2 className={cn(
                "w-4 h-4 transition-colors",
                isHovered ? "text-primary" : "text-muted-foreground"
              )} />
              <span className={cn(
                "text-sm font-medium transition-colors",
                isHovered ? "text-primary" : "text-muted-foreground"
              )}>
                Generate with AI
              </span>
            </div>
            <p className="text-xs text-muted-foreground mt-1">
              Click to create {type === "video" ? "a video" : "an image"}
            </p>
          </motion.div>
        </div>

        {/* Corner decorations */}
        <AnimatePresence>
          {isHovered && (
            <>
              {[0, 1, 2, 3].map((i) => (
                <motion.div
                  key={i}
                  initial={{ scale: 0, opacity: 0 }}
                  animate={{ scale: 1, opacity: 0.6 }}
                  exit={{ scale: 0, opacity: 0 }}
                  transition={{ delay: i * 0.05 }}
                  className={cn(
                    "absolute w-3 h-3 border-2 border-primary rounded-full",
                    i === 0 && "top-2 left-2",
                    i === 1 && "top-2 right-2",
                    i === 2 && "bottom-2 left-2",
                    i === 3 && "bottom-2 right-2"
                  )}
                />
              ))}
            </>
          )}
        </AnimatePresence>
      </div>

      <AIMediaGeneratorModal
        open={isModalOpen}
        onOpenChange={setIsModalOpen}
        mediaType={type}
        aspectRatio={aspectRatio}
        context={context}
        onGenerated={handleGenerated}
      />
    </>
  );
}
