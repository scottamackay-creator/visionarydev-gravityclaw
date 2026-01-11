import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { CheckCircle, XCircle, Loader2 } from "lucide-react";
import { cn } from "@/lib/utils";

interface SolutionFeedbackProps {
  attemptId: string;
  solutionDescription: string;
  onSubmit: (worked: boolean, feedback?: string) => Promise<void>;
  onDismiss: () => void;
}

export function SolutionFeedback({
  attemptId,
  solutionDescription,
  onSubmit,
  onDismiss,
}: SolutionFeedbackProps) {
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [showFeedbackInput, setShowFeedbackInput] = useState(false);
  const [feedback, setFeedback] = useState("");

  const handleWorked = async () => {
    setIsSubmitting(true);
    try {
      await onSubmit(true);
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleDidntWork = () => {
    setShowFeedbackInput(true);
  };

  const handleSubmitFeedback = async () => {
    setIsSubmitting(true);
    try {
      await onSubmit(false, feedback || undefined);
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="p-3 bg-muted/30 border border-border/50 rounded-lg space-y-3">
      <div className="flex items-start gap-2">
        <div className="flex-1">
          <p className="text-xs font-medium text-foreground mb-1">
            Did this solution help?
          </p>
          <p className="text-xs text-muted-foreground line-clamp-2">
            {solutionDescription}
          </p>
        </div>
      </div>

      {!showFeedbackInput ? (
        <div className="flex items-center gap-2">
          <Button
            size="sm"
            variant="outline"
            className={cn(
              "h-7 gap-1.5 text-xs",
              "hover:bg-green-500/10 hover:text-green-600 hover:border-green-500/30"
            )}
            onClick={handleWorked}
            disabled={isSubmitting}
          >
            {isSubmitting ? (
              <Loader2 className="w-3 h-3 animate-spin" />
            ) : (
              <CheckCircle className="w-3 h-3" />
            )}
            Yes, it worked!
          </Button>
          <Button
            size="sm"
            variant="outline"
            className={cn(
              "h-7 gap-1.5 text-xs",
              "hover:bg-red-500/10 hover:text-red-600 hover:border-red-500/30"
            )}
            onClick={handleDidntWork}
            disabled={isSubmitting}
          >
            <XCircle className="w-3 h-3" />
            Didn't work
          </Button>
          <Button
            size="sm"
            variant="ghost"
            className="h-7 text-xs text-muted-foreground"
            onClick={onDismiss}
            disabled={isSubmitting}
          >
            Skip
          </Button>
        </div>
      ) : (
        <div className="space-y-2">
          <Textarea
            placeholder="What went wrong? (optional - helps us improve)"
            value={feedback}
            onChange={(e) => setFeedback(e.target.value)}
            className="min-h-[60px] text-xs resize-none"
          />
          <div className="flex items-center gap-2">
            <Button
              size="sm"
              variant="outline"
              className="h-7 text-xs"
              onClick={handleSubmitFeedback}
              disabled={isSubmitting}
            >
              {isSubmitting ? (
                <Loader2 className="w-3 h-3 animate-spin mr-1" />
              ) : null}
              Submit Feedback
            </Button>
            <Button
              size="sm"
              variant="ghost"
              className="h-7 text-xs text-muted-foreground"
              onClick={() => setShowFeedbackInput(false)}
              disabled={isSubmitting}
            >
              Back
            </Button>
          </div>
        </div>
      )}
    </div>
  );
}
