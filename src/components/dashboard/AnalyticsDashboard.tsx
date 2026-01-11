import { useState } from "react";
import { useProjectAnalytics } from "@/hooks/useProjectAnalytics";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { 
  BarChart, 
  Bar, 
  XAxis, 
  YAxis, 
  CartesianGrid, 
  Tooltip, 
  ResponsiveContainer,
  LineChart,
  Line,
  AreaChart,
  Area,
} from "recharts";
import { 
  TrendingUp, 
  TrendingDown, 
  Minus,
  Eye, 
  Users, 
  Clock, 
  Zap,
  RefreshCw,
  Loader2,
} from "lucide-react";
import { format } from "date-fns";

interface AnalyticsDashboardProps {
  projectId?: string;
}

export function AnalyticsDashboard({ projectId }: AnalyticsDashboardProps) {
  const { dailyAnalytics, summary, loading, fetchAnalytics } = useProjectAnalytics(projectId);
  const [timeRange, setTimeRange] = useState("30");

  const handleTimeRangeChange = (value: string) => {
    setTimeRange(value);
    fetchAnalytics(parseInt(value));
  };

  const formatBytes = (bytes: number) => {
    if (bytes === 0) return "0 B";
    const k = 1024;
    const sizes = ["B", "KB", "MB", "GB"];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return `${(bytes / Math.pow(k, i)).toFixed(1)} ${sizes[i]}`;
  };

  const getTrendIcon = (trend: "up" | "down" | "stable") => {
    switch (trend) {
      case "up":
        return <TrendingUp className="w-4 h-4 text-green-500" />;
      case "down":
        return <TrendingDown className="w-4 h-4 text-red-500" />;
      default:
        return <Minus className="w-4 h-4 text-muted-foreground" />;
    }
  };

  const chartData = dailyAnalytics.map(d => ({
    date: format(new Date(d.date), "MMM d"),
    views: d.views,
    visitors: d.uniqueVisitors,
    loadTime: d.pageLoadTime || 0,
  }));

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-xl font-semibold">Analytics</h2>
          <p className="text-sm text-muted-foreground">
            Track your project's performance and engagement
          </p>
        </div>
        <div className="flex items-center gap-2">
          <Select value={timeRange} onValueChange={handleTimeRangeChange}>
            <SelectTrigger className="w-32">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="7">Last 7 days</SelectItem>
              <SelectItem value="30">Last 30 days</SelectItem>
              <SelectItem value="90">Last 90 days</SelectItem>
            </SelectContent>
          </Select>
          <Button
            variant="outline"
            size="icon"
            onClick={() => fetchAnalytics(parseInt(timeRange))}
            disabled={loading}
          >
            {loading ? (
              <Loader2 className="w-4 h-4 animate-spin" />
            ) : (
              <RefreshCw className="w-4 h-4" />
            )}
          </Button>
        </div>
      </div>

      {/* Summary Cards */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <Card>
          <CardContent className="pt-6">
            <div className="flex items-center justify-between">
              <Eye className="w-5 h-5 text-primary" />
              {summary && getTrendIcon(summary.trend)}
            </div>
            <p className="text-2xl font-bold mt-2">
              {summary?.totalViews.toLocaleString() || 0}
            </p>
            <p className="text-sm text-muted-foreground">Total Views</p>
            {summary && summary.trendPercent > 0 && (
              <p className={`text-xs mt-1 ${summary.trend === "up" ? "text-green-500" : summary.trend === "down" ? "text-red-500" : "text-muted-foreground"}`}>
                {summary.trend === "up" ? "+" : summary.trend === "down" ? "-" : ""}{summary.trendPercent}% vs last period
              </p>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardContent className="pt-6">
            <Users className="w-5 h-5 text-blue-500" />
            <p className="text-2xl font-bold mt-2">
              {summary?.totalVisitors.toLocaleString() || 0}
            </p>
            <p className="text-sm text-muted-foreground">Unique Visitors</p>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="pt-6">
            <Clock className="w-5 h-5 text-orange-500" />
            <p className="text-2xl font-bold mt-2">
              {summary?.avgLoadTime || 0}ms
            </p>
            <p className="text-sm text-muted-foreground">Avg Load Time</p>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="pt-6">
            <Zap className="w-5 h-5 text-purple-500" />
            <p className="text-2xl font-bold mt-2">
              {formatBytes(summary?.totalAssetSize || 0)}
            </p>
            <p className="text-sm text-muted-foreground">Page Size</p>
          </CardContent>
        </Card>
      </div>

      {/* Charts */}
      {chartData.length > 0 ? (
        <div className="grid md:grid-cols-2 gap-6">
          {/* Views Chart */}
          <Card>
            <CardHeader>
              <CardTitle className="text-lg">Page Views</CardTitle>
              <CardDescription>Daily views over time</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="h-64">
                <ResponsiveContainer width="100%" height="100%">
                  <AreaChart data={chartData}>
                    <defs>
                      <linearGradient id="viewsGradient" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="5%" stopColor="hsl(var(--primary))" stopOpacity={0.3} />
                        <stop offset="95%" stopColor="hsl(var(--primary))" stopOpacity={0} />
                      </linearGradient>
                    </defs>
                    <CartesianGrid strokeDasharray="3 3" className="stroke-muted" />
                    <XAxis 
                      dataKey="date" 
                      className="text-xs"
                      tick={{ fill: 'hsl(var(--muted-foreground))' }}
                    />
                    <YAxis 
                      className="text-xs"
                      tick={{ fill: 'hsl(var(--muted-foreground))' }}
                    />
                    <Tooltip 
                      contentStyle={{ 
                        backgroundColor: 'hsl(var(--card))',
                        border: '1px solid hsl(var(--border))',
                        borderRadius: '8px',
                      }}
                    />
                    <Area
                      type="monotone"
                      dataKey="views"
                      stroke="hsl(var(--primary))"
                      fill="url(#viewsGradient)"
                      strokeWidth={2}
                    />
                  </AreaChart>
                </ResponsiveContainer>
              </div>
            </CardContent>
          </Card>

          {/* Visitors Chart */}
          <Card>
            <CardHeader>
              <CardTitle className="text-lg">Unique Visitors</CardTitle>
              <CardDescription>Daily unique visitors</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="h-64">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={chartData}>
                    <CartesianGrid strokeDasharray="3 3" className="stroke-muted" />
                    <XAxis 
                      dataKey="date" 
                      className="text-xs"
                      tick={{ fill: 'hsl(var(--muted-foreground))' }}
                    />
                    <YAxis 
                      className="text-xs"
                      tick={{ fill: 'hsl(var(--muted-foreground))' }}
                    />
                    <Tooltip 
                      contentStyle={{ 
                        backgroundColor: 'hsl(var(--card))',
                        border: '1px solid hsl(var(--border))',
                        borderRadius: '8px',
                      }}
                    />
                    <Bar 
                      dataKey="visitors" 
                      fill="hsl(var(--secondary))"
                      radius={[4, 4, 0, 0]}
                    />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </CardContent>
          </Card>

          {/* Performance Chart */}
          <Card className="md:col-span-2">
            <CardHeader>
              <CardTitle className="text-lg">Load Time Performance</CardTitle>
              <CardDescription>Page load time in milliseconds</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="h-64">
                <ResponsiveContainer width="100%" height="100%">
                  <LineChart data={chartData}>
                    <CartesianGrid strokeDasharray="3 3" className="stroke-muted" />
                    <XAxis 
                      dataKey="date" 
                      className="text-xs"
                      tick={{ fill: 'hsl(var(--muted-foreground))' }}
                    />
                    <YAxis 
                      className="text-xs"
                      tick={{ fill: 'hsl(var(--muted-foreground))' }}
                    />
                    <Tooltip 
                      contentStyle={{ 
                        backgroundColor: 'hsl(var(--card))',
                        border: '1px solid hsl(var(--border))',
                        borderRadius: '8px',
                      }}
                      formatter={(value: number) => [`${value}ms`, 'Load Time']}
                    />
                    <Line
                      type="monotone"
                      dataKey="loadTime"
                      stroke="hsl(var(--accent-foreground))"
                      strokeWidth={2}
                      dot={{ fill: 'hsl(var(--accent-foreground))', r: 4 }}
                    />
                  </LineChart>
                </ResponsiveContainer>
              </div>
            </CardContent>
          </Card>
        </div>
      ) : (
        <Card>
          <CardContent className="py-12">
            <div className="text-center text-muted-foreground">
              <Eye className="w-12 h-12 mx-auto mb-3 opacity-50" />
              <p className="font-medium">No Analytics Data Yet</p>
              <p className="text-sm mt-1">
                Publish your project to start collecting analytics
              </p>
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  );
}
