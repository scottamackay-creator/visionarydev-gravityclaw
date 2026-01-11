import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Rocket, Loader2, ExternalLink, Copy, Check } from "lucide-react";
import { useR2Deploy } from "@/hooks/useR2Deploy";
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
  const [showSuccessDialog, setShowSuccessDialog] = useState(false);
  const [copied, setCopied] = useState(false);

  const handleDeploy = async () => {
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

  const copyUrl = () => {
    if (lastDeployment?.url) {
      navigator.clipboard.writeText(lastDeployment.url);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    }
  };

  return (
    <>
      <Button
        onClick={handleDeploy}
        disabled={isDeploying || !html}
        variant={variant}
        size={size}
        className={className}
      >
        {isDeploying ? (
          <>
            <Loader2 className="mr-2 h-4 w-4 animate-spin" />
            Deploying...
          </>
        ) : (
          <>
            <Rocket className="mr-2 h-4 w-4" />
            Deploy to Cloud
          </>
        )}
      </Button>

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
