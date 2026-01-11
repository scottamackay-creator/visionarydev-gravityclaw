import { useState } from "react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { SubscriptionBadge } from "@/components/ui/subscription-badge";
import { useAuth } from "@/contexts/AuthContext";
import { Crown, Sparkles, Infinity as InfinityIcon, Calendar, ArrowUpRight, Gift } from "lucide-react";
import { useSubscriptionLimits } from "@/hooks/useSubscriptionLimits";
import { RedeemCodeDialog } from "@/components/redeem/RedeemCodeDialog";

export function SubscriptionCard() {
  const { subscriptionTier, isLifetime, profile, hasEnterpriseAccess } = useAuth();
  const limits = useSubscriptionLimits();
  const [redeemOpen, setRedeemOpen] = useState(false);

  const formatDate = (dateString: string | null) => {
    if (!dateString) return null;
    return new Date(dateString).toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'long',
      day: 'numeric'
    });
  };

  return (
    <Card className="border-border/50 overflow-hidden">
      {hasEnterpriseAccess && (
        <div className="h-1 bg-gradient-to-r from-amber-500 via-yellow-400 to-amber-500" />
      )}
      <CardHeader className="pb-3">
        <div className="flex items-center justify-between">
          <CardTitle className="text-lg flex items-center gap-2">
            {hasEnterpriseAccess ? (
              <Crown className="w-5 h-5 text-amber-500" />
            ) : (
              <Sparkles className="w-5 h-5 text-primary" />
            )}
            Your Plan
          </CardTitle>
          <SubscriptionBadge tier={subscriptionTier} isLifetime={isLifetime} />
        </div>
        <CardDescription>
          {isLifetime ? (
            <span className="flex items-center gap-1 text-amber-600 dark:text-amber-400">
              <InfinityIcon className="w-4 h-4" />
              Lifetime access - Never expires
            </span>
          ) : profile?.subscription_expires_at ? (
            <span className="flex items-center gap-1">
              <Calendar className="w-4 h-4" />
              Renews {formatDate(profile.subscription_expires_at)}
            </span>
          ) : (
            "Upgrade to unlock more features"
          )}
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="space-y-2 text-sm">
          <div className="flex justify-between text-muted-foreground">
            <span>Projects</span>
            <span className="font-medium text-foreground">
              {!isFinite(limits.maxProjects) ? 'Unlimited' : limits.maxProjects}
            </span>
          </div>
          <div className="flex justify-between text-muted-foreground">
            <span>Storage</span>
            <span className="font-medium text-foreground">
              {!isFinite(limits.maxStorage) ? 'Unlimited' : `${limits.maxStorage} GB`}
            </span>
          </div>
          <div className="flex justify-between text-muted-foreground">
            <span>Premium Templates</span>
            <span className="font-medium text-foreground">
              {limits.premiumTemplates ? 'Included' : 'Not included'}
            </span>
          </div>
          <div className="flex justify-between text-muted-foreground">
            <span>Priority Support</span>
            <span className="font-medium text-foreground">
              {limits.prioritySupport ? 'Included' : 'Not included'}
            </span>
          </div>
        </div>

        {subscriptionTier === 'free' && (
          <Button className="w-full gap-2" variant="default">
            Upgrade to Pro
            <ArrowUpRight className="w-4 h-4" />
          </Button>
        )}
        {subscriptionTier === 'pro' && !hasEnterpriseAccess && (
          <Button className="w-full gap-2" variant="outline">
            Upgrade to Enterprise
            <ArrowUpRight className="w-4 h-4" />
          </Button>
        )}

        <Button 
          variant="ghost" 
          size="sm" 
          className="w-full gap-2 mt-2 text-muted-foreground hover:text-foreground"
          onClick={() => setRedeemOpen(true)}
        >
          <Gift className="w-4 h-4" />
          Have a code?
        </Button>
        
        <RedeemCodeDialog open={redeemOpen} onOpenChange={setRedeemOpen} />
      </CardContent>
    </Card>
  );
}
