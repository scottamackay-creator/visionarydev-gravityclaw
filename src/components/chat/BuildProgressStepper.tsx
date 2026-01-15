import { motion } from "framer-motion";
import { MessageSquare, Eye, Globe, Check } from "lucide-react";
import { cn } from "@/lib/utils";

interface BuildProgressStepperProps {
  hasMessages: boolean;
  hasPreview: boolean;
  isPublished: boolean;
  className?: string;
}

const STEPS = [
  { id: "describe", label: "Describe", icon: MessageSquare },
  { id: "preview", label: "Preview", icon: Eye },
  { id: "publish", label: "Publish", icon: Globe },
];

export function BuildProgressStepper({
  hasMessages,
  hasPreview,
  isPublished,
  className,
}: BuildProgressStepperProps) {
  const stepStatus = [hasMessages, hasPreview, isPublished];
  
  // Find current step (first incomplete)
  const currentStepIndex = stepStatus.findIndex((done) => !done);
  const activeStep = currentStepIndex === -1 ? STEPS.length : currentStepIndex;

  return (
    <div className={cn("flex items-center gap-1", className)}>
      {STEPS.map((step, index) => {
        const Icon = step.icon;
        const isComplete = stepStatus[index];
        const isCurrent = index === activeStep;
        const isPending = index > activeStep;

        return (
          <div key={step.id} className="flex items-center">
            <motion.div
              initial={{ scale: 0.9, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              transition={{ delay: index * 0.1 }}
              className={cn(
                "flex items-center gap-1.5 px-2 py-1 rounded-full text-xs font-medium transition-all",
                isComplete && "bg-green-500/10 text-green-600 dark:text-green-400",
                isCurrent && "bg-primary/10 text-primary ring-1 ring-primary/30",
                isPending && "bg-muted/50 text-muted-foreground"
              )}
            >
              <div
                className={cn(
                  "w-4 h-4 rounded-full flex items-center justify-center transition-colors",
                  isComplete && "bg-green-500 text-white",
                  isCurrent && "bg-primary text-primary-foreground",
                  isPending && "bg-muted"
                )}
              >
                {isComplete ? (
                  <Check className="w-2.5 h-2.5" />
                ) : (
                  <Icon className="w-2.5 h-2.5" />
                )}
              </div>
              <span className="hidden sm:inline">{step.label}</span>
            </motion.div>

            {/* Connector */}
            {index < STEPS.length - 1 && (
              <div
                className={cn(
                  "w-4 h-0.5 mx-0.5 transition-colors",
                  stepStatus[index] ? "bg-green-500/50" : "bg-border"
                )}
              />
            )}
          </div>
        );
      })}
    </div>
  );
}
