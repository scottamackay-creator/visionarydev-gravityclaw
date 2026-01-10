import { cn } from "@/lib/utils";
import { Sparkles, Crown, Zap } from "lucide-react";

type SubscriptionTier = 'free' | 'pro' | 'enterprise';

interface SubscriptionBadgeProps {
  tier: SubscriptionTier;
  isLifetime?: boolean;
  showIcon?: boolean;
  size?: 'sm' | 'md' | 'lg';
  className?: string;
}

export function SubscriptionBadge({ 
  tier, 
  isLifetime = false, 
  showIcon = true,
  size = 'md',
  className 
}: SubscriptionBadgeProps) {
  const sizeClasses = {
    sm: 'text-xs px-1.5 py-0.5 gap-1',
    md: 'text-xs px-2 py-1 gap-1.5',
    lg: 'text-sm px-3 py-1.5 gap-2',
  };

  const iconSizes = {
    sm: 'w-3 h-3',
    md: 'w-3.5 h-3.5',
    lg: 'w-4 h-4',
  };

  if (tier === 'free') {
    return (
      <span className={cn(
        "inline-flex items-center rounded-full font-medium bg-muted text-muted-foreground",
        sizeClasses[size],
        className
      )}>
        {showIcon && <Zap className={iconSizes[size]} />}
        FREE
      </span>
    );
  }

  if (tier === 'pro') {
    return (
      <span className={cn(
        "inline-flex items-center rounded-full font-medium bg-primary/10 text-primary border border-primary/20",
        sizeClasses[size],
        className
      )}>
        {showIcon && <Sparkles className={iconSizes[size]} />}
        PRO
        {isLifetime && (
          <span className="ml-1 text-[10px] opacity-75">∞</span>
        )}
      </span>
    );
  }

  // Enterprise tier
  return (
    <span className={cn(
      "inline-flex items-center rounded-full font-semibold",
      "bg-gradient-to-r from-amber-500/20 via-yellow-500/20 to-amber-500/20",
      "text-amber-600 dark:text-amber-400 border border-amber-500/30",
      sizeClasses[size],
      className
    )}>
      {showIcon && <Crown className={cn(iconSizes[size], "text-amber-500")} />}
      ENTERPRISE
      {isLifetime && (
        <Sparkles className={cn(iconSizes[size], "text-amber-500 animate-pulse")} />
      )}
    </span>
  );
}
