import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Rocket, Loader2, ExternalLink, Copy, Check, ClipboardCheck } from "lucide-react";
import { useR2Deploy } from "@/hooks/useR2Deploy";
import { useReviewBoard } from "@/hooks/useReviewBoard";
import { PublishReviewModal } from "@/components/workspace/PublishReviewModal";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

interface R2DeployButtonProps {
  projectId: string;
  html: string;
  css?: string;
  js?: string;
  title: string;
  variant?: "default" | "outline" | "ghost" | "secondary";
  size?: "default" | "sm" | "lg" | "icon";
  className?: string;
}

export function R2DeployButton({
  projectId,
  html,
  css,
  js,
  title,
  variant = "default",
  size = "default",
  className,
}: R2DeployButtonProps) {
  const { deploy, isDeploying, lastDeployment } = useR2Deploy();
  const { initiateReview, checkEligibility, loading: reviewLoading } = useReviewBoard();
  
  const [showSuccessDialog, setShowSuccessDialog] = useState(false);
  const [showReviewModal, setShowReviewModal] = useState(false);
  const [reviewSessionId, setReviewSessionId] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);

  const handleDeploy = async () => {
    try {
      // Check if we have a recent approved review
      const eligibility = await checkEligibility(projectId);
      
      if (eligibility.reviewRequired) {
        // Initiate a new review
        const reviewResult = await initiateReview(
          projectId,
          undefined, // projectUrl - will be available after deploy
          title,
          html,
          css,
          js
        );
        
        if (reviewResult?.sessionId) {
          setReviewSessionId(reviewResult.sessionId);
          setShowReviewModal(true);
          return;
        }
      }
      
      // If we have an approved review or no review required, deploy directly
      await performDeploy();
    } catch (error) {
      console.error('[R2Deploy] Error checking eligibility:', error);
      // If eligibility check fails, proceed with deploy anyway
      await performDeploy();
    }
  };

  const performDeploy = async () => {
    const result = await deploy({
      projectId,
      html,
      css,
      js,
      title,
    });

    if (result.success) {
      setShowSuccessDialog(true);
    }
  };

  const handleReviewComplete = async (approved: boolean) => {
    setShowReviewModal(false);
    setReviewSessionId(null);
    
    if (approved) {
      await performDeploy();
    }
  };

  const handlePublishAnyway = async () => {
    setShowReviewModal(false);
    setReviewSessionId(null);
    await performDeploy();
  };

  const copyUrl = () => {
    if (lastDeployment?.url) {
      navigator.clipboard.writeText(lastDeployment.url);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    }
  };

  const isLoading = isDeploying || reviewLoading;

  return (
    <>
      <Button
        onClick={handleDeploy}
        disabled={isLoading || !html}
        variant={variant}
        size={size}
        className={className}
      >
        {isLoading ? (
          <>
            <Loader2 className="mr-2 h-4 w-4 animate-spin" />
            {reviewLoading ? 'Checking...' : 'Deploying...'}
          </>
        ) : (
          <>
            <Rocket className="mr-2 h-4 w-4" />
            Deploy to Cloud
          </>
        )}
      </Button>

      {/* Review Modal */}
      {reviewSessionId && (
        <PublishReviewModal
          open={showReviewModal}
          onOpenChange={setShowReviewModal}
          sessionId={reviewSessionId}
          onPublishAnyway={handlePublishAnyway}
          onReviewComplete={handleReviewComplete}
        />
      )}

      {/* Success Dialog */}
      <Dialog open={showSuccessDialog} onOpenChange={setShowSuccessDialog}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <div className="h-8 w-8 rounded-full bg-green-500/10 flex items-center justify-center">
                <Check className="h-4 w-4 text-green-500" />
              </div>
              Deployment Successful!
            </DialogTitle>
            <DialogDescription>
              Your project has been deployed and is now live.
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-4 py-4">
            <div className="space-y-2">
              <Label htmlFor="deployed-url">Live URL</Label>
              <div className="flex gap-2">
                <Input
                  id="deployed-url"
                  value={lastDeployment?.url || ""}
                  readOnly
                  className="font-mono text-sm"
                />
                <Button
                  type="button"
                  variant="outline"
                  size="icon"
                  onClick={copyUrl}
                >
                  {copied ? (
                    <Check className="h-4 w-4 text-green-500" />
                  ) : (
                    <Copy className="h-4 w-4" />
                  )}
                </Button>
              </div>
            </div>

            <div className="text-sm text-muted-foreground">
              <p>Deployed at: {lastDeployment?.deployedAt ? new Date(lastDeployment.deployedAt).toLocaleString() : "Just now"}</p>
            </div>
          </div>

          <DialogFooter className="flex-col sm:flex-row gap-2">
            <Button
              variant="outline"
              onClick={() => setShowSuccessDialog(false)}
            >
              Close
            </Button>
            <Button
              onClick={() => window.open(lastDeployment?.url, "_blank")}
              className="gap-2"
            >
              <ExternalLink className="h-4 w-4" />
              Open Live Site
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
}