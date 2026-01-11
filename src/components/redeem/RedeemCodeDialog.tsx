import { useState, useEffect } from "react";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { 
  Gift, 
  Check, 
  X, 
  Loader2, 
  Sparkles,
  Zap,
  Crown,
  Star
} from "lucide-react";
import { useRedeemCode } from "@/hooks/useRedeemCode";
import { cn } from "@/lib/utils";
import confetti from "canvas-confetti";

interface RedeemCodeDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

export function RedeemCodeDialog({ open, onOpenChange }: RedeemCodeDialogProps) {
  const [code, setCode] = useState("");
  const [validationResult, setValidationResult] = useState<{
    valid: boolean;
    error?: string;
    benefitDescription?: string;
    codeData?: any;
  } | null>(null);
  const [redeemed, setRedeemed] = useState(false);

  const { validateCode, redeemCode, validating, redeeming } = useRedeemCode();

  // Reset state when dialog closes
  useEffect(() => {
    if (!open) {
      setTimeout(() => {
        setCode("");
        setValidationResult(null);
        setRedeemed(false);
      }, 200);
    }
  }, [open]);

  // Validate code as user types (debounced)
  useEffect(() => {
    if (code.length < 3) {
      setValidationResult(null);
      return;
    }

    const timer = setTimeout(async () => {
      const result = await validateCode(code);
      setValidationResult({
        valid: result.valid,
        error: result.error,
        benefitDescription: result.benefitDescription,
        codeData: result.code
      });
    }, 500);

    return () => clearTimeout(timer);
  }, [code]);

  const handleRedeem = async () => {
    if (!validationResult?.valid || !validationResult.codeData) return;

    const success = await redeemCode(validationResult.codeData);
    
    if (success) {
      setRedeemed(true);
      // Celebration!
      confetti({
        particleCount: 100,
        spread: 70,
        origin: { y: 0.6 }
      });
    }
  };

  const getCodeTypeIcon = (codeType?: string) => {
    switch (codeType) {
      case 'subscription_upgrade':
        return <Crown className="w-5 h-5 text-amber-500" />;
      case 'xp_bonus':
        return <Zap className="w-5 h-5 text-yellow-500" />;
      case 'feature_unlock':
        return <Star className="w-5 h-5 text-purple-500" />;
      default:
        return <Sparkles className="w-5 h-5 text-primary" />;
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Gift className="w-5 h-5 text-primary" />
            Redeem Code
          </DialogTitle>
          <DialogDescription>
            Enter your promotional or upgrade code below
          </DialogDescription>
        </DialogHeader>

        {redeemed ? (
          // Success State
          <div className="py-8 text-center space-y-4">
            <div className="w-16 h-16 mx-auto rounded-full bg-green-500/20 flex items-center justify-center">
              <Check className="w-8 h-8 text-green-500" />
            </div>
            <div>
              <h3 className="text-lg font-semibold">Code Redeemed!</h3>
              <p className="text-sm text-muted-foreground mt-1">
                {validationResult?.benefitDescription}
              </p>
            </div>
            <Button onClick={() => onOpenChange(false)} className="mt-4">
              Done
            </Button>
          </div>
        ) : (
          // Input State
          <div className="space-y-4 py-4">
            {/* Code Input */}
            <div className="relative">
              <Input
                placeholder="Enter your code..."
                value={code}
                onChange={(e) => setCode(e.target.value.toUpperCase())}
                className={cn(
                  "text-center text-lg font-mono tracking-wider pr-10",
                  validationResult?.valid && "border-green-500 focus-visible:ring-green-500",
                  validationResult?.error && "border-destructive focus-visible:ring-destructive"
                )}
                disabled={redeeming}
              />
              <div className="absolute right-3 top-1/2 -translate-y-1/2">
                {validating && (
                  <Loader2 className="w-4 h-4 animate-spin text-muted-foreground" />
                )}
                {!validating && validationResult?.valid && (
                  <Check className="w-4 h-4 text-green-500" />
                )}
                {!validating && validationResult?.error && (
                  <X className="w-4 h-4 text-destructive" />
                )}
              </div>
            </div>

            {/* Validation Feedback */}
            {validationResult && (
              <div className={cn(
                "p-4 rounded-lg border",
                validationResult.valid 
                  ? "bg-green-500/10 border-green-500/30" 
                  : "bg-destructive/10 border-destructive/30"
              )}>
                {validationResult.valid ? (
                  <div className="space-y-2">
                    <div className="flex items-center gap-2">
                      {getCodeTypeIcon(validationResult.codeData?.code_type)}
                      <span className="font-medium text-green-600 dark:text-green-400">
                        Valid code!
                      </span>
                    </div>
                    <p className="text-sm">
                      You'll receive: <strong>{validationResult.benefitDescription}</strong>
                    </p>
                    {validationResult.codeData?.campaign_name && (
                      <Badge variant="outline" className="text-xs">
                        {validationResult.codeData.campaign_name}
                      </Badge>
                    )}
                  </div>
                ) : (
                  <p className="text-sm text-destructive">
                    {validationResult.error}
                  </p>
                )}
              </div>
            )}

            {/* Action Buttons */}
            <div className="flex gap-2 pt-2">
              <Button 
                variant="outline" 
                onClick={() => onOpenChange(false)}
                className="flex-1"
                disabled={redeeming}
              >
                Cancel
              </Button>
              <Button
                onClick={handleRedeem}
                disabled={!validationResult?.valid || redeeming}
                className="flex-1 gap-2"
              >
                {redeeming ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" />
                    Redeeming...
                  </>
                ) : (
                  <>
                    <Gift className="w-4 h-4" />
                    Redeem Now
                  </>
                )}
              </Button>
            </div>
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
}
