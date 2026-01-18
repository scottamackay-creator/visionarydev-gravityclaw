import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import { useCloudflareUsage, formatBytes, formatCurrency } from "@/hooks/useCloudflareUsage";
import { Cloud, ArrowRight, Loader2 } from "lucide-react";
import { Link } from "react-router-dom";

interface CloudflareQuickStatsProps {
  className?: string;
}

export function CloudflareQuickStats({ className }: CloudflareQuickStatsProps) {
  const { data: usage, isLoading } = useCloudflareUsage();

  // Calculate storage usage percentage (assuming 10GB free tier)
  const storageUsedGB = usage ? usage.r2.storageBytes / (1024 * 1024 * 1024) : 0;
  const storagePercentage = Math.min((storageUsedGB / 10) * 100, 100);

  if (isLoading) {
    return (
      <Card className={className}>
        <CardContent className="pt-6 flex items-center justify-center h-32">
          <Loader2 className="w-6 h-6 animate-spin text-muted-foreground" />
        </CardContent>
      </Card>
    );
  }

  return (
    <Card className={`border-orange-500/30 hover:border-orange-500/50 transition-colors ${className}`}>
      <CardHeader className="pb-2">
        <CardTitle className="flex items-center gap-2 text-base">
          <Cloud className="w-5 h-5 text-orange-500" />
          Cloudflare Usage
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        {/* Storage Progress */}
        <div className="space-y-1">
          <div className="flex justify-between text-sm">
            <span className="text-muted-foreground">R2 Storage</span>
            <span className="font-medium">
              {usage ? formatBytes(usage.r2.storageBytes) : '0 B'} / 10 GB
            </span>
          </div>
          <Progress value={storagePercentage} className="h-2" />
        </div>

        {/* Quick Stats */}
        <div className="grid grid-cols-2 gap-4 text-sm">
          <div>
            <p className="text-muted-foreground">Images</p>
            <p className="font-medium">{usage ? usage.images.stored.toLocaleString() : '0'}</p>
          </div>
          <div>
            <p className="text-muted-foreground">Monthly Cost</p>
            <p className="font-medium text-green-500">
              {usage ? formatCurrency(usage.costs.totalMonthly) : '$0.00'}
            </p>
          </div>
        </div>

        {/* Link to Full Dashboard */}
        <Button asChild variant="outline" size="sm" className="w-full gap-2 border-orange-500/50 text-orange-500 hover:bg-orange-500/10">
          <Link to="/admin/cloudflare">
            View Details
            <ArrowRight className="w-4 h-4" />
          </Link>
        </Button>
      </CardContent>
    </Card>
  );
}
