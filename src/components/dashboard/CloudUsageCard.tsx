import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Link } from "react-router-dom";
import { Cloud, HardDrive, Zap, Globe, Server, AlertTriangle, ArrowUpRight } from "lucide-react";
import { useCloudUsage } from "@/hooks/useCloudUsage";
import { useSubscriptionLimits } from "@/hooks/useSubscriptionLimits";
import { Skeleton } from "@/components/ui/skeleton";
import { cn } from "@/lib/utils";

interface UsageRowProps {
  icon: React.ElementType;
  label: string;
  used: string;
  limit: string;
  percentage: number;
}

function UsageRow({ icon: Icon, label, used, limit, percentage }: UsageRowProps) {
  const isWarning = percentage >= 80;
  const isCritical = percentage >= 95;

  return (
    <div className="space-y-1.5">
      <div className="flex items-center justify-between text-sm">
        <div className="flex items-center gap-2">
          <Icon className={cn(
            "w-4 h-4",
            isCritical ? "text-destructive" : isWarning ? "text-amber-500" : "text-muted-foreground"
          )} />
          <span>{label}</span>
        </div>
        <span className="text-muted-foreground text-xs">
          {used} / {limit}
        </span>
      </div>
      <Progress 
        value={percentage} 
        className={cn(
          "h-1.5",
          isCritical && "[&>div]:bg-destructive",
          isWarning && !isCritical && "[&>div]:bg-amber-500"
        )} 
      />
    </div>
  );
}

export function CloudUsageCard() {
  const usage = useCloudUsage();
  const limits = useSubscriptionLimits();

  if (usage.isLoading) {
    return (
      <Card>
        <CardHeader className="pb-3">
          <Skeleton className="h-5 w-32" />
          <Skeleton className="h-4 w-48" />
        </CardHeader>
        <CardContent className="space-y-4">
          {[...Array(4)].map((_, i) => (
            <div key={i} className="space-y-1.5">
              <Skeleton className="h-4 w-full" />
              <Skeleton className="h-1.5 w-full" />
            </div>
          ))}
        </CardContent>
      </Card>
    );
  }

  return (
    <Card className={cn(usage.isNearLimit && "border-amber-500/50")}>
      <CardHeader className="pb-3">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Cloud className="w-5 h-5 text-primary" />
            <CardTitle className="text-lg">Cloud Usage</CardTitle>
          </div>
          {usage.isNearLimit && (
            <Badge variant="outline" className="text-amber-500 border-amber-500/50">
              <AlertTriangle className="w-3 h-3 mr-1" />
              Near Limit
            </Badge>
          )}
        </div>
        <CardDescription className="flex items-center gap-2">
          <Badge variant="secondary" className="capitalize text-xs">
            {limits.cdnType} CDN
          </Badge>
          {limits.uptimeSLA !== '-' && (
            <Badge variant="outline" className="text-xs">
              {limits.uptimeSLA} SLA
            </Badge>
          )}
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        <UsageRow
          icon={Globe}
          label="Bandwidth"
          used={usage.bandwidth.used.toFixed(2) + " GB"}
          limit={usage.bandwidth.limit === Infinity ? "∞" : usage.bandwidth.limit + " GB"}
          percentage={usage.bandwidth.percentage}
        />
        <UsageRow
          icon={HardDrive}
          label="Storage"
          used={usage.storage.used.toFixed(2) + " GB"}
          limit={usage.storage.limit === Infinity ? "∞" : usage.storage.limit + " GB"}
          percentage={usage.storage.percentage}
        />
        <UsageRow
          icon={Zap}
          label="Edge Calls"
          used={usage.edgeCalls.used >= 1000 ? (usage.edgeCalls.used / 1000).toFixed(1) + "K" : usage.edgeCalls.used.toString()}
          limit={usage.edgeCalls.limit === Infinity ? "∞" : (usage.edgeCalls.limit / 1000) + "K"}
          percentage={usage.edgeCalls.percentage}
        />
        <UsageRow
          icon={Server}
          label="Hosted Sites"
          used={usage.hostedSites.used.toString()}
          limit={usage.hostedSites.limit === Infinity ? "∞" : usage.hostedSites.limit.toString()}
          percentage={usage.hostedSites.percentage}
        />

        {usage.warnings.length > 0 && (
          <div className="pt-2 space-y-2">
            {usage.warnings.map((warning, i) => (
              <div key={i} className="flex items-center gap-2 text-xs text-amber-500">
                <AlertTriangle className="w-3 h-3" />
                {warning}
              </div>
            ))}
            <Button asChild size="sm" variant="outline" className="w-full mt-2">
              <Link to="/pricing">
                Upgrade Plan
                <ArrowUpRight className="w-3 h-3 ml-1" />
              </Link>
            </Button>
          </div>
        )}
      </CardContent>
    </Card>
  );
}
