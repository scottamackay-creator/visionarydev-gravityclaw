import { Link } from "react-router-dom";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { useSecurityEvents } from "@/hooks/useSecurityEvents";
import { SecurityEventCard } from "@/components/admin/SecurityEventCard";
import { ThreatTrendChart, SeverityDistributionChart } from "@/components/admin/ThreatChart";
import { ConcurrentSessionsMonitor } from "@/components/admin/ConcurrentSessionsMonitor";
import { AdminDeviceGrid } from "@/components/admin/AdminDeviceGrid";
import { useAuth } from "@/contexts/AuthContext";
import { 
  Shield, 
  Scan, 
  AlertTriangle, 
  Ban,
  CheckCircle,
  Clock,
  Loader2,
  ArrowLeft,
  Trash2,
  Activity,
  Users
} from "lucide-react";
import { useState } from "react";
import { formatDistanceToNow } from "date-fns";

export default function SecurityDashboard() {
  const { profile } = useAuth();
  const {
    events,
    blockedEntities,
    stats,
    loading,
    scanning,
    runSecurityScan,
    resolveEvent,
    blockEntity,
    unblockEntity,
  } = useSecurityEvents();

  const [blockDialogOpen, setBlockDialogOpen] = useState(false);
  const [blockType, setBlockType] = useState<"ip" | "user">("ip");
  const [blockValue, setBlockValue] = useState("");
  const [blockReason, setBlockReason] = useState("");
  const [blockDuration, setBlockDuration] = useState<string>("24");

  const handleBlock = async () => {
    await blockEntity(blockType, blockValue, blockReason, parseInt(blockDuration));
    setBlockDialogOpen(false);
    setBlockValue("");
    setBlockReason("");
  };

  const unresolvedEvents = events.filter((e) => !e.resolved);
  const resolvedEvents = events.filter((e) => e.resolved);

  return (
    <div className="min-h-screen bg-background">
      {/* Matrix-style header */}
      <header className="sticky top-0 z-50 bg-background/90 backdrop-blur-md border-b border-primary/20">
        <div className="container mx-auto px-4 h-16 flex items-center justify-between">
          <div className="flex items-center gap-4">
            <Link to="/admin" className="flex items-center gap-2 text-muted-foreground hover:text-foreground transition-colors">
              <ArrowLeft className="w-4 h-4" />
              Admin
            </Link>
            <span className="text-primary">/</span>
            <div className="flex items-center gap-2">
              <div className="w-8 h-8 rounded-lg bg-primary/20 border border-primary/50 flex items-center justify-center">
                <Shield className="w-4 h-4 text-primary" />
              </div>
              <span className="font-bold text-lg text-foreground">Agent Neo</span>
              <Badge variant="outline" className="border-primary/50 text-primary text-xs">
                SECURITY
              </Badge>
            </div>
          </div>
          <div className="flex items-center gap-3">
            <Dialog open={blockDialogOpen} onOpenChange={setBlockDialogOpen}>
              <DialogTrigger asChild>
                <Button variant="outline" size="sm" className="border-destructive/50 text-destructive hover:bg-destructive/10">
                  <Ban className="w-4 h-4 mr-2" />
                  Block Entity
                </Button>
              </DialogTrigger>
              <DialogContent>
                <DialogHeader>
                  <DialogTitle>Block Entity</DialogTitle>
                  <DialogDescription>
                    Block an IP address or user from accessing the platform.
                  </DialogDescription>
                </DialogHeader>
                <div className="space-y-4 py-4">
                  <div className="space-y-2">
                    <label className="text-sm font-medium">Type</label>
                    <Select value={blockType} onValueChange={(v) => setBlockType(v as "ip" | "user")}>
                      <SelectTrigger>
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="ip">IP Address</SelectItem>
                        <SelectItem value="user">User ID</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                  <div className="space-y-2">
                    <label className="text-sm font-medium">Value</label>
                    <Input
                      placeholder={blockType === "ip" ? "192.168.1.1" : "user-uuid"}
                      value={blockValue}
                      onChange={(e) => setBlockValue(e.target.value)}
                    />
                  </div>
                  <div className="space-y-2">
                    <label className="text-sm font-medium">Reason</label>
                    <Input
                      placeholder="Reason for blocking"
                      value={blockReason}
                      onChange={(e) => setBlockReason(e.target.value)}
                    />
                  </div>
                  <div className="space-y-2">
                    <label className="text-sm font-medium">Duration (hours)</label>
                    <Select value={blockDuration} onValueChange={setBlockDuration}>
                      <SelectTrigger>
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="1">1 hour</SelectItem>
                        <SelectItem value="24">24 hours</SelectItem>
                        <SelectItem value="168">1 week</SelectItem>
                        <SelectItem value="720">30 days</SelectItem>
                        <SelectItem value="0">Permanent</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                </div>
                <DialogFooter>
                  <Button variant="outline" onClick={() => setBlockDialogOpen(false)}>
                    Cancel
                  </Button>
                  <Button onClick={handleBlock} className="bg-destructive hover:bg-destructive/90">
                    Block Entity
                  </Button>
                </DialogFooter>
              </DialogContent>
            </Dialog>
            <Button
              onClick={runSecurityScan}
              disabled={scanning}
              className="bg-primary hover:bg-primary/90"
            >
              {scanning ? (
                <Loader2 className="w-4 h-4 mr-2 animate-spin" />
              ) : (
                <Scan className="w-4 h-4 mr-2" />
              )}
              {scanning ? "Scanning..." : "Run Security Scan"}
            </Button>
          </div>
        </div>
      </header>

      <main className="container mx-auto px-4 py-8">
        {/* Welcome message */}
        <div className="mb-8">
          <h1 className="text-3xl font-bold text-foreground">Security Center</h1>
          <p className="text-muted-foreground mt-1">
            "The Matrix has you, {profile?.display_name || 'Admin'}. Agent Neo is watching."
          </p>
        </div>

        {/* Stats Grid */}
        <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
          <Card className="border-border/50 bg-card/50 backdrop-blur-sm">
            <CardContent className="pt-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-muted-foreground">Events (24h)</p>
                  <p className="text-3xl font-bold text-foreground">
                    {loading ? "..." : stats?.events24h || 0}
                  </p>
                </div>
                <div className="p-3 rounded-full bg-primary/10">
                  <Activity className="w-6 h-6 text-primary" />
                </div>
              </div>
            </CardContent>
          </Card>

          <Card className="border-border/50 bg-card/50 backdrop-blur-sm">
            <CardContent className="pt-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-muted-foreground">Critical/High</p>
                  <p className="text-3xl font-bold text-destructive">
                    {loading ? "..." : (stats?.severityCounts.critical || 0) + (stats?.severityCounts.high || 0)}
                  </p>
                </div>
                <div className="p-3 rounded-full bg-destructive/10">
                  <AlertTriangle className="w-6 h-6 text-destructive" />
                </div>
              </div>
            </CardContent>
          </Card>

          <Card className="border-border/50 bg-card/50 backdrop-blur-sm">
            <CardContent className="pt-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-muted-foreground">Blocked Entities</p>
                  <p className="text-3xl font-bold text-orange-500">
                    {loading ? "..." : stats?.blockedEntities || 0}
                  </p>
                </div>
                <div className="p-3 rounded-full bg-orange-500/10">
                  <Ban className="w-6 h-6 text-orange-500" />
                </div>
              </div>
            </CardContent>
          </Card>

          <Card className="border-border/50 bg-card/50 backdrop-blur-sm">
            <CardContent className="pt-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-muted-foreground">Unresolved</p>
                  <p className="text-3xl font-bold text-yellow-500">
                    {loading ? "..." : stats?.unresolvedEvents || 0}
                  </p>
                </div>
                <div className="p-3 rounded-full bg-yellow-500/10">
                  <Clock className="w-6 h-6 text-yellow-500" />
                </div>
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Last Scan Info */}
        {stats?.lastScan && (
          <Card className="border-border/50 bg-card/50 backdrop-blur-sm mb-8">
            <CardContent className="py-4">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-4">
                  <div className={`p-2 rounded-lg ${stats.lastScan.status === 'completed' ? 'bg-green-500/20' : stats.lastScan.status === 'running' ? 'bg-yellow-500/20' : 'bg-red-500/20'}`}>
                    {stats.lastScan.status === 'completed' ? (
                      <CheckCircle className="w-5 h-5 text-green-500" />
                    ) : stats.lastScan.status === 'running' ? (
                      <Loader2 className="w-5 h-5 text-yellow-500 animate-spin" />
                    ) : (
                      <AlertTriangle className="w-5 h-5 text-red-500" />
                    )}
                  </div>
                  <div>
                    <p className="font-medium text-foreground">
                      Last Scan: {stats.lastScan.status.charAt(0).toUpperCase() + stats.lastScan.status.slice(1)}
                    </p>
                    <p className="text-sm text-muted-foreground">
                      {formatDistanceToNow(new Date(stats.lastScan.started_at), { addSuffix: true })} 
                      {stats.lastScan.findings_count !== null && ` • ${stats.lastScan.findings_count} findings`}
                    </p>
                  </div>
                </div>
                {stats.lastScan.summary && (
                  <div className="max-w-md text-right">
                    <p className="text-sm text-muted-foreground line-clamp-2">
                      {stats.lastScan.summary.slice(0, 150)}...
                    </p>
                  </div>
                )}
              </div>
            </CardContent>
          </Card>
        )}

        {/* Admin Device Grid & Sessions Monitor */}
        <div className="grid gap-6 mb-8 xl:grid-cols-2">
          <AdminDeviceGrid />
          <ConcurrentSessionsMonitor />
        </div>

        {/* Charts */}
        {stats && (
          <div className="grid gap-6 mb-8 xl:grid-cols-2">
            <ThreatTrendChart events={stats.eventsTrend} />
            <SeverityDistributionChart severityCounts={stats.severityCounts} />
          </div>
        )}

        {/* Main Content Tabs */}
        <Tabs defaultValue="events" className="space-y-6">
          <TabsList className="bg-muted/50">
            <TabsTrigger value="events" className="gap-2">
              <AlertTriangle className="w-4 h-4" />
              Security Events
              {unresolvedEvents.length > 0 && (
                <Badge variant="destructive" className="ml-1 h-5 px-1.5">
                  {unresolvedEvents.length}
                </Badge>
              )}
            </TabsTrigger>
            <TabsTrigger value="blocked" className="gap-2">
              <Ban className="w-4 h-4" />
              Blocked Entities
              {blockedEntities.length > 0 && (
                <Badge variant="secondary" className="ml-1 h-5 px-1.5">
                  {blockedEntities.length}
                </Badge>
              )}
            </TabsTrigger>
            <TabsTrigger value="resolved" className="gap-2">
              <CheckCircle className="w-4 h-4" />
              Resolved
            </TabsTrigger>
          </TabsList>

          <TabsContent value="events" className="space-y-4">
            {loading ? (
              <div className="flex items-center justify-center py-12">
                <Loader2 className="w-8 h-8 animate-spin text-primary" />
              </div>
            ) : unresolvedEvents.length === 0 ? (
              <Card className="border-border/50 bg-card/50">
                <CardContent className="py-12 text-center">
                  <Shield className="w-12 h-12 mx-auto text-green-500 mb-4" />
                  <h3 className="text-lg font-medium text-foreground">All Clear</h3>
                  <p className="text-muted-foreground mt-1">
                    "There is no spoon... and there are no threats. The Matrix is secure."
                  </p>
                </CardContent>
              </Card>
            ) : (
              <div className="space-y-4">
                {unresolvedEvents.map((event) => (
                  <SecurityEventCard
                    key={event.id}
                    event={event}
                    onResolve={resolveEvent}
                  />
                ))}
              </div>
            )}
          </TabsContent>

          <TabsContent value="blocked" className="space-y-4">
            {blockedEntities.length === 0 ? (
              <Card className="border-border/50 bg-card/50">
                <CardContent className="py-12 text-center">
                  <Ban className="w-12 h-12 mx-auto text-muted-foreground mb-4" />
                  <h3 className="text-lg font-medium text-foreground">No Blocked Entities</h3>
                  <p className="text-muted-foreground mt-1">
                    No IPs or users are currently blocked.
                  </p>
                </CardContent>
              </Card>
            ) : (
              <div className="space-y-3">
                {blockedEntities.map((entity) => (
                  <Card key={entity.id} className="border-border/50 bg-card/50">
                    <CardContent className="py-4">
                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-4">
                          <div className="p-2 rounded-lg bg-destructive/20">
                            <Ban className="w-4 h-4 text-destructive" />
                          </div>
                          <div>
                            <p className="font-mono font-medium text-foreground">
                              {entity.entity_value}
                            </p>
                            <p className="text-sm text-muted-foreground">
                              {entity.entity_type.toUpperCase()} • {entity.reason}
                            </p>
                          </div>
                        </div>
                        <div className="flex items-center gap-4">
                          <div className="text-right text-sm">
                            <p className="text-muted-foreground">
                              Blocked by: {entity.blocked_by}
                            </p>
                            <p className="text-muted-foreground">
                              {entity.expires_at
                                ? `Expires ${formatDistanceToNow(new Date(entity.expires_at), { addSuffix: true })}`
                                : "Permanent"}
                            </p>
                          </div>
                          <Button
                            variant="ghost"
                            size="icon"
                            onClick={() => unblockEntity(entity.id)}
                            className="text-muted-foreground hover:text-foreground"
                          >
                            <Trash2 className="w-4 h-4" />
                          </Button>
                        </div>
                      </div>
                    </CardContent>
                  </Card>
                ))}
              </div>
            )}
          </TabsContent>

          <TabsContent value="resolved" className="space-y-4">
            {resolvedEvents.length === 0 ? (
              <Card className="border-border/50 bg-card/50">
                <CardContent className="py-12 text-center">
                  <CheckCircle className="w-12 h-12 mx-auto text-muted-foreground mb-4" />
                  <h3 className="text-lg font-medium text-foreground">No Resolved Events</h3>
                  <p className="text-muted-foreground mt-1">
                    Resolved security events will appear here.
                  </p>
                </CardContent>
              </Card>
            ) : (
              <div className="space-y-4">
                {resolvedEvents.slice(0, 20).map((event) => (
                  <SecurityEventCard
                    key={event.id}
                    event={event}
                    onResolve={resolveEvent}
                  />
                ))}
              </div>
            )}
          </TabsContent>
        </Tabs>
      </main>
    </div>
  );
}
