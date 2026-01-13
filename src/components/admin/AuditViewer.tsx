import { useState, useEffect } from "react";
import { Link } from "react-router-dom";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { supabase } from "@/integrations/supabase/client";
import {
  Activity,
  ArrowLeft,
  Bell,
  FileText,
  Search,
  Download,
  RefreshCw,
  Shield,
  Terminal,
  User,
  Calendar,
  Filter,
} from "lucide-react";
import { ScrollArea } from "@/components/ui/scroll-area";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

interface AuditLog {
  id: string;
  action: string;
  actor_id: string | null;
  actor_ip: string | null;
  actor_role: string | null;
  resource_type: string | null;
  resource_id: string | null;
  changes: Record<string, any> | null;
  metadata: Record<string, any> | null;
  created_at: string;
}

export function AuditViewer() {
  const [logs, setLogs] = useState<AuditLog[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [actionFilter, setActionFilter] = useState<string>("all");
  const [resourceFilter, setResourceFilter] = useState<string>("all");

  const fetchLogs = async () => {
    setLoading(true);
    let query = supabase
      .from('audit_logs')
      .select('*')
      .order('created_at', { ascending: false })
      .limit(100);

    if (actionFilter !== 'all') {
      query = query.ilike('action', `%${actionFilter}%`);
    }
    if (resourceFilter !== 'all') {
      query = query.eq('resource_type', resourceFilter);
    }

    const { data, error } = await query;
    
    if (!error && data) {
      setLogs(data as unknown as AuditLog[]);
    }
    setLoading(false);
  };

  useEffect(() => {
    fetchLogs();
  }, [actionFilter, resourceFilter]);

  const filteredLogs = logs.filter((log) => {
    if (!search) return true;
    const searchLower = search.toLowerCase();
    return (
      log.action.toLowerCase().includes(searchLower) ||
      log.resource_type?.toLowerCase().includes(searchLower) ||
      log.actor_id?.toLowerCase().includes(searchLower) ||
      log.actor_ip?.toLowerCase().includes(searchLower)
    );
  });

  const exportLogs = () => {
    const csv = [
      ['ID', 'Action', 'Actor ID', 'Actor IP', 'Resource Type', 'Resource ID', 'Created At'].join(','),
      ...filteredLogs.map((log) =>
        [
          log.id,
          log.action,
          log.actor_id || '',
          log.actor_ip || '',
          log.resource_type || '',
          log.resource_id || '',
          log.created_at,
        ].join(',')
      ),
    ].join('\n');

    const blob = new Blob([csv], { type: 'text/csv' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `audit-logs-${new Date().toISOString().split('T')[0]}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const uniqueActions = [...new Set(logs.map((l) => l.action))];
  const uniqueResources = [...new Set(logs.map((l) => l.resource_type).filter(Boolean))];

  const getActionColor = (action: string) => {
    if (action.includes('create') || action.includes('insert')) return 'bg-green-500/10 text-green-600';
    if (action.includes('delete') || action.includes('remove')) return 'bg-destructive/10 text-destructive';
    if (action.includes('update') || action.includes('modify')) return 'bg-blue-500/10 text-blue-600';
    if (action.includes('auth') || action.includes('login')) return 'bg-amber-500/10 text-amber-600';
    return 'bg-muted text-muted-foreground';
  };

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
              <FileText className="w-5 h-5 text-primary" />
              <span className="font-semibold">Audit Logs</span>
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
              <Link to="/admin/alerts">
                <Bell className="w-4 h-4 mr-1" />
                Alerts
              </Link>
            </Button>
          </div>
        </div>
      </header>

      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-bold flex items-center gap-2">
            <FileText className="w-6 h-6 text-primary" />
            Audit Logs
          </h2>
          <p className="text-muted-foreground">Complete audit trail of all system actions</p>
        </div>
        <div className="flex gap-2">
          <Button variant="outline" onClick={fetchLogs} className="gap-2">
            <RefreshCw className="w-4 h-4" />
            Refresh
          </Button>
          <Button variant="outline" onClick={exportLogs} className="gap-2">
            <Download className="w-4 h-4" />
            Export CSV
          </Button>
        </div>
      </div>

      {/* Filters */}
      <Card>
        <CardContent className="pt-6">
          <div className="flex flex-wrap gap-4">
            <div className="flex-1 min-w-[200px]">
              <div className="relative">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
                <Input
                  placeholder="Search logs..."
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  className="pl-9"
                />
              </div>
            </div>
            <Select value={actionFilter} onValueChange={setActionFilter}>
              <SelectTrigger className="w-[180px]">
                <Filter className="w-4 h-4 mr-2" />
                <SelectValue placeholder="Action" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Actions</SelectItem>
                {uniqueActions.map((action) => (
                  <SelectItem key={action} value={action}>
                    {action}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            <Select value={resourceFilter} onValueChange={setResourceFilter}>
              <SelectTrigger className="w-[180px]">
                <Filter className="w-4 h-4 mr-2" />
                <SelectValue placeholder="Resource" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Resources</SelectItem>
                {uniqueResources.map((resource) => (
                  <SelectItem key={resource} value={resource!}>
                    {resource}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        </CardContent>
      </Card>

      {/* Logs Table */}
      <Card>
        <CardHeader>
          <CardTitle className="text-base">Logs</CardTitle>
          <CardDescription>
            {filteredLogs.length} log{filteredLogs.length !== 1 ? 's' : ''} found
          </CardDescription>
        </CardHeader>
        <CardContent>
          {loading ? (
            <div className="space-y-2">
              {[1, 2, 3, 4, 5].map((i) => (
                <div key={i} className="animate-pulse h-16 bg-muted rounded-lg" />
              ))}
            </div>
          ) : filteredLogs.length === 0 ? (
            <div className="text-center py-8 text-muted-foreground">
              <FileText className="w-12 h-12 mx-auto mb-2 opacity-50" />
              <p>No audit logs found</p>
            </div>
          ) : (
            <ScrollArea className="h-[600px]">
              <div className="space-y-2 pr-4">
                {filteredLogs.map((log) => (
                  <div
                    key={log.id}
                    className="p-4 rounded-lg border bg-card hover:bg-muted/50 transition-colors"
                  >
                    <div className="flex items-start justify-between gap-4">
                      <div className="space-y-2 flex-1">
                        <div className="flex items-center gap-2 flex-wrap">
                          <Badge className={getActionColor(log.action)}>
                            {log.action}
                          </Badge>
                          {log.resource_type && (
                            <Badge variant="outline">{log.resource_type}</Badge>
                          )}
                          {log.actor_role && (
                            <Badge variant="secondary">{log.actor_role}</Badge>
                          )}
                        </div>
                        <div className="flex items-center gap-4 text-sm text-muted-foreground">
                          {log.actor_id && (
                            <span className="flex items-center gap-1">
                              <User className="w-3 h-3" />
                              {log.actor_id.substring(0, 8)}...
                            </span>
                          )}
                          {log.actor_ip && (
                            <span>IP: {log.actor_ip}</span>
                          )}
                          <span className="flex items-center gap-1">
                            <Calendar className="w-3 h-3" />
                            {new Date(log.created_at).toLocaleString()}
                          </span>
                        </div>
                        {(log.changes || log.metadata) && (
                          <details className="mt-2">
                            <summary className="text-xs text-muted-foreground cursor-pointer hover:text-foreground">
                              View details
                            </summary>
                            <pre className="text-xs bg-muted p-2 rounded mt-2 overflow-x-auto max-h-32">
                              {JSON.stringify(log.changes || log.metadata, null, 2)}
                            </pre>
                          </details>
                        )}
                      </div>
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
