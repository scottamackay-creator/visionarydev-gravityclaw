import { useEffect, useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Progress } from '@/components/ui/progress';
import { ScrollArea } from '@/components/ui/scroll-area';
import { 
  Activity, 
  AlertTriangle, 
  CheckCircle, 
  Clock, 
  XCircle,
  Pause,
  Bug,
  Zap
} from 'lucide-react';
import { cn } from '@/lib/utils';
import { useSyntheticRun } from '@/hooks/useSyntheticRun';
import type { SyntheticSession, SyntheticFinding } from '@/hooks/useSyntheticLab';

interface LiveRunMonitorProps {
  runId: string;
  onCancel?: () => void;
  onComplete?: () => void;
}

export function LiveRunMonitor({ runId, onCancel, onComplete }: LiveRunMonitorProps) {
  const { run, sessions, findings, progress, stats, loading } = useSyntheticRun(runId);
  const [elapsedTime, setElapsedTime] = useState(0);

  // Timer for elapsed time
  useEffect(() => {
    if (!run || run.status !== 'running') return;
    
    const startTime = new Date(run.started_at || run.created_at).getTime();
    
    const interval = setInterval(() => {
      setElapsedTime(Math.floor((Date.now() - startTime) / 1000));
    }, 1000);

    return () => clearInterval(interval);
  }, [run]);

  // Call onComplete when run finishes
  useEffect(() => {
    if (run?.status === 'completed' || run?.status === 'failed') {
      onComplete?.();
    }
  }, [run?.status, onComplete]);

  if (loading) {
    return (
      <Card className="border-border/50">
        <CardContent className="py-12 text-center">
          <Activity className="w-8 h-8 animate-spin mx-auto text-primary mb-4" />
          <p className="text-muted-foreground">Loading test run...</p>
        </CardContent>
      </Card>
    );
  }

  if (!run) {
    return (
      <Card className="border-border/50">
        <CardContent className="py-12 text-center">
          <XCircle className="w-8 h-8 mx-auto text-destructive mb-4" />
          <p className="text-muted-foreground">Test run not found</p>
        </CardContent>
      </Card>
    );
  }

  const formatTime = (seconds: number) => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins}:${secs.toString().padStart(2, '0')}`;
  };

  const getStatusIcon = (status: SyntheticSession['status']) => {
    switch (status) {
      case 'active': return <Activity className="w-4 h-4 animate-pulse text-green-500" />;
      case 'completed': return <CheckCircle className="w-4 h-4 text-blue-500" />;
      case 'crashed': return <XCircle className="w-4 h-4 text-red-500" />;
      case 'timeout': return <Clock className="w-4 h-4 text-amber-500" />;
    }
  };

  const getSeverityColor = (severity: SyntheticFinding['severity']) => {
    switch (severity) {
      case 'critical': return 'bg-red-500 text-white';
      case 'high': return 'bg-orange-500 text-white';
      case 'medium': return 'bg-amber-500 text-black';
      case 'low': return 'bg-blue-500 text-white';
      case 'info': return 'bg-muted text-muted-foreground';
    }
  };

  return (
    <div className="space-y-4">
      {/* Status Header */}
      <Card className="border-border/50">
        <CardContent className="py-4">
          <div className="flex items-center justify-between mb-4">
            <div className="flex items-center gap-3">
              {run.status === 'running' ? (
                <Activity className="w-6 h-6 animate-pulse text-green-500" />
              ) : run.status === 'completed' ? (
                <CheckCircle className="w-6 h-6 text-blue-500" />
              ) : (
                <XCircle className="w-6 h-6 text-red-500" />
              )}
              <div>
                <h3 className="font-semibold text-lg">
                  {run.status === 'running' ? 'Test Running...' : 
                   run.status === 'completed' ? 'Test Complete' : 'Test Failed'}
                </h3>
                <p className="text-sm text-muted-foreground">
                  {run.agents.length} agents • {formatTime(elapsedTime)} elapsed
                </p>
              </div>
            </div>
            
            {run.status === 'running' && onCancel && (
              <Button variant="outline" onClick={onCancel} className="gap-2">
                <Pause className="w-4 h-4" />
                Cancel
              </Button>
            )}
          </div>

          {/* Progress bar */}
          <Progress value={progress} className="h-2" />
          <p className="text-xs text-muted-foreground mt-1 text-right">
            {Math.round(progress)}% complete
          </p>
        </CardContent>
      </Card>

      <div className="grid lg:grid-cols-2 gap-4">
        {/* Agent Sessions */}
        <Card className="border-border/50">
          <CardHeader className="pb-2">
            <CardTitle className="text-base flex items-center gap-2">
              <Zap className="w-4 h-4 text-primary" />
              Agent Activity
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-3">
              {sessions.map(session => (
                <div 
                  key={session.id}
                  className="flex items-center justify-between p-3 rounded-lg bg-muted/30 border border-border/50"
                >
                  <div className="flex items-center gap-3">
                    {getStatusIcon(session.status)}
                    <div>
                      <p className="font-medium text-sm">
                        {(session.synthetic_agents as any)?.name || session.agent_id}
                      </p>
                      <p className="text-xs text-muted-foreground">
                        {session.pages_visited} pages • {session.actions_performed} actions
                      </p>
                    </div>
                  </div>
                  {session.findings_count > 0 && (
                    <Badge variant="outline" className="gap-1">
                      <Bug className="w-3 h-3" />
                      {session.findings_count}
                    </Badge>
                  )}
                </div>
              ))}
            </div>
          </CardContent>
        </Card>

        {/* Live Findings */}
        <Card className="border-border/50">
          <CardHeader className="pb-2">
            <CardTitle className="text-base flex items-center gap-2">
              <AlertTriangle className="w-4 h-4 text-amber-500" />
              Findings ({findings.length})
            </CardTitle>
          </CardHeader>
          <CardContent>
            <ScrollArea className="h-[300px] pr-4">
              {findings.length === 0 ? (
                <p className="text-sm text-muted-foreground text-center py-8">
                  {run.status === 'running' 
                    ? 'Scanning for issues...' 
                    : 'No issues found! 🎉'}
                </p>
              ) : (
                <div className="space-y-2">
                  {findings.map(finding => (
                    <div 
                      key={finding.id}
                      className="p-3 rounded-lg bg-muted/30 border border-border/50"
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div className="flex-1 min-w-0">
                          <div className="flex items-center gap-2 mb-1">
                            <Badge className={cn("text-xs", getSeverityColor(finding.severity))}>
                              {finding.severity}
                            </Badge>
                            <Badge variant="outline" className="text-xs">
                              {finding.type}
                            </Badge>
                          </div>
                          <p className="font-medium text-sm truncate">{finding.title}</p>
                          <p className="text-xs text-muted-foreground line-clamp-2">
                            {finding.description}
                          </p>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </ScrollArea>
          </CardContent>
        </Card>
      </div>

      {/* Stats Summary */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
        <Card className="border-border/50">
          <CardContent className="py-4 text-center">
            <p className="text-2xl font-bold text-foreground">{stats.totalPages}</p>
            <p className="text-xs text-muted-foreground">Pages Visited</p>
          </CardContent>
        </Card>
        <Card className="border-border/50">
          <CardContent className="py-4 text-center">
            <p className="text-2xl font-bold text-foreground">{stats.totalActions}</p>
            <p className="text-xs text-muted-foreground">Actions Performed</p>
          </CardContent>
        </Card>
        <Card className="border-border/50">
          <CardContent className="py-4 text-center">
            <p className="text-2xl font-bold text-red-500">{stats.criticalFindings}</p>
            <p className="text-xs text-muted-foreground">Critical Issues</p>
          </CardContent>
        </Card>
        <Card className="border-border/50">
          <CardContent className="py-4 text-center">
            <p className="text-2xl font-bold text-amber-500">{stats.highFindings}</p>
            <p className="text-xs text-muted-foreground">High Priority</p>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
