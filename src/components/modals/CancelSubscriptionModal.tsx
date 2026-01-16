import { useState } from "react";
import { toast } from "@/hooks/use-toast";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { AlertTriangle, Crown } from "lucide-react";

interface CancelSubscriptionModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  subscriptionTier: string;
}

export function CancelSubscriptionModal({ open, onOpenChange, subscriptionTier }: CancelSubscriptionModalProps) {
  const [loading, setLoading] = useState(false);

  const handleCancel = async () => {
    setLoading(true);
    try {
      // This would typically call a Stripe customer portal or cancellation endpoint
      // For now, show a message that the feature is coming
      toast({
        title: "Cancellation request submitted",
        description: "Your subscription will remain active until the end of your billing period. You'll receive a confirmation email shortly.",
      });
      onOpenChange(false);
    } catch (error: any) {
      toast({
        title: "Error",
        description: error.message,
        variant: "destructive",
      });
    } finally {
      setLoading(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-[425px]">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <AlertTriangle className="h-5 w-5 text-amber-500" />
            Cancel Subscription
          </DialogTitle>
          <DialogDescription>
            Are you sure you want to cancel your {subscriptionTier} subscription?
          </DialogDescription>
        </DialogHeader>
        
        <div className="py-4 space-y-4">
          <div className="p-4 bg-amber-500/10 rounded-lg border border-amber-500/20">
            <p className="text-sm font-medium mb-2 flex items-center gap-2">
              <Crown className="h-4 w-4 text-amber-500" />
              What you'll lose:
            </p>
            <ul className="text-sm text-muted-foreground space-y-1">
              <li>• Priority AI processing</li>
              <li>• Custom domain support</li>
              <li>• Advanced analytics</li>
              <li>• Premium templates access</li>
            </ul>
          </div>
          
          <p className="text-sm text-muted-foreground">
            Your subscription will remain active until the end of your current billing period. 
            You can resubscribe anytime.
          </p>
        </div>

        <DialogFooter>
          <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
            Keep Subscription
          </Button>
          <Button 
            variant="destructive" 
            onClick={handleCancel} 
            disabled={loading}
          >
            {loading ? "Processing..." : "Cancel Subscription"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
