import { useState, useEffect, useCallback } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { 
  AlertTriangle, 
  AlertCircle, 
  Info, 
  CheckCircle, 
  RefreshCw,
  Filter,
  Eye,
  EyeOff,
  Clock,
  Trash2,
  ChevronDown,
  ChevronUp,
  Bug
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from '@/components/ui/collapsible';
import { supabase } from '@/integrations/supabase/client';
import { toast } from 'sonner';
import { cn } from '@/lib/utils';
import { formatDistanceToNow } from 'date-fns';

interface AlexanderError {
  id: string;
  subscription_id: string | null;
  user_id: string;
  error_code: string | null;
  error_message: string;
  error_stack: string | null;
  error_type: string;
  severity: string;
  source: string;
  action: string | null;
  endpoint: string | null;
  request_payload: Record<string, unknown> | null;
  status: string;
  resolved_at: string | null;
  resolution_notes: string | null;
  auto_resolved: boolean;
  browser_info: Record<string, unknown> | null;
  created_at: string;
}

interface ErrorMonitorProps {
  subscriptionId: string;
}

const SEVERITY_CONFIG = {
  critical: { icon: AlertTriangle, color: 'text-red-500', bg: 'bg-red-500/10', border: 'border-red-500/30' },
  error: { icon: AlertCircle, color: 'text-orange-500', bg: 'bg-orange-500/10', border: 'border-orange-500/30' },
  warning: { icon: AlertTriangle, color: 'text-amber-500', bg: 'bg-amber-500/10', border: 'border-amber-500/30' },
  info: { icon: Info, color: 'text-blue-500', bg: 'bg-blue-500/10', border: 'border-blue-500/30' },
};

const SOURCE_LABELS: Record<string, string> = {
  edge_function: 'Backend',
  client_hook: 'Hook',
  client_component: 'Component',
  scheduled_task: 'Scheduled',
};

export function ErrorMonitor({ subscriptionId }: ErrorMonitorProps) {
  const [errors, setErrors] = useState<AlexanderError[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [filter, setFilter] = useState<'all' | 'open' | 'resolved'>('open');
  const [severityFilter, setSeverityFilter] = useState<'all' | 'critical' | 'error' | 'warning' | 'info'>('all');
  const [expandedErrors, setExpandedErrors] = useState<Set<string>>(new Set());

  const fetchErrors = useCallback(async () => {
    setIsLoading(true);
    try {
      let query = supabase
        .from('alexander_error_logs')
        .select('*')
        .order('created_at', { ascending: false })
        .limit(100);

      if (filter === 'open') {
        query = query.eq('status', 'open');
      } else if (filter === 'resolved') {
        query = query.eq('status', 'resolved');
      }

      if (severityFilter !== 'all') {
        query = query.eq('severity', severityFilter);
      }

      const { data, error } = await query;

      if (error) throw error;
      setErrors((data as AlexanderError[]) || []);
    } catch (error) {
      console.error('Failed to fetch errors:', error);
      toast.error('Failed to load error logs');
    } finally {
      setIsLoading(false);
    }
  }, [filter, severityFilter]);

  useEffect(() => {
    fetchErrors();
  }, [fetchErrors]);

  const updateErrorStatus = async (errorId: string, status: string) => {
    try {
      const { error } = await supabase
        .from('alexander_error_logs')
        .update({ 
          status, 
          resolved_at: status === 'resolved' ? new Date().toISOString() : null 
        })
        .eq('id', errorId);

      if (error) throw error;
      
      toast.success(`Error marked as ${status}`);
      fetchErrors();
    } catch (error) {
      console.error('Failed to update error:', error);
      toast.error('Failed to update error status');
    }
  };

  const toggleExpanded = (errorId: string) => {
    setExpandedErrors(prev => {
      const newSet = new Set(prev);
      if (newSet.has(errorId)) {
        newSet.delete(errorId);
      } else {
        newSet.add(errorId);
      }
      return newSet;
    });
  };

  const errorCounts = {
    total: errors.length,
    critical: errors.filter(e => e.severity === 'critical').length,
    error: errors.filter(e => e.severity === 'error').length,
    warning: errors.filter(e => e.severity === 'warning').length,
    open: errors.filter(e => e.status === 'open').length,
  };

  const getSeverityConfig = (severity: string) => {
    return SEVERITY_CONFIG[severity as keyof typeof SEVERITY_CONFIG] || SEVERITY_CONFIG.info;
  };

  return (
    <div className="space-y-6">
      {/* Summary Cards */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <Card className={cn(errorCounts.critical > 0 && 'border-red-500/50')}>
          <CardContent className="pt-4">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-muted-foreground">Critical</p>
                <p className="text-2xl font-bold text-red-500">{errorCounts.critical}</p>
              </div>
              <AlertTriangle className="w-8 h-8 text-red-500/50" />
            </div>
          </CardContent>
        </Card>
        
        <Card>
          <CardContent className="pt-4">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-muted-foreground">Errors</p>
                <p className="text-2xl font-bold text-orange-500">{errorCounts.error}</p>
              </div>
              <AlertCircle className="w-8 h-8 text-orange-500/50" />
            </div>
          </CardContent>
        </Card>
        
        <Card>
          <CardContent className="pt-4">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-muted-foreground">Warnings</p>
                <p className="text-2xl font-bold text-amber-500">{errorCounts.warning}</p>
              </div>
              <AlertTriangle className="w-8 h-8 text-amber-500/50" />
            </div>
          </CardContent>
        </Card>
        
        <Card>
          <CardContent className="pt-4">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-muted-foreground">Open</p>
                <p className="text-2xl font-bold">{errorCounts.open}</p>
              </div>
              <Bug className="w-8 h-8 text-muted-foreground/50" />
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Filters */}
      <div className="flex flex-wrap items-center gap-3">
        <div className="flex items-center gap-2">
          <Filter className="w-4 h-4 text-muted-foreground" />
          <Select value={filter} onValueChange={(v) => setFilter(v as typeof filter)}>
            <SelectTrigger className="w-32">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All</SelectItem>
              <SelectItem value="open">Open</SelectItem>
              <SelectItem value="resolved">Resolved</SelectItem>
            </SelectContent>
          </Select>
        </div>

        <Select value={severityFilter} onValueChange={(v) => setSeverityFilter(v as typeof severityFilter)}>
          <SelectTrigger className="w-32">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All Severity</SelectItem>
            <SelectItem value="critical">Critical</SelectItem>
            <SelectItem value="error">Error</SelectItem>
            <SelectItem value="warning">Warning</SelectItem>
            <SelectItem value="info">Info</SelectItem>
          </SelectContent>
        </Select>

        <Button variant="outline" size="sm" onClick={fetchErrors} disabled={isLoading}>
          <RefreshCw className={cn('w-4 h-4 mr-2', isLoading && 'animate-spin')} />
          Refresh
        </Button>
      </div>

      {/* Error List */}
      <ScrollArea className="h-[500px]">
        <AnimatePresence mode="popLayout">
          {errors.length === 0 ? (
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              className="text-center py-12"
            >
              <CheckCircle className="w-12 h-12 mx-auto mb-4 text-green-500/50" />
              <p className="text-muted-foreground">No errors found</p>
              <p className="text-sm text-muted-foreground/60">
                {filter === 'open' ? 'All errors have been resolved!' : 'No errors match your filters'}
              </p>
            </motion.div>
          ) : (
            <div className="space-y-3">
              {errors.map((error) => {
                const config = getSeverityConfig(error.severity);
                const Icon = config.icon;
                const isExpanded = expandedErrors.has(error.id);

                return (
                  <motion.div
                    key={error.id}
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, x: -20 }}
                    layout
                  >
                    <Collapsible open={isExpanded} onOpenChange={() => toggleExpanded(error.id)}>
                      <Card className={cn('border-l-4', config.border)}>
                        <CollapsibleTrigger asChild>
                          <CardHeader className="cursor-pointer py-3 hover:bg-muted/50 transition-colors">
                            <div className="flex items-start justify-between gap-4">
                              <div className="flex items-start gap-3 flex-1 min-w-0">
                                <div className={cn('p-2 rounded-lg shrink-0', config.bg)}>
                                  <Icon className={cn('w-4 h-4', config.color)} />
                                </div>
                                <div className="flex-1 min-w-0">
                                  <div className="flex items-center gap-2 flex-wrap">
                                    <Badge variant="outline" className="text-xs">
                                      {error.error_code || 'ERROR'}
                                    </Badge>
                                    <Badge variant="secondary" className="text-xs">
                                      {SOURCE_LABELS[error.source] || error.source}
                                    </Badge>
                                    {error.action && (
                                      <Badge variant="outline" className="text-xs font-mono">
                                        {error.action}
                                      </Badge>
                                    )}
                                    {error.status === 'resolved' && (
                                      <Badge className="bg-green-500/20 text-green-500 text-xs">
                                        Resolved
                                      </Badge>
                                    )}
                                  </div>
                                  <p className="text-sm font-medium mt-1 truncate">
                                    {error.error_message}
                                  </p>
                                  <p className="text-xs text-muted-foreground flex items-center gap-1 mt-1">
                                    <Clock className="w-3 h-3" />
                                    {formatDistanceToNow(new Date(error.created_at), { addSuffix: true })}
                                  </p>
                                </div>
                              </div>
                              <div className="flex items-center gap-2">
                                {isExpanded ? (
                                  <ChevronUp className="w-4 h-4 text-muted-foreground" />
                                ) : (
                                  <ChevronDown className="w-4 h-4 text-muted-foreground" />
                                )}
                              </div>
                            </div>
                          </CardHeader>
                        </CollapsibleTrigger>

                        <CollapsibleContent>
                          <CardContent className="pt-0 pb-4 space-y-4">
                            {/* Stack Trace */}
                            {error.error_stack && (
                              <div>
                                <p className="text-xs font-medium text-muted-foreground mb-2">Stack Trace</p>
                                <pre className="text-xs bg-muted/50 p-3 rounded-lg overflow-x-auto max-h-40 overflow-y-auto">
                                  {error.error_stack}
                                </pre>
                              </div>
                            )}

                            {/* Browser Info */}
                            {error.browser_info && (
                              <div>
                                <p className="text-xs font-medium text-muted-foreground mb-2">Browser Info</p>
                                <pre className="text-xs bg-muted/50 p-3 rounded-lg overflow-x-auto">
                                  {JSON.stringify(error.browser_info, null, 2)}
                                </pre>
                              </div>
                            )}

                            {/* Request Payload */}
                            {error.request_payload && (
                              <div>
                                <p className="text-xs font-medium text-muted-foreground mb-2">Request Payload</p>
                                <pre className="text-xs bg-muted/50 p-3 rounded-lg overflow-x-auto">
                                  {JSON.stringify(error.request_payload, null, 2)}
                                </pre>
                              </div>
                            )}

                            {/* Actions */}
                            <div className="flex items-center gap-2 pt-2 border-t">
                              {error.status === 'open' ? (
                                <>
                                  <Button
                                    size="sm"
                                    variant="outline"
                                    onClick={() => updateErrorStatus(error.id, 'acknowledged')}
                                  >
                                    <Eye className="w-3 h-3 mr-1" />
                                    Acknowledge
                                  </Button>
                                  <Button
                                    size="sm"
                                    variant="default"
                                    onClick={() => updateErrorStatus(error.id, 'resolved')}
                                  >
                                    <CheckCircle className="w-3 h-3 mr-1" />
                                    Resolve
                                  </Button>
                                  <Button
                                    size="sm"
                                    variant="ghost"
                                    onClick={() => updateErrorStatus(error.id, 'ignored')}
                                  >
                                    <EyeOff className="w-3 h-3 mr-1" />
                                    Ignore
                                  </Button>
                                </>
                              ) : (
                                <Button
                                  size="sm"
                                  variant="outline"
                                  onClick={() => updateErrorStatus(error.id, 'open')}
                                >
                                  Reopen
                                </Button>
                              )}
                            </div>
                          </CardContent>
                        </CollapsibleContent>
                      </Card>
                    </Collapsible>
                  </motion.div>
                );
              })}
            </div>
          )}
        </AnimatePresence>
      </ScrollArea>
    </div>
  );
}