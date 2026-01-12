import { useCredits } from "@/hooks/useCredits";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Coins, Gift, TrendingUp, Sparkles } from "lucide-react";
import { Progress } from "@/components/ui/progress";
import { useSubscriptionLimits } from "@/hooks/useSubscriptionLimits";
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from "@/components/ui/tooltip";

interface CreditDisplayProps {
  compact?: boolean;
  showClaimButton?: boolean;
}

export function CreditDisplay({ compact = false, showClaimButton = true }: CreditDisplayProps) {
  const { balance, usedThisMonth, claimDailyBonus, canClaimDailyBonus, loading } = useCredits();
  const limits = useSubscriptionLimits();
  
  const monthlyCredits = limits.monthlyCredits;
  const usagePercent = monthlyCredits > 0 ? (usedThisMonth / monthlyCredits) * 100 : 0;
  const isLow = balance < monthlyCredits * 0.2;
  const canClaim = canClaimDailyBonus();

  if (loading) {
    return (
      <div className="animate-pulse bg-muted rounded-lg h-10 w-24" />
    );
  }

  if (compact) {
    return (
      <TooltipProvider>
        <Tooltip>
          <TooltipTrigger asChild>
            <div className={`flex items-center gap-2 px-3 py-1.5 rounded-full ${
              isLow ? 'bg-destructive/10 text-destructive' : 'bg-primary/10 text-primary'
            }`}>
              <Coins className="w-4 h-4" />
              <span className="font-semibold">{balance.toLocaleString()}</span>
              {canClaim && showClaimButton && (
                <button 
                  onClick={claimDailyBonus}
                  className="ml-1 p-0.5 hover:scale-110 transition-transform"
                >
                  <Gift className="w-4 h-4 text-amber-500 animate-pulse" />
                </button>
              )}
            </div>
          </TooltipTrigger>
          <TooltipContent>
            <p>Credits remaining this month</p>
            <p className="text-xs text-muted-foreground">Used: {usedThisMonth} / {monthlyCredits}</p>
          </TooltipContent>
        </Tooltip>
      </TooltipProvider>
    );
  }

  return (
    <div className="p-4 rounded-xl border bg-card space-y-4">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <div className={`p-2 rounded-full ${isLow ? 'bg-destructive/10' : 'bg-primary/10'}`}>
            <Coins className={`w-5 h-5 ${isLow ? 'text-destructive' : 'text-primary'}`} />
          </div>
          <div>
            <p className="text-sm text-muted-foreground">Available Credits</p>
            <p className={`text-2xl font-bold ${isLow ? 'text-destructive' : ''}`}>
              {balance.toLocaleString()}
            </p>
          </div>
        </div>
        
        {canClaim && showClaimButton && (
          <Button
            onClick={claimDailyBonus}
            variant="outline"
            size="sm"
            className="gap-2 border-amber-500/50 text-amber-600 hover:bg-amber-500/10"
          >
            <Gift className="w-4 h-4" />
            Claim Bonus
          </Button>
        )}
      </div>

      <div className="space-y-2">
        <div className="flex justify-between text-sm">
          <span className="text-muted-foreground">Monthly Usage</span>
          <span className="font-medium">{usedThisMonth} / {monthlyCredits}</span>
        </div>
        <Progress value={Math.min(usagePercent, 100)} className="h-2" />
      </div>

      {isLow && (
        <div className="flex items-center gap-2 p-3 rounded-lg bg-destructive/10 text-destructive text-sm">
          <Sparkles className="w-4 h-4" />
          <span>Low credits! Consider upgrading or purchasing a top-up pack.</span>
        </div>
      )}

      <div className="flex items-center gap-2 text-xs text-muted-foreground">
        <TrendingUp className="w-3 h-3" />
        <span>Daily bonus: +{limits.dailyBonusCredits} credits (login reward)</span>
      </div>
    </div>
  );
}
