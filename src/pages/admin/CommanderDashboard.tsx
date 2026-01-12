import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import {
  Shield, Zap, Activity, Clock, AlertTriangle, CheckCircle,
  ArrowRight, RefreshCw, Loader2, Brain, Wrench, FileCode,
  TrendingUp, TrendingDown, ArrowLeft, Eye
} from 'lucide-react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Progress } from '@/components/ui/progress';
import { ScrollArea } from '@/components/ui/scroll-area';
import { useAuth } from '@/contexts/AuthContext';
import { supabase } from '@/integrations/supabase/client';
import { toast } from 'sonner';
import { formatDistanceToNow } from 'date-fns';

interface DashboardStats {
  healthScore: number;
  securityScore: number;
  performanceScore: number;
  recentChanges: number;
  activeThreats: number;
  pendingPredictions: number;
  lastBackup: string | null;
}

interface RecentActivity {
  id: string;
  type: 'change' | 'security' | 'heal' | 'prediction';
  title: string;
  description: string;
  timestamp: string;
  severity?: 'low' | 'medium' | 'high' | 'critical';
}

export default function CommanderDashboard() {
  const { profile } = useAuth();
  const [stats, setStats] = useState<DashboardStats | null>(null);
  const [activities, setActivities] = useState<RecentActivity[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const fetchDashboardData = async () => {
    setRefreshing(true);
    try {
      const now = new Date();
      const oneDayAgo = new Date(now.getTime() - 24 * 60 * 60 * 1000);

      // Fetch recent changes
      const { data: changes, count: changesCount } = await supabase
        .from('control_room_changes')
        .select('*', { count: 'exact' })
        .gte('created_at', oneDayAgo.toISOString())
        .order('created_at', { ascending: false })
        .limit(5);

      // Fetch security events
      const { data: securityEvents, count: threatsCount } = await supabase
        .from('security_events')
        .select('*', { count: 'exact' })
        .eq('resolved', false)
        .order('created_at', { ascending: false })
        .limit(5);

      // Fetch healing actions
      const { data: healingActions } = await supabase
        .from('healing_actions')
        .select('*')
        .order('created_at', { ascending: false })
        .limit(3);

      // Fetch predictions
      const { data: predictions, count: predictionsCount } = await supabase
        .from('health_predictions')
        .select('*', { count: 'exact' })
        .eq('resolved', false)
        .order('created_at', { ascending: false })
        .limit(3);

      // Fetch last backup
      const { data: lastBackup } = await supabase
        .from('auto_backups')
        .select('created_at')
        .eq('status', 'completed')
        .order('created_at', { ascending: false })
        .limit(1)
        .maybeSingle();

      // Fetch health status
      const { data: healthData } = await supabase.functions.invoke('site-health');

      // Calculate scores
      const healthScore = healthData?.status === 'healthy' ? 100 : healthData?.status === 'degraded' ? 70 : 40;
      const securityScore = Math.max(0, 100 - (threatsCount || 0) * 10);
      const performanceScore = healthData?.details?.totalLatency
        ? Math.max(0, 100 - Math.floor(healthData.details.totalLatency / 10))
        : 85;

      setStats({
        healthScore,
        securityScore,
        performanceScore,
        recentChanges: changesCount || 0,
        activeThreats: threatsCount || 0,
        pendingPredictions: predictionsCount || 0,
        lastBackup: lastBackup?.created_at || null,
      });

      // Build activities feed
      const allActivities: RecentActivity[] = [];

      (changes || []).forEach((c) => {
        allActivities.push({
          id: c.id,
          type: 'change',
          title: `${c.change_type}: ${c.component_path.split('/').pop()}`,
          description: c.grok_prompt || 'Manual change',
          timestamp: c.created_at,
        });
      });

      (securityEvents || []).forEach((e) => {
        allActivities.push({
          id: e.id,
          type: 'security',
          title: e.event_type.replace(/_/g, ' '),
          description: e.grok_analysis || 'Security event detected',
          timestamp: e.created_at,
          severity: e.severity,
        });
      });

      (healingActions || []).forEach((h) => {
        allActivities.push({
          id: h.id,
          type: 'heal',
          title: `Self-heal: ${h.action_type}`,
          description: h.target,
          timestamp: h.created_at,
        });
      });

      (predictions || []).forEach((p) => {
        allActivities.push({
          id: p.id,
          type: 'prediction',
          title: p.title,
          description: p.description || 'Prediction',
          timestamp: p.created_at,
          severity: p.severity as RecentActivity['severity'],
        });
      });

      // Sort by timestamp
      allActivities.sort((a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime());
      setActivities(allActivities.slice(0, 10));

    } catch (err) {
      console.error('Dashboard fetch error:', err);
      toast.error('Failed to load dashboard');
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  useEffect(() => {
    fetchDashboardData();
    // Auto-refresh every 30 seconds
    const interval = setInterval(fetchDashboardData, 30000);
    return () => clearInterval(interval);
  }, []);

  const getOverallScore = () => {
    if (!stats) return 0;
    return Math.round((stats.healthScore + stats.securityScore + stats.performanceScore) / 3);
  };

  const getScoreColor = (score: number) => {
    if (score >= 80) return 'text-green-500';
    if (score >= 60) return 'text-yellow-500';
    return 'text-destructive';
  };

  const getActivityIcon = (type: RecentActivity['type']) => {
    switch (type) {
      case 'change': return <FileCode className="h-4 w-4" />;
      case 'security': return <Shield className="h-4 w-4" />;
      case 'heal': return <Wrench className="h-4 w-4" />;
      case 'prediction': return <Brain className="h-4 w-4" />;
    }
  };

  const getSeverityColor = (severity?: string) => {
    switch (severity) {
      case 'critical': return 'bg-red-500/10 text-red-500 border-red-500/20';
      case 'high': return 'bg-orange-500/10 text-orange-500 border-orange-500/20';
      case 'medium': return 'bg-yellow-500/10 text-yellow-500 border-yellow-500/20';
      default: return 'bg-green-500/10 text-green-500 border-green-500/20';
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <Loader2 className="h-12 w-12 animate-spin text-primary" />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background">
      {/* Header */}
      <header className="sticky top-0 z-50 bg-background/90 backdrop-blur-md border-b border-border">
        <div className="container mx-auto px-4 h-16 flex items-center justify-between">
          <div className="flex items-center gap-4">
            <Link to="/admin" className="flex items-center gap-2 text-muted-foreground hover:text-foreground transition-colors">
              <ArrowLeft className="w-4 h-4" />
              Admin
            </Link>
            <span className="text-primary">/</span>
            <div className="flex items-center gap-2">
              <div className="w-8 h-8 rounded-lg bg-primary/20 border border-primary/50 flex items-center justify-center">
                <Zap className="w-4 h-4 text-primary" />
              </div>
              <span className="font-bold text-lg">Commander Dashboard</span>
            </div>
          </div>
          <Button
            variant="outline"
            size="sm"
            onClick={fetchDashboardData}
            disabled={refreshing}
          >
            <RefreshCw className={`h-4 w-4 mr-2 ${refreshing ? 'animate-spin' : ''}`} />
            Refresh
          </Button>
        </div>
      </header>

      <main className="container mx-auto px-4 py-8 space-y-8">
        {/* Welcome */}
        <div>
          <h1 className="text-3xl font-bold">
            Welcome back, {profile?.display_name || 'Commander'}
          </h1>
          <p className="text-muted-foreground">
            Your ecosystem is under control. Here's your command center overview.
          </p>
        </div>

        {/* Overall Health Score */}
        <Card className="border-primary/20 bg-gradient-to-br from-primary/5 to-transparent">
          <CardContent className="pt-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-muted-foreground mb-1">Ecosystem Health</p>
                <div className="flex items-baseline gap-2">
                  <span className={`text-5xl font-bold ${getScoreColor(getOverallScore())}`}>
                    {getOverallScore()}
                  </span>
                  <span className="text-2xl text-muted-foreground">/100</span>
                </div>
              </div>
              <div className="flex items-center gap-2">
                {getOverallScore() >= 80 ? (
                  <>
                    <CheckCircle className="h-8 w-8 text-green-500" />
                    <span className="text-green-500 font-medium">All Systems Optimal</span>
                  </>
                ) : getOverallScore() >= 60 ? (
                  <>
                    <AlertTriangle className="h-8 w-8 text-yellow-500" />
                    <span className="text-yellow-500 font-medium">Minor Issues Detected</span>
                  </>
                ) : (
                  <>
                    <AlertTriangle className="h-8 w-8 text-destructive" />
                    <span className="text-destructive font-medium">Attention Required</span>
                  </>
                )}
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Stats Grid */}
        <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <Card>
            <CardContent className="pt-6">
              <div className="flex items-center justify-between mb-4">
                <Activity className="h-5 w-5 text-primary" />
                <Badge variant="outline">Health</Badge>
              </div>
              <div className="space-y-2">
                <div className="flex items-baseline justify-between">
                  <span className={`text-2xl font-bold ${getScoreColor(stats?.healthScore || 0)}`}>
                    {stats?.healthScore}%
                  </span>
                  <TrendingUp className="h-4 w-4 text-green-500" />
                </div>
                <Progress value={stats?.healthScore || 0} className="h-2" />
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardContent className="pt-6">
              <div className="flex items-center justify-between mb-4">
                <Shield className="h-5 w-5 text-green-500" />
                <Badge variant="outline">Security</Badge>
              </div>
              <div className="space-y-2">
                <div className="flex items-baseline justify-between">
                  <span className={`text-2xl font-bold ${getScoreColor(stats?.securityScore || 0)}`}>
                    {stats?.securityScore}%
                  </span>
                  {(stats?.activeThreats || 0) > 0 ? (
                    <TrendingDown className="h-4 w-4 text-destructive" />
                  ) : (
                    <TrendingUp className="h-4 w-4 text-green-500" />
                  )}
                </div>
                <Progress value={stats?.securityScore || 0} className="h-2" />
                {(stats?.activeThreats || 0) > 0 && (
                  <p className="text-xs text-destructive">{stats?.activeThreats} active threats</p>
                )}
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardContent className="pt-6">
              <div className="flex items-center justify-between mb-4">
                <Zap className="h-5 w-5 text-yellow-500" />
                <Badge variant="outline">Performance</Badge>
              </div>
              <div className="space-y-2">
                <div className="flex items-baseline justify-between">
                  <span className={`text-2xl font-bold ${getScoreColor(stats?.performanceScore || 0)}`}>
                    {stats?.performanceScore}%
                  </span>
                  <TrendingUp className="h-4 w-4 text-green-500" />
                </div>
                <Progress value={stats?.performanceScore || 0} className="h-2" />
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardContent className="pt-6">
              <div className="flex items-center justify-between mb-4">
                <Clock className="h-5 w-5 text-muted-foreground" />
                <Badge variant="outline">Changes 24h</Badge>
              </div>
              <div className="space-y-2">
                <span className="text-2xl font-bold">{stats?.recentChanges || 0}</span>
                <p className="text-xs text-muted-foreground">
                  Last backup: {stats?.lastBackup
                    ? formatDistanceToNow(new Date(stats.lastBackup), { addSuffix: true })
                    : 'Never'}
                </p>
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Quick Actions + Activity Feed */}
        <div className="grid lg:grid-cols-3 gap-6">
          {/* Quick Actions */}
          <Card className="lg:col-span-1">
            <CardHeader>
              <CardTitle className="text-lg">Quick Actions</CardTitle>
              <CardDescription>One-click commands</CardDescription>
            </CardHeader>
            <CardContent className="space-y-2">
              <Link to="/admin/control-room">
                <Button variant="outline" className="w-full justify-between">
                  <span className="flex items-center gap-2">
                    <FileCode className="h-4 w-4" />
                    Control Room
                  </span>
                  <ArrowRight className="h-4 w-4" />
                </Button>
              </Link>
              <Link to="/admin/security">
                <Button variant="outline" className="w-full justify-between">
                  <span className="flex items-center gap-2">
                    <Shield className="h-4 w-4" />
                    Security Center
                  </span>
                  <ArrowRight className="h-4 w-4" />
                </Button>
              </Link>
              <Link to="/admin/ecosystem">
                <Button variant="outline" className="w-full justify-between">
                  <span className="flex items-center gap-2">
                    <Eye className="h-4 w-4" />
                    Ecosystem Health
                  </span>
                  <ArrowRight className="h-4 w-4" />
                </Button>
              </Link>
              <Link to="/admin/settings">
                <Button variant="outline" className="w-full justify-between">
                  <span className="flex items-center gap-2">
                    <Wrench className="h-4 w-4" />
                    System Settings
                  </span>
                  <ArrowRight className="h-4 w-4" />
                </Button>
              </Link>
            </CardContent>
          </Card>

          {/* Activity Feed */}
          <Card className="lg:col-span-2">
            <CardHeader>
              <CardTitle className="text-lg">Recent Activity</CardTitle>
              <CardDescription>Latest events across your ecosystem</CardDescription>
            </CardHeader>
            <CardContent>
              <ScrollArea className="h-[300px] pr-4">
                {activities.length === 0 ? (
                  <div className="text-center py-8 text-muted-foreground">
                    <Activity className="h-12 w-12 mx-auto mb-4 opacity-50" />
                    <p>No recent activity</p>
                  </div>
                ) : (
                  <div className="space-y-3">
                    {activities.map((activity) => (
                      <div
                        key={activity.id}
                        className="flex items-start gap-3 p-3 rounded-lg bg-muted/50 hover:bg-muted transition-colors"
                      >
                        <div className="p-2 rounded-lg bg-background">
                          {getActivityIcon(activity.type)}
                        </div>
                        <div className="flex-1 min-w-0">
                          <div className="flex items-center gap-2">
                            <span className="font-medium text-sm truncate">
                              {activity.title}
                            </span>
                            {activity.severity && (
                              <Badge variant="outline" className={getSeverityColor(activity.severity)}>
                                {activity.severity}
                              </Badge>
                            )}
                          </div>
                          <p className="text-xs text-muted-foreground truncate">
                            {activity.description}
                          </p>
                          <p className="text-xs text-muted-foreground mt-1">
                            {formatDistanceToNow(new Date(activity.timestamp), { addSuffix: true })}
                          </p>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </ScrollArea>
            </CardContent>
          </Card>
        </div>
      </main>
    </div>
  );
}
