import { useState, useEffect } from "react";
import { Link } from "react-router-dom";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { supabase } from "@/integrations/supabase/client";
import {
  Activity,
  ArrowLeft,
  Bell,
  Database,
  FileText,
  HardDrive,
  Shield,
  RefreshCw,
  CheckCircle2,
  AlertTriangle,
  XCircle,
  Zap,
  Clock,
  Terminal,
} from "lucide-react";
import { toast } from "sonner";

interface HealthStatus {
  status: 'healthy' | 'degraded' | 'down';
  database: { status: string; latency: number };
  storage: { status: string; latency: number };
  auth: { status: string; latency: number };
  details: {
    totalLatency: number;
    environment: string;
    recentSecurityEvents: number;
  };
}

export function SystemMonitor() {
  const [health, setHealth] = useState<HealthStatus | null>(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [healingActions, setHealingActions] = useState<any[]>([]);
  const [rateLimitStats, setRateLimitStats] = useState<{ total: number; blocked: number }>({ total: 0, blocked: 0 });

  const fetchHealth = async () => {
    setRefreshing(true);
    try {
      const { data, error } = await supabase.functions.invoke('site-health');
      if (!error && data) {
        setHealth(data);
      }
    } catch (err) {
      console.error('Health check error:', err);
    }

    // Fetch healing actions
    const { data: actions } = await supabase
      .from('healing_actions')
      .select('*')
      .order('created_at', { ascending: false })
      .limit(5);
    
    if (actions) setHealingActions(actions);

    // Fetch rate limit stats
    const { data: limits } = await supabase
      .from('rate_limits')
      .select('blocked_until');
    
    if (limits) {
      setRateLimitStats({
        total: limits.length,
        blocked: limits.filter(l => l.blocked_until && new Date(l.blocked_until) > new Date()).length
      });
    }

    setLoading(false);
    setRefreshing(false);
  };

  useEffect(() => {
    fetchHealth();
    const interval = setInterval(fetchHealth, 60000); // Refresh every minute
    return () => clearInterval(interval);
  }, []);

  const triggerHealing = async () => {
    toast.info('Starting self-healing process...');
    try {
      const { data, error } = await supabase.functions.invoke('self-heal', {
        body: { action: 'full' }
      });
      
      if (error) throw error;
      toast.success('Self-healing completed', {
        description: `${data.actionsPerformed?.length || 0} issues resolved`
      });
      fetchHealth();
    } catch (err) {
      toast.error('Self-healing failed', { description: String(err) });
    }
  };

  const getStatusIcon = (status: string) => {
    if (status === 'healthy' || status === 'ok') return <CheckCircle2 className="w-5 h-5 text-green-500" />;
    if (status === 'degraded' || status === 'warning') return <AlertTriangle className="w-5 h-5 text-amber-500" />;
    return <XCircle className="w-5 h-5 text-destructive" />;
  };

  const getStatusBadge = (status: string) => {
    const variants: Record<string, string> = {
      healthy: 'bg-green-500/10 text-green-600 border-green-500/20',
      ok: 'bg-green-500/10 text-green-600 border-green-500/20',
      degraded: 'bg-amber-500/10 text-amber-600 border-amber-500/20',
      warning: 'bg-amber-500/10 text-amber-600 border-amber-500/20',
      down: 'bg-destructive/10 text-destructive border-destructive/20',
      error: 'bg-destructive/10 text-destructive border-destructive/20',
    };
    return variants[status] || variants.down;
  };

  if (loading) {
    return (
      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
        {[1, 2, 3, 4].map((i) => (
          <Card key={i} className="animate-pulse">
            <CardHeader className="pb-2">
              <div className="h-4 w-24 bg-muted rounded" />
            </CardHeader>
            <CardContent>
              <div className="h-8 w-16 bg-muted rounded" />
            </CardContent>
          </Card>
        ))}
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Navigation Header */}
      <header className="sticky top-0 z-50 bg-background/95 backdrop-blur-md border-b border-border -mx-6 px-6 -mt-6 pt-6 pb-4">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-4">
            <Button variant="ghost" size="sm" asChild>
              <Link to="/admin">
                <ArrowLeft className="w-4 h-4 mr-2" />
                Admin
              </Link>
            </Button>
            <span className="text-muted-foreground">/</span>
            <div className="flex items-center gap-2">
              <Activity className="w-5 h-5 text-primary" />
              <span className="font-semibold">System Monitor</span>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <Button variant="ghost" size="sm" asChild>
              <Link to="/admin/control-room">
                <Terminal className="w-4 h-4 mr-1" />
                Control Room
              </Link>
            </Button>
            <Button variant="ghost" size="sm" asChild>
              <Link to="/admin/security">
                <Shield className="w-4 h-4 mr-1" />
                Security
              </Link>
            </Button>
            <Button variant="ghost" size="sm" asChild>
              <Link to="/admin/alerts">
                <Bell className="w-4 h-4 mr-1" />
                Alerts
              </Link>
            </Button>
            <Button variant="ghost" size="sm" asChild>
              <Link to="/admin/audit">
                <FileText className="w-4 h-4 mr-1" />
                Audit
              </Link>
            </Button>
          </div>
        </div>
      </header>

      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-bold flex items-center gap-2">
            <Activity className="w-6 h-6 text-primary" />
            System Monitor
          </h2>
          <p className="text-muted-foreground">Real-time platform health and performance</p>
        </div>
        <div className="flex gap-2">
          <Button variant="outline" onClick={fetchHealth} disabled={refreshing} className="gap-2">
            <RefreshCw className={`w-4 h-4 ${refreshing ? 'animate-spin' : ''}`} />
            Refresh
          </Button>
          <Button onClick={triggerHealing} className="gap-2">
            <Zap className="w-4 h-4" />
            Trigger Healing
          </Button>
        </div>
      </div>

      {/* Overall Status */}
      <Card className={`border-2 ${getStatusBadge(health?.status || 'down')}`}>
        <CardContent className="pt-6">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-4">
              {getStatusIcon(health?.status || 'down')}
              <div>
                <p className="font-semibold text-lg">
                  Platform Status: {health?.status?.toUpperCase() || 'UNKNOWN'}
                </p>
                <p className="text-sm text-muted-foreground">
                  Total latency: {health?.details?.totalLatency || 0}ms
                </p>
              </div>
            </div>
            <Badge variant="outline" className={getStatusBadge(health?.status || 'down')}>
              {health?.details?.environment || 'production'}
            </Badge>
          </div>
        </CardContent>
      </Card>

      {/* Service Status Cards */}
      <div className="grid gap-4 md:grid-cols-3">
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="flex items-center gap-2 text-base">
              <Database className="w-4 h-4 text-primary" />
              Database
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="flex items-center justify-between">
              {getStatusIcon(health?.database?.status || 'down')}
              <span className="text-sm text-muted-foreground">
                {health?.database?.latency || 0}ms
              </span>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="flex items-center gap-2 text-base">
              <HardDrive className="w-4 h-4 text-secondary" />
              Storage
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="flex items-center justify-between">
              {getStatusIcon(health?.storage?.status || 'down')}
              <span className="text-sm text-muted-foreground">
                {health?.storage?.latency || 0}ms
              </span>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="flex items-center gap-2 text-base">
              <Shield className="w-4 h-4 text-green-500" />
              Authentication
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="flex items-center justify-between">
              {getStatusIcon(health?.auth?.status || 'down')}
              <span className="text-sm text-muted-foreground">
                {health?.auth?.latency || 0}ms
              </span>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Stats Row */}
      <div className="grid gap-4 md:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle className="text-base">Rate Limiting</CardTitle>
            <CardDescription>Current rate limit status</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="flex items-center justify-between mb-2">
              <span className="text-sm">Active Limits</span>
              <span className="font-medium">{rateLimitStats.total}</span>
            </div>
            <div className="flex items-center justify-between mb-4">
              <span className="text-sm">Currently Blocked</span>
              <Badge variant={rateLimitStats.blocked > 0 ? "destructive" : "secondary"}>
                {rateLimitStats.blocked}
              </Badge>
            </div>
            <Progress value={rateLimitStats.blocked > 0 ? (rateLimitStats.blocked / rateLimitStats.total) * 100 : 0} className="h-2" />
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="text-base">Security Events</CardTitle>
            <CardDescription>Recent security activity</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="flex items-center justify-between">
              <span className="text-sm">Events (24h)</span>
              <Badge variant={health?.details?.recentSecurityEvents && health.details.recentSecurityEvents > 10 ? "destructive" : "secondary"}>
                {health?.details?.recentSecurityEvents || 0}
              </Badge>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Recent Healing Actions */}
      {healingActions.length > 0 && (
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-base">
              <Clock className="w-4 h-4" />
              Recent Healing Actions
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-2">
              {healingActions.map((action) => (
                <div key={action.id} className="flex items-center justify-between p-2 rounded-lg bg-muted/50">
                  <div>
                    <p className="font-medium text-sm">{action.action_type}</p>
                    <p className="text-xs text-muted-foreground">{action.target}</p>
                  </div>
                  <Badge variant={action.status === 'completed' ? 'default' : 'secondary'}>
                    {action.status}
                  </Badge>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  );
}
