import { motion } from "framer-motion";
import { Check, Circle } from "lucide-react";
import { cn } from "@/lib/utils";

interface OnboardingProgressProps {
  steps: { id: string; label: string }[];
  currentStep: number;
  className?: string;
}

export function OnboardingProgress({ steps, currentStep, className }: OnboardingProgressProps) {
  return (
    <div className={cn("flex items-center gap-2", className)}>
      {steps.map((step, index) => (
        <div key={step.id} className="flex items-center">
          <motion.div
            initial={{ scale: 0.8, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            transition={{ delay: index * 0.1 }}
            className={cn(
              "flex items-center justify-center w-8 h-8 rounded-full border-2 transition-all",
              index < currentStep
                ? "bg-primary border-primary text-primary-foreground"
                : index === currentStep
                ? "border-primary text-primary bg-primary/10"
                : "border-muted text-muted-foreground"
            )}
          >
            {index < currentStep ? (
              <Check className="w-4 h-4" />
            ) : (
              <span className="text-xs font-medium">{index + 1}</span>
            )}
          </motion.div>
          
          {index < steps.length - 1 && (
            <div 
              className={cn(
                "w-8 h-0.5 mx-1 transition-colors",
                index < currentStep ? "bg-primary" : "bg-muted"
              )}
            />
          )}
        </div>
      ))}
    </div>
  );
}
