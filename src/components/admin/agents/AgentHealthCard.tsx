import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Activity, Clock, CheckCircle2, AlertTriangle, TrendingUp, TrendingDown } from 'lucide-react';

interface HealthMetric {
  agent_id: string;
  metric_type: string;
  metric_value: number;
  measured_at: string;
}

interface AgentHealthCardProps {
  agentId: string;
  agentName: string;
  metrics: HealthMetric[];
  successRate: number;
  totalActions: number;
  lastActivity?: string;
}

export function AgentHealthCard({
  agentId,
  agentName,
  metrics,
  successRate,
  totalActions,
  lastActivity
}: AgentHealthCardProps) {
  // Filter metrics for this agent
  const agentMetrics = metrics.filter(m => m.agent_id === agentId);
  
  // Calculate average response time
  const responseTimeMetrics = agentMetrics.filter(m => m.metric_type === 'response_time');
  const avgResponseTime = responseTimeMetrics.length > 0
    ? responseTimeMetrics.reduce((acc, m) => acc + m.metric_value, 0) / responseTimeMetrics.length
    : 0;

  // Calculate error rate from recent metrics
  const errorMetrics = agentMetrics.filter(m => m.metric_type === 'error_rate');
  const errorRate = errorMetrics.length > 0 
    ? errorMetrics[0].metric_value 
    : (100 - successRate);

  // Determine health status
  const getHealthStatus = () => {
    if (successRate >= 95 && avgResponseTime < 2000) {
      return { status: 'Excellent', color: 'bg-green-500/20 text-green-400', icon: CheckCircle2 };
    } else if (successRate >= 80 && avgResponseTime < 5000) {
      return { status: 'Good', color: 'bg-blue-500/20 text-blue-400', icon: Activity };
    } else if (successRate >= 60) {
      return { status: 'Fair', color: 'bg-yellow-500/20 text-yellow-400', icon: AlertTriangle };
    } else {
      return { status: 'Poor', color: 'bg-red-500/20 text-red-400', icon: AlertTriangle };
    }
  };

  const health = getHealthStatus();
  const StatusIcon = health.icon;

  // Trend calculation (compare last 5 to previous 5)
  const recentMetrics = responseTimeMetrics.slice(0, 5);
  const olderMetrics = responseTimeMetrics.slice(5, 10);
  
  const recentAvg = recentMetrics.length > 0 
    ? recentMetrics.reduce((acc, m) => acc + m.metric_value, 0) / recentMetrics.length 
    : 0;
  const olderAvg = olderMetrics.length > 0 
    ? olderMetrics.reduce((acc, m) => acc + m.metric_value, 0) / olderMetrics.length 
    : recentAvg;
  
  const trendImproving = recentAvg < olderAvg;

  return (
    <Card>
      <CardHeader className="pb-2">
        <div className="flex items-center justify-between">
          <CardTitle className="text-lg capitalize">{agentName}</CardTitle>
          <Badge className={health.color}>
            <StatusIcon className="w-3 h-3 mr-1" />
            {health.status}
          </Badge>
        </div>
      </CardHeader>
      <CardContent>
        <div className="grid grid-cols-2 gap-4">
          {/* Success Rate */}
          <div className="space-y-1">
            <div className="flex items-center gap-1 text-sm text-muted-foreground">
              <CheckCircle2 className="w-3 h-3" />
              Success Rate
            </div>
            <p className="text-xl font-bold">{successRate.toFixed(1)}%</p>
          </div>

          {/* Response Time */}
          <div className="space-y-1">
            <div className="flex items-center gap-1 text-sm text-muted-foreground">
              <Clock className="w-3 h-3" />
              Avg Response
            </div>
            <div className="flex items-center gap-1">
              <p className="text-xl font-bold">{avgResponseTime.toFixed(0)}ms</p>
              {olderMetrics.length > 0 && (
                trendImproving 
                  ? <TrendingDown className="w-4 h-4 text-green-500" />
                  : <TrendingUp className="w-4 h-4 text-red-500" />
              )}
            </div>
          </div>

          {/* Total Actions */}
          <div className="space-y-1">
            <div className="flex items-center gap-1 text-sm text-muted-foreground">
              <Activity className="w-3 h-3" />
              Total Actions
            </div>
            <p className="text-xl font-bold">{totalActions.toLocaleString()}</p>
          </div>

          {/* Error Rate */}
          <div className="space-y-1">
            <div className="flex items-center gap-1 text-sm text-muted-foreground">
              <AlertTriangle className="w-3 h-3" />
              Error Rate
            </div>
            <p className="text-xl font-bold">{errorRate.toFixed(1)}%</p>
          </div>
        </div>

        {lastActivity && (
          <p className="text-xs text-muted-foreground mt-4">
            Last activity: {new Date(lastActivity).toLocaleString()}
          </p>
        )}
      </CardContent>
    </Card>
  );
}
