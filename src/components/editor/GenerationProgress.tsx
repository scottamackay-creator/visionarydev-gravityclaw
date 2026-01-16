import { motion } from "framer-motion";
import { Sparkles, Loader2, Check, Wand2, Image, Film } from "lucide-react";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";

interface GenerationProgressProps {
  type: "image" | "video";
  status: "analyzing" | "generating" | "finalizing" | "complete" | "error";
  progress?: number;
  estimatedTime?: number;
  onCancel?: () => void;
}

export function GenerationProgress({
  type,
  status,
  progress = 0,
  estimatedTime,
  onCancel,
}: GenerationProgressProps) {
  const steps = [
    { id: "analyzing", label: "Analyzing context", icon: Wand2 },
    { id: "generating", label: type === "video" ? "Generating frames" : "Creating image", icon: type === "video" ? Film : Image },
    { id: "finalizing", label: "Finalizing", icon: Sparkles },
  ];

  const currentStepIndex = steps.findIndex(s => s.id === status);

  return (
    <div className="flex flex-col items-center justify-center p-8 space-y-6">
      {/* Animated gradient background */}
      <div className="relative w-32 h-32">
        <motion.div
          animate={{
            rotate: 360,
            scale: [1, 1.1, 1],
          }}
          transition={{
            rotate: { duration: 3, repeat: Infinity, ease: "linear" },
            scale: { duration: 2, repeat: Infinity, ease: "easeInOut" },
          }}
          className="absolute inset-0 rounded-full bg-gradient-to-r from-primary via-purple-500 to-primary opacity-30 blur-xl"
        />
        
        <motion.div
          animate={{
            rotate: -360,
          }}
          transition={{
            duration: 4,
            repeat: Infinity,
            ease: "linear",
          }}
          className="absolute inset-2 rounded-full bg-gradient-to-r from-primary/50 to-purple-500/50 opacity-50 blur-lg"
        />
        
        <div className="absolute inset-4 rounded-full bg-background flex items-center justify-center">
          <motion.div
            animate={{
              scale: [1, 1.2, 1],
              opacity: [0.5, 1, 0.5],
            }}
            transition={{
              duration: 2,
              repeat: Infinity,
              ease: "easeInOut",
            }}
          >
            {status === "complete" ? (
              <Check className="w-12 h-12 text-green-500" />
            ) : status === "error" ? (
              <span className="text-3xl">❌</span>
            ) : (
              <Loader2 className="w-12 h-12 text-primary animate-spin" />
            )}
          </motion.div>
        </div>
      </div>

      {/* Step indicators */}
      <div className="flex items-center gap-2">
        {steps.map((step, index) => {
          const isActive = index === currentStepIndex;
          const isComplete = index < currentStepIndex || status === "complete";
          
          return (
            <div key={step.id} className="flex items-center gap-2">
              <motion.div
                initial={{ scale: 0.8, opacity: 0.5 }}
                animate={{
                  scale: isActive ? 1 : 0.8,
                  opacity: isActive || isComplete ? 1 : 0.5,
                }}
                className={cn(
                  "flex items-center gap-2 px-3 py-1.5 rounded-full text-sm font-medium transition-colors",
                  isComplete && "bg-green-500/20 text-green-600",
                  isActive && "bg-primary/20 text-primary",
                  !isComplete && !isActive && "bg-muted text-muted-foreground"
                )}
              >
                <step.icon className="w-4 h-4" />
                <span className="hidden sm:inline">{step.label}</span>
              </motion.div>
              
              {index < steps.length - 1 && (
                <div className={cn(
                  "w-8 h-0.5 rounded transition-colors",
                  index < currentStepIndex ? "bg-green-500" : "bg-muted"
                )} />
              )}
            </div>
          );
        })}
      </div>

      {/* Progress bar */}
      {type === "video" && progress > 0 && (
        <div className="w-full max-w-xs">
          <div className="flex justify-between text-xs text-muted-foreground mb-1">
            <span>Progress</span>
            <span>{Math.round(progress)}%</span>
          </div>
          <div className="h-2 bg-muted rounded-full overflow-hidden">
            <motion.div
              initial={{ width: 0 }}
              animate={{ width: `${progress}%` }}
              className="h-full bg-gradient-to-r from-primary to-purple-500"
            />
          </div>
        </div>
      )}

      {/* Estimated time */}
      {estimatedTime && status !== "complete" && status !== "error" && (
        <p className="text-sm text-muted-foreground">
          Estimated time: ~{estimatedTime} seconds
        </p>
      )}

      {/* Cancel button */}
      {onCancel && status !== "complete" && status !== "error" && (
        <Button variant="ghost" size="sm" onClick={onCancel}>
          Cancel
        </Button>
      )}

      {/* Status messages */}
      <motion.p
        key={status}
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        className="text-center text-muted-foreground"
      >
        {status === "analyzing" && "Understanding your design context..."}
        {status === "generating" && (type === "video" 
          ? "Creating your video... This may take a moment." 
          : "Generating your image...")}
        {status === "finalizing" && "Almost there! Polishing the final result..."}
        {status === "complete" && "Done! Your media is ready."}
        {status === "error" && "Something went wrong. Please try again."}
      </motion.p>
    </div>
  );
}
