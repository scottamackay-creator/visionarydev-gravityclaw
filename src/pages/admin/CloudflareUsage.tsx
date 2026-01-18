import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Progress } from "@/components/ui/progress";
import { 
  useCloudflareUsage, 
  useCloudflareHistory, 
  useCloudflareComparison,
  formatBytes,
  formatCurrency,
  formatNumber
} from "@/hooks/useCloudflareUsage";
import { 
  Cloud, 
  HardDrive, 
  Image, 
  TrendingDown, 
  RefreshCw, 
  Database,
  ArrowDownRight,
  ArrowUpRight,
  Activity,
  Loader2
} from "lucide-react";
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, PieChart, Pie, Cell } from "recharts";
import { useState } from "react";

export default function CloudflareUsage() {
  const { data: usage, isLoading, refetch, isFetching } = useCloudflareUsage();
  const { data: history } = useCloudflareHistory(30);
  const { comparison, isLoading: comparisonLoading } = useCloudflareComparison();
  const [dateRange, setDateRange] = useState<"7d" | "30d" | "90d">("30d");

  const COLORS = ['hsl(var(--primary))', 'hsl(var(--secondary))', 'hsl(var(--accent))'];

  // Prepare chart data
  const storageData = history?.map(h => ({
    date: new Date(h.period_start).toLocaleDateString('en-US', { month: 'short', day: 'numeric' }),
    storage: h.r2_storage_bytes / (1024 * 1024 * 1024), // GB
    bandwidth: h.r2_bandwidth_bytes / (1024 * 1024 * 1024), // GB
  })) || [];

  const costBreakdown = usage ? [
    { name: 'R2 Storage', value: usage.costs.r2StorageCost, color: 'hsl(var(--primary))' },
    { name: 'R2 Operations', value: usage.costs.r2OperationsCost, color: 'hsl(var(--secondary))' },
    { name: 'Images', value: usage.costs.imagesCost, color: 'hsl(var(--accent))' },
  ] : [];

  if (isLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <Loader2 className="w-8 h-8 animate-spin text-primary" />
      </div>
    );
  }

  return (
    <div className="container mx-auto px-4 py-8 space-y-8">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold text-foreground flex items-center gap-3">
            <Cloud className="w-8 h-8 text-orange-500" />
            Cloudflare Usage
          </h1>
          <p className="text-muted-foreground mt-1">
            Monitor R2 storage, image optimization, and cost savings
          </p>
        </div>
        <Button 
          variant="outline" 
          onClick={() => refetch()}
          disabled={isFetching}
          className="gap-2"
        >
          <RefreshCw className={`w-4 h-4 ${isFetching ? 'animate-spin' : ''}`} />
          Refresh
        </Button>
      </div>

      {/* Summary Cards */}
      <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <Card className="border-border/50">
          <CardContent className="pt-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-muted-foreground">R2 Storage</p>
                <p className="text-2xl font-bold text-foreground">
                  {usage ? formatBytes(usage.r2.storageBytes) : '—'}
                </p>
                <p className="text-xs text-muted-foreground mt-1">
                  {usage ? formatNumber(usage.r2.objectCount) : '0'} objects
                </p>
              </div>
              <div className="p-3 rounded-full bg-orange-500/10">
                <HardDrive className="w-6 h-6 text-orange-500" />
              </div>
            </div>
          </CardContent>
        </Card>

        <Card className="border-border/50">
          <CardContent className="pt-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-muted-foreground">Bandwidth</p>
                <p className="text-2xl font-bold text-foreground">
                  {usage ? formatBytes(usage.r2.bandwidthBytes) : '—'}
                </p>
                <p className="text-xs text-muted-foreground mt-1">
                  This billing period
                </p>
              </div>
              <div className="p-3 rounded-full bg-blue-500/10">
                <Activity className="w-6 h-6 text-blue-500" />
              </div>
            </div>
          </CardContent>
        </Card>

        <Card className="border-border/50">
          <CardContent className="pt-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-muted-foreground">Images Stored</p>
                <p className="text-2xl font-bold text-foreground">
                  {usage ? formatNumber(usage.images.stored) : '—'}
                </p>
                <p className="text-xs text-muted-foreground mt-1">
                  {usage ? formatNumber(usage.images.delivered) : '0'} delivered
                </p>
              </div>
              <div className="p-3 rounded-full bg-purple-500/10">
                <Image className="w-6 h-6 text-purple-500" />
              </div>
            </div>
          </CardContent>
        </Card>

        <Card className="border-border/50">
          <CardContent className="pt-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-muted-foreground">Monthly Cost</p>
                <p className="text-2xl font-bold text-foreground">
                  {usage ? formatCurrency(usage.costs.totalMonthly) : '—'}
                </p>
                <p className="text-xs text-green-500 mt-1 flex items-center gap-1">
                  <TrendingDown className="w-3 h-3" />
                  ~90% cheaper than alternatives
                </p>
              </div>
              <div className="p-3 rounded-full bg-green-500/10">
                <TrendingDown className="w-6 h-6 text-green-500" />
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Cost Comparison */}
      {!comparisonLoading && comparison && (
        <Card className="border-green-500/30 bg-green-500/5">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <TrendingDown className="w-5 h-5 text-green-500" />
              Cost Comparison
            </CardTitle>
            <CardDescription>
              Cloudflare vs estimated Supabase Storage costs
            </CardDescription>
          </CardHeader>
          <CardContent>
            <div className="grid md:grid-cols-3 gap-6">
              <div className="space-y-2">
                <p className="text-sm text-muted-foreground">Cloudflare (Current)</p>
                <p className="text-3xl font-bold text-foreground">
                  {formatCurrency(comparison.cloudflare)}
                </p>
                <Badge variant="secondary" className="bg-green-500/20 text-green-500">
                  Active
                </Badge>
              </div>
              <div className="space-y-2">
                <p className="text-sm text-muted-foreground">Supabase Storage (Est.)</p>
                <p className="text-3xl font-bold text-muted-foreground">
                  {formatCurrency(comparison.supabase.total)}
                </p>
                <span className="text-xs text-muted-foreground">
                  ${comparison.supabase.storage.toFixed(4)}/storage + ${comparison.supabase.egress.toFixed(4)}/egress
                </span>
              </div>
              <div className="space-y-2">
                <p className="text-sm text-muted-foreground">You're Saving</p>
                <p className="text-3xl font-bold text-green-500">
                  {formatCurrency(comparison.savings)}
                </p>
                <Badge className="bg-green-500 text-white">
                  {comparison.savingsPercent.toFixed(0)}% less
                </Badge>
              </div>
            </div>
          </CardContent>
        </Card>
      )}

      {/* Tabs for detailed views */}
      <Tabs defaultValue="overview" className="space-y-4">
        <TabsList>
          <TabsTrigger value="overview">Overview</TabsTrigger>
          <TabsTrigger value="r2">R2 Storage</TabsTrigger>
          <TabsTrigger value="images">Images</TabsTrigger>
          <TabsTrigger value="history">History</TabsTrigger>
        </TabsList>

        <TabsContent value="overview" className="space-y-4">
          <div className="grid lg:grid-cols-2 gap-6">
            {/* Cost Breakdown Pie Chart */}
            <Card>
              <CardHeader>
                <CardTitle>Cost Breakdown</CardTitle>
                <CardDescription>Monthly costs by service</CardDescription>
              </CardHeader>
              <CardContent>
                <div className="h-64">
                  {costBreakdown.length > 0 ? (
                    <ResponsiveContainer width="100%" height="100%">
                      <PieChart>
                        <Pie
                          data={costBreakdown}
                          cx="50%"
                          cy="50%"
                          innerRadius={60}
                          outerRadius={80}
                          paddingAngle={5}
                          dataKey="value"
                          label={({ name, value }) => `${name}: ${formatCurrency(value)}`}
                        >
                          {costBreakdown.map((_, index) => (
                            <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                          ))}
                        </Pie>
                        <Tooltip formatter={(value: number) => formatCurrency(value)} />
                      </PieChart>
                    </ResponsiveContainer>
                  ) : (
                    <div className="h-full flex items-center justify-center text-muted-foreground">
                      No cost data available
                    </div>
                  )}
                </div>
              </CardContent>
            </Card>

            {/* Operations Summary */}
            <Card>
              <CardHeader>
                <CardTitle>R2 Operations</CardTitle>
                <CardDescription>Read/Write operations this period</CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="space-y-2">
                  <div className="flex justify-between text-sm">
                    <span className="text-muted-foreground">Read Operations</span>
                    <span className="font-medium">{usage ? formatNumber(usage.r2.operationsRead) : '0'}</span>
                  </div>
                  <Progress 
                    value={usage ? Math.min((usage.r2.operationsRead / 1000000) * 100, 100) : 0} 
                    className="h-2"
                  />
                  <p className="text-xs text-muted-foreground">Free tier: 10M/month</p>
                </div>
                
                <div className="space-y-2">
                  <div className="flex justify-between text-sm">
                    <span className="text-muted-foreground">Write Operations</span>
                    <span className="font-medium">{usage ? formatNumber(usage.r2.operationsWrite) : '0'}</span>
                  </div>
                  <Progress 
                    value={usage ? Math.min((usage.r2.operationsWrite / 1000000) * 100, 100) : 0} 
                    className="h-2"
                  />
                  <p className="text-xs text-muted-foreground">Free tier: 1M/month</p>
                </div>
                
                <div className="space-y-2">
                  <div className="flex justify-between text-sm">
                    <span className="text-muted-foreground">Delete Operations</span>
                    <span className="font-medium">{usage ? formatNumber(usage.r2.operationsDelete) : '0'}</span>
                  </div>
                  <Progress 
                    value={0} 
                    className="h-2"
                  />
                  <p className="text-xs text-muted-foreground">Always free</p>
                </div>
              </CardContent>
            </Card>
          </div>
        </TabsContent>

        <TabsContent value="r2" className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle>R2 Storage Details</CardTitle>
              <CardDescription>Object storage metrics and pricing</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="grid md:grid-cols-2 lg:grid-cols-4 gap-4">
                <div className="p-4 rounded-lg bg-muted/50">
                  <p className="text-sm text-muted-foreground">Total Storage</p>
                  <p className="text-xl font-bold">{usage ? formatBytes(usage.r2.storageBytes) : '—'}</p>
                </div>
                <div className="p-4 rounded-lg bg-muted/50">
                  <p className="text-sm text-muted-foreground">Object Count</p>
                  <p className="text-xl font-bold">{usage ? formatNumber(usage.r2.objectCount) : '—'}</p>
                </div>
                <div className="p-4 rounded-lg bg-muted/50">
                  <p className="text-sm text-muted-foreground">Storage Cost</p>
                  <p className="text-xl font-bold">{usage ? formatCurrency(usage.costs.r2StorageCost) : '—'}</p>
                  <p className="text-xs text-muted-foreground">$0.015/GB/month</p>
                </div>
                <div className="p-4 rounded-lg bg-muted/50">
                  <p className="text-sm text-muted-foreground">Operations Cost</p>
                  <p className="text-xl font-bold">{usage ? formatCurrency(usage.costs.r2OperationsCost) : '—'}</p>
                </div>
              </div>
              
              <div className="mt-6 p-4 rounded-lg border border-green-500/30 bg-green-500/5">
                <h4 className="font-medium text-green-500 mb-2">Free Tier Includes</h4>
                <ul className="text-sm text-muted-foreground space-y-1">
                  <li>• 10 GB storage/month</li>
                  <li>• 10M Class A operations (write)/month</li>
                  <li>• 1M Class B operations (read)/month</li>
                  <li>• No egress fees (always free!)</li>
                </ul>
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="images" className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle>Cloudflare Images</CardTitle>
              <CardDescription>Image optimization and delivery</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="grid md:grid-cols-3 gap-4">
                <div className="p-4 rounded-lg bg-muted/50">
                  <p className="text-sm text-muted-foreground">Images Stored</p>
                  <p className="text-xl font-bold">{usage ? formatNumber(usage.images.stored) : '—'}</p>
                  <p className="text-xs text-muted-foreground">$5/100k stored</p>
                </div>
                <div className="p-4 rounded-lg bg-muted/50">
                  <p className="text-sm text-muted-foreground">Images Delivered</p>
                  <p className="text-xl font-bold">{usage ? formatNumber(usage.images.delivered) : '—'}</p>
                  <p className="text-xs text-muted-foreground">$1/100k delivered</p>
                </div>
                <div className="p-4 rounded-lg bg-muted/50">
                  <p className="text-sm text-muted-foreground">Unique Transforms</p>
                  <p className="text-xl font-bold">{usage ? formatNumber(usage.images.uniqueTransforms) : '—'}</p>
                  <p className="text-xs text-muted-foreground">Resize, format, quality</p>
                </div>
              </div>
              
              <div className="mt-6">
                <h4 className="font-medium mb-3">Benefits of Cloudflare Images</h4>
                <div className="grid md:grid-cols-2 gap-4 text-sm">
                  <div className="flex items-start gap-2">
                    <ArrowDownRight className="w-4 h-4 text-green-500 mt-0.5" />
                    <div>
                      <p className="font-medium">Automatic Optimization</p>
                      <p className="text-muted-foreground">WebP/AVIF conversion, quality adjustment</p>
                    </div>
                  </div>
                  <div className="flex items-start gap-2">
                    <ArrowDownRight className="w-4 h-4 text-green-500 mt-0.5" />
                    <div>
                      <p className="font-medium">Responsive Variants</p>
                      <p className="text-muted-foreground">Generate multiple sizes on-the-fly</p>
                    </div>
                  </div>
                  <div className="flex items-start gap-2">
                    <ArrowUpRight className="w-4 h-4 text-blue-500 mt-0.5" />
                    <div>
                      <p className="font-medium">Global CDN</p>
                      <p className="text-muted-foreground">Served from nearest edge location</p>
                    </div>
                  </div>
                  <div className="flex items-start gap-2">
                    <ArrowUpRight className="w-4 h-4 text-blue-500 mt-0.5" />
                    <div>
                      <p className="font-medium">No Egress Fees</p>
                      <p className="text-muted-foreground">Pay only for storage + delivery</p>
                    </div>
                  </div>
                </div>
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="history" className="space-y-4">
          <Card>
            <CardHeader>
              <div className="flex items-center justify-between">
                <div>
                  <CardTitle>Usage History</CardTitle>
                  <CardDescription>Storage and bandwidth over time</CardDescription>
                </div>
                <div className="flex gap-2">
                  {(["7d", "30d", "90d"] as const).map((range) => (
                    <Button
                      key={range}
                      variant={dateRange === range ? "default" : "outline"}
                      size="sm"
                      onClick={() => setDateRange(range)}
                    >
                      {range}
                    </Button>
                  ))}
                </div>
              </div>
            </CardHeader>
            <CardContent>
              <div className="h-80">
                {storageData.length > 0 ? (
                  <ResponsiveContainer width="100%" height="100%">
                    <LineChart data={storageData}>
                      <CartesianGrid strokeDasharray="3 3" className="stroke-border" />
                      <XAxis dataKey="date" className="text-xs" />
                      <YAxis className="text-xs" />
                      <Tooltip
                        contentStyle={{
                          backgroundColor: 'hsl(var(--background))',
                          border: '1px solid hsl(var(--border))',
                          borderRadius: '8px',
                        }}
                        formatter={(value: number) => [`${value.toFixed(2)} GB`, '']}
                      />
                      <Line 
                        type="monotone" 
                        dataKey="storage" 
                        stroke="hsl(var(--primary))" 
                        strokeWidth={2}
                        dot={false}
                        name="Storage (GB)"
                      />
                      <Line 
                        type="monotone" 
                        dataKey="bandwidth" 
                        stroke="hsl(var(--secondary))" 
                        strokeWidth={2}
                        dot={false}
                        name="Bandwidth (GB)"
                      />
                    </LineChart>
                  </ResponsiveContainer>
                ) : (
                  <div className="h-full flex flex-col items-center justify-center text-muted-foreground">
                    <Database className="w-12 h-12 mb-4 opacity-50" />
                    <p>No historical data available yet</p>
                    <p className="text-sm">Data will appear after the daily logger runs</p>
                  </div>
                )}
              </div>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>

      {/* Last Updated */}
      {usage && (
        <p className="text-xs text-muted-foreground text-center">
          Last updated: {new Date(usage.lastUpdated).toLocaleString()} | 
          Period: {new Date(usage.periodStart).toLocaleDateString()} - {new Date(usage.periodEnd).toLocaleDateString()}
        </p>
      )}
    </div>
  );
}
