import { useState } from "react";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Label } from "@/components/ui/label";
import { AlertTriangle, ExternalLink, Scale, Shield } from "lucide-react";
import { Link } from "react-router-dom";

interface ExternalSiteConfirmationModalProps {
  isOpen: boolean;
  onClose: () => void;
  onConfirm: () => void;
  targetUrl: string;
  featureName?: string;
}

export function ExternalSiteConfirmationModal({
  isOpen,
  onClose,
  onConfirm,
  targetUrl,
  featureName = "design inspiration",
}: ExternalSiteConfirmationModalProps) {
  const [hasRights, setHasRights] = useState(false);
  const [understandsTransformation, setUnderstandsTransformation] = useState(false);
  const [acceptsResponsibility, setAcceptsResponsibility] = useState(false);

  const canConfirm = hasRights && understandsTransformation && acceptsResponsibility;

  const handleConfirm = () => {
    if (canConfirm) {
      onConfirm();
      // Reset checkboxes for next time
      setHasRights(false);
      setUnderstandsTransformation(false);
      setAcceptsResponsibility(false);
    }
  };

  const handleClose = () => {
    setHasRights(false);
    setUnderstandsTransformation(false);
    setAcceptsResponsibility(false);
    onClose();
  };

  // Extract domain for display
  let domain = targetUrl;
  try {
    domain = new URL(targetUrl).hostname;
  } catch {
    // Keep original if parsing fails
  }

  return (
    <Dialog open={isOpen} onOpenChange={handleClose}>
      <DialogContent className="sm:max-w-lg">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Shield className="h-5 w-5 text-primary" />
            Confirm External Site Access
          </DialogTitle>
          <DialogDescription>
            You're about to use {featureName} from an external website.
            Please confirm the following before proceeding.
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-4 py-4">
          {/* Target URL Display */}
          <div className="p-3 bg-muted rounded-lg flex items-center gap-2 text-sm">
            <ExternalLink className="h-4 w-4 text-muted-foreground flex-shrink-0" />
            <span className="font-mono text-xs truncate">{domain}</span>
          </div>

          {/* Warning Banner */}
          <div className="flex items-start gap-3 p-3 bg-yellow-500/10 border border-yellow-500/20 rounded-lg">
            <AlertTriangle className="h-5 w-5 text-yellow-500 flex-shrink-0 mt-0.5" />
            <div className="text-sm">
              <p className="font-medium text-yellow-600 dark:text-yellow-400">
                Legal Responsibility Notice
              </p>
              <p className="text-muted-foreground mt-1">
                You are responsible for ensuring you have the right to use this site's
                design elements. We recommend checking their Terms of Service.
              </p>
            </div>
          </div>

          {/* Confirmation Checkboxes */}
          <div className="space-y-4">
            <div className="flex items-start space-x-3">
              <Checkbox
                id="rights"
                checked={hasRights}
                onCheckedChange={(checked) => setHasRights(checked === true)}
              />
              <Label htmlFor="rights" className="text-sm leading-relaxed cursor-pointer">
                I confirm I have the right to use this site's design for inspiration,
                or this site allows such use in their Terms of Service
              </Label>
            </div>

            <div className="flex items-start space-x-3">
              <Checkbox
                id="transformation"
                checked={understandsTransformation}
                onCheckedChange={(checked) => setUnderstandsTransformation(checked === true)}
              />
              <Label htmlFor="transformation" className="text-sm leading-relaxed cursor-pointer">
                I understand that designs will be transformed 25%+ to ensure originality
                and avoid direct copying
              </Label>
            </div>

            <div className="flex items-start space-x-3">
              <Checkbox
                id="responsibility"
                checked={acceptsResponsibility}
                onCheckedChange={(checked) => setAcceptsResponsibility(checked === true)}
              />
              <Label htmlFor="responsibility" className="text-sm leading-relaxed cursor-pointer">
                I accept full responsibility for ensuring my use complies with applicable
                laws and the target site's terms
              </Label>
            </div>
          </div>

          {/* Links */}
          <div className="flex items-center gap-4 pt-2 text-sm">
            <Link
              to="/terms"
              className="text-primary hover:underline flex items-center gap-1"
              target="_blank"
            >
              <Scale className="h-3 w-3" />
              Our Terms of Service
            </Link>
            <a
              href={`https://${domain}/terms`}
              target="_blank"
              rel="noopener noreferrer"
              className="text-muted-foreground hover:text-foreground flex items-center gap-1"
            >
              <ExternalLink className="h-3 w-3" />
              Target Site Terms
            </a>
          </div>
        </div>

        <DialogFooter>
          <Button variant="outline" onClick={handleClose}>
            Cancel
          </Button>
          <Button onClick={handleConfirm} disabled={!canConfirm}>
            Confirm & Proceed
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
