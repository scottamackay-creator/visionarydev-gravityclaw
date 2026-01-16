import { useState, useEffect, useRef, useCallback } from "react";
import { Link } from "react-router-dom";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";
import {
  Activity,
  ArrowLeft,
  Bell,
  CheckCircle2,
  AlertTriangle,
  XCircle,
  Info,
  Check,
  FileText,
  RefreshCw,
  Shield,
  Terminal,
} from "lucide-react";
import { toast } from "sonner";
import { ScrollArea } from "@/components/ui/scroll-area";

interface SystemAlert {
  id: string;
  alert_type: string;
  severity: string;
  message: string;
  details: Record<string, any> | null;
  acknowledged: boolean;
  acknowledged_by: string | null;
  acknowledged_at: string | null;
  created_at: string;
}

export function AlertCenter() {
  const { user } = useAuth();
  const [alerts, setAlerts] = useState<SystemAlert[]>([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState<'all' | 'unacknowledged' | 'critical'>('unacknowledged');
  
  // Track alert IDs to prevent duplicates
  const alertIdsRef = useRef<Set<string>>(new Set());

  const fetchAlerts = useCallback(async () => {
    setLoading(true);
    let query = supabase
      .from('system_alerts')
      .select('*')
      .order('created_at', { ascending: false })
      .limit(50);

    if (filter === 'unacknowledged') {
      query = query.eq('acknowledged', false);
    } else if (filter === 'critical') {
      query = query.eq('severity', 'critical');
    }

    const { data, error } = await query;
    
    if (!error && data) {
      const fetchedAlerts = data as unknown as SystemAlert[];
      alertIdsRef.current = new Set(fetchedAlerts.map(a => a.id));
      setAlerts(fetchedAlerts);
    }
    setLoading(false);
  }, [filter]);

  // Initial fetch when filter changes
  useEffect(() => {
    fetchAlerts();
  }, [fetchAlerts]);

  // Subscribe to real-time updates (stable channel, filter client-side)
  useEffect(() => {
    const channel = supabase
      .channel('system-alerts-realtime')
      .on('postgres_changes', { event: 'INSERT', schema: 'public', table: 'system_alerts' }, (payload) => {
        const newAlert = payload.new as SystemAlert;
        
        // Prevent duplicates
        if (alertIdsRef.current.has(newAlert.id)) return;
        
        // Filter client-side based on current filter
        let shouldShow = true;
        if (filter === 'unacknowledged' && newAlert.acknowledged) shouldShow = false;
        if (filter === 'critical' && newAlert.severity !== 'critical') shouldShow = false;
        
        if (shouldShow) {
          alertIdsRef.current.add(newAlert.id);
          setAlerts((prev) => [newAlert, ...prev]);
          toast.warning('New system alert', { description: newAlert.message });
        }
      })
      .on('postgres_changes', { event: 'UPDATE', schema: 'public', table: 'system_alerts' }, (payload) => {
        const updatedAlert = payload.new as SystemAlert;
        setAlerts((prev) => 
          prev.map((a) => a.id === updatedAlert.id ? updatedAlert : a)
        );
      })
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [filter]);

  const acknowledgeAlert = async (alertId: string) => {
    const { error } = await supabase
      .from('system_alerts')
      .update({
        acknowledged: true,
        acknowledged_by: user?.id,
        acknowledged_at: new Date().toISOString()
      })
      .eq('id', alertId);

    if (!error) {
      setAlerts((prev) =>
        prev.map((a) =>
          a.id === alertId
            ? { ...a, acknowledged: true, acknowledged_by: user?.id || null, acknowledged_at: new Date().toISOString() }
            : a
        )
      );
      toast.success('Alert acknowledged');
    }
  };

  const acknowledgeAll = async () => {
    const unacknowledgedIds = alerts.filter((a) => !a.acknowledged).map((a) => a.id);
    
    if (unacknowledgedIds.length === 0) {
      toast.info('No alerts to acknowledge');
      return;
    }

    const { error } = await supabase
      .from('system_alerts')
      .update({
        acknowledged: true,
        acknowledged_by: user?.id,
        acknowledged_at: new Date().toISOString()
      })
      .in('id', unacknowledgedIds);

    if (!error) {
      fetchAlerts();
      toast.success(`${unacknowledgedIds.length} alerts acknowledged`);
    }
  };

  const getSeverityIcon = (severity: string) => {
    switch (severity) {
      case 'critical':
        return <XCircle className="w-5 h-5 text-destructive" />;
      case 'warning':
        return <AlertTriangle className="w-5 h-5 text-amber-500" />;
      default:
        return <Info className="w-5 h-5 text-blue-500" />;
    }
  };

  const getSeverityBadge = (severity: string) => {
    const variants: Record<string, string> = {
      critical: 'bg-destructive/10 text-destructive border-destructive/20',
      warning: 'bg-amber-500/10 text-amber-600 border-amber-500/20',
      info: 'bg-blue-500/10 text-blue-600 border-blue-500/20',
    };
    return variants[severity] || variants.info;
  };

  const unacknowledgedCount = alerts.filter((a) => !a.acknowledged).length;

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
              <Bell className="w-5 h-5 text-primary" />
              <span className="font-semibold">Alert Center</span>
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
              <Link to="/admin/system">
                <Activity className="w-4 h-4 mr-1" />
                System
              </Link>
            </Button>
            <Button variant="ghost" size="sm" asChild>
              <Link to="/admin/security">
                <Shield className="w-4 h-4 mr-1" />
                Security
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
            <Bell className="w-6 h-6 text-primary" />
            Alert Center
            {unacknowledgedCount > 0 && (
              <Badge variant="destructive">{unacknowledgedCount}</Badge>
            )}
          </h2>
          <p className="text-muted-foreground">System alerts and notifications</p>
        </div>
        <div className="flex gap-2">
          <Button variant="outline" onClick={fetchAlerts} className="gap-2">
            <RefreshCw className="w-4 h-4" />
            Refresh
          </Button>
          {unacknowledgedCount > 0 && (
            <Button onClick={acknowledgeAll} className="gap-2">
              <Check className="w-4 h-4" />
              Acknowledge All
            </Button>
          )}
        </div>
      </div>

      {/* Filters */}
      <div className="flex gap-2">
        {(['all', 'unacknowledged', 'critical'] as const).map((f) => (
          <Button
            key={f}
            variant={filter === f ? 'default' : 'outline'}
            size="sm"
            onClick={() => setFilter(f)}
            className="capitalize"
          >
            {f}
          </Button>
        ))}
      </div>

      {/* Alerts List */}
      <Card className="overflow-hidden">
        <CardHeader>
          <CardTitle className="text-base">Alerts</CardTitle>
          <CardDescription>
            {alerts.length} alert{alerts.length !== 1 ? 's' : ''} found
          </CardDescription>
        </CardHeader>
        <CardContent>
          {loading ? (
            <div className="space-y-2">
              {[1, 2, 3].map((i) => (
                <div key={i} className="animate-pulse h-16 bg-muted rounded-lg" />
              ))}
            </div>
          ) : alerts.length === 0 ? (
            <div className="text-center py-8 text-muted-foreground">
              <CheckCircle2 className="w-12 h-12 mx-auto mb-2 opacity-50" />
              <p>No alerts to display</p>
            </div>
          ) : (
            <ScrollArea className="h-[500px]">
              <div className="space-y-2 pr-4">
                {alerts.map((alert) => (
                  <div
                    key={alert.id}
                    className={`p-4 rounded-lg border transition-colors ${
                      alert.acknowledged ? 'bg-muted/30 opacity-60' : 'bg-card hover:bg-muted/50'
                    }`}
                  >
                    <div className="flex items-start justify-between gap-4">
                      <div className="flex items-start gap-3">
                        {getSeverityIcon(alert.severity)}
                        <div className="space-y-1">
                          <div className="flex items-center gap-2">
                            <Badge variant="outline" className={getSeverityBadge(alert.severity)}>
                              {alert.severity}
                            </Badge>
                            <Badge variant="secondary">{alert.alert_type}</Badge>
                            {alert.acknowledged && (
                              <Badge variant="outline" className="text-green-600">
                                <CheckCircle2 className="w-3 h-3 mr-1" />
                                Acknowledged
                              </Badge>
                            )}
                          </div>
                          <p className="font-medium">{alert.message}</p>
                          <p className="text-xs text-muted-foreground">
                            {new Date(alert.created_at).toLocaleString()}
                          </p>
                          {alert.details && (
                            <div className="overflow-hidden max-w-full">
                              <pre className="text-xs bg-muted p-2 rounded mt-2 overflow-x-auto max-w-full">
                                {JSON.stringify(alert.details, null, 2)}
                              </pre>
                            </div>
                          )}
                        </div>
                      </div>
                      {!alert.acknowledged && (
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => acknowledgeAlert(alert.id)}
                        >
                          <Check className="w-4 h-4" />
                        </Button>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            </ScrollArea>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
