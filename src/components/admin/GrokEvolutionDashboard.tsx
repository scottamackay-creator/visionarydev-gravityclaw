import { useState, useEffect } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Progress } from '@/components/ui/progress';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { useGrokEvolution } from '@/hooks/useGrokEvolution';
import { 
  Brain, 
  Zap, 
  TrendingUp, 
  History, 
  RefreshCw,
  CheckCircle,
  XCircle,
  Clock,
  Sparkles,
  Activity
} from 'lucide-react';
import { useToast } from '@/hooks/use-toast';

export function GrokEvolutionDashboard() {
  const { triggerEvolution, getEvolutionStatus, getEvolutionHistory, isEvolving } = useGrokEvolution();
  const { toast } = useToast();
  const [status, setStatus] = useState<any>(null);
  const [history, setHistory] = useState<any[]>([]);
  const [refreshing, setRefreshing] = useState(false);

  const loadData = async () => {
    setRefreshing(true);
    try {
      const [statusData, historyData] = await Promise.all([
        getEvolutionStatus(),
        getEvolutionHistory(20),
      ]);
      setStatus(statusData);
      setHistory(historyData || []);
    } catch (error) {
      console.error('Failed to load evolution data:', error);
    } finally {
      setRefreshing(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  const handleTriggerEvolution = async () => {
    try {
      const result = await triggerEvolution();
      toast({
        title: 'Evolution Triggered',
        description: `${result?.patternsPromoted || 0} patterns promoted`,
      });
      loadData();
    } catch (error) {
      toast({
        title: 'Evolution Failed',
        description: 'Check logs for details',
        variant: 'destructive',
      });
    }
  };

  const stats = status?.stats || {};

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-3">
          <div className="p-2 rounded-lg bg-primary/10">
            <Brain className="h-6 w-6 text-primary" />
          </div>
          <div>
            <h2 className="text-2xl font-bold">Evolution Dashboard</h2>
            <p className="text-muted-foreground">Monitor Grok's self-improvement process</p>
          </div>
        </div>
        <div className="flex gap-2">
          <Button variant="outline" size="sm" onClick={loadData} disabled={refreshing}>
            <RefreshCw className={`h-4 w-4 mr-2 ${refreshing ? 'animate-spin' : ''}`} />
            Refresh
          </Button>
          <Button onClick={handleTriggerEvolution} disabled={isEvolving}>
            <Zap className="h-4 w-4 mr-2" />
            Trigger Evolution
          </Button>
        </div>
      </div>

      {/* Stats Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        <Card>
          <CardContent className="pt-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-muted-foreground">Current Version</p>
                <p className="text-2xl font-bold">{stats.current_version || 'v1.0'}</p>
              </div>
              <Sparkles className="h-8 w-8 text-primary opacity-50" />
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="pt-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-muted-foreground">Promoted Patterns</p>
                <p className="text-2xl font-bold">{stats.promoted_patterns || 0}</p>
              </div>
              <TrendingUp className="h-8 w-8 text-green-500 opacity-50" />
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="pt-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-muted-foreground">Memory Entries</p>
                <p className="text-2xl font-bold">{stats.memory_entries || 0}</p>
              </div>
              <Brain className="h-8 w-8 text-blue-500 opacity-50" />
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="pt-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-muted-foreground">Evolution Count</p>
                <p className="text-2xl font-bold">{stats.evolution_count || 0}</p>
              </div>
              <Activity className="h-8 w-8 text-orange-500 opacity-50" />
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Main Content */}
      <Tabs defaultValue="history" className="space-y-4">
        <TabsList>
          <TabsTrigger value="history">
            <History className="h-4 w-4 mr-2" />
            Evolution History
          </TabsTrigger>
          <TabsTrigger value="patterns">
            <TrendingUp className="h-4 w-4 mr-2" />
            Pattern Success
          </TabsTrigger>
          <TabsTrigger value="health">
            <Activity className="h-4 w-4 mr-2" />
            System Health
          </TabsTrigger>
        </TabsList>

        <TabsContent value="history">
          <Card>
            <CardHeader>
              <CardTitle>Recent Evolutions</CardTitle>
            </CardHeader>
            <CardContent>
              <ScrollArea className="h-[400px]">
                <div className="space-y-4">
                  {history.length === 0 ? (
                    <p className="text-center text-muted-foreground py-8">
                      No evolution history yet. Trigger an evolution to start!
                    </p>
                  ) : (
                    history.map((evolution, i) => (
                      <div
                        key={evolution.id || i}
                        className="flex items-start gap-4 p-4 rounded-lg border bg-card"
                      >
                        <div className={`p-2 rounded-full ${
                          evolution.trigger === 'manual' ? 'bg-primary/10' : 'bg-blue-500/10'
                        }`}>
                          {evolution.trigger === 'manual' ? (
                            <Zap className="h-4 w-4 text-primary" />
                          ) : (
                            <Clock className="h-4 w-4 text-blue-500" />
                          )}
                        </div>
                        <div className="flex-1 min-w-0">
                          <div className="flex items-center gap-2 mb-1">
                            <span className="font-medium">{evolution.version_tag || 'Evolution'}</span>
                            <Badge variant="outline" className="text-xs">
                              {evolution.evolution_type}
                            </Badge>
                          </div>
                          <div className="flex items-center gap-4 text-sm text-muted-foreground">
                            <span className="flex items-center gap-1">
                              <CheckCircle className="h-3 w-3 text-green-500" />
                              {evolution.patterns_promoted || 0} promoted
                            </span>
                            <span className="flex items-center gap-1">
                              <XCircle className="h-3 w-3 text-red-500" />
                              {evolution.patterns_deprecated || 0} deprecated
                            </span>
                          </div>
                          <p className="text-xs text-muted-foreground mt-1">
                            {new Date(evolution.created_at).toLocaleString()}
                          </p>
                        </div>
                      </div>
                    ))
                  )}
                </div>
              </ScrollArea>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="patterns">
          <Card>
            <CardHeader>
              <CardTitle>Top Performing Patterns</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                {(stats.top_patterns || []).map((pattern: any, i: number) => (
                  <div key={i} className="space-y-2">
                    <div className="flex items-center justify-between">
                      <span className="text-sm font-medium">{pattern.pattern_name || pattern.pattern_category}</span>
                      <span className="text-sm text-muted-foreground">
                        {Math.round((pattern.success_rate || 0) * 100)}%
                      </span>
                    </div>
                    <Progress value={(pattern.success_rate || 0) * 100} className="h-2" />
                    <div className="flex gap-2">
                      <Badge variant="secondary" className="text-xs">
                        {pattern.total_uses || 0} uses
                      </Badge>
                      {pattern.is_promoted && (
                        <Badge className="text-xs bg-green-500">Promoted</Badge>
                      )}
                    </div>
                  </div>
                ))}
                {(!stats.top_patterns || stats.top_patterns.length === 0) && (
                  <p className="text-center text-muted-foreground py-8">
                    No pattern data available yet.
                  </p>
                )}
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="health">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <Card>
              <CardHeader>
                <CardTitle className="text-lg">Memory Categories</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="space-y-2">
                  {Object.entries(stats.memory_by_category || {}).map(([category, count]) => (
                    <div key={category} className="flex items-center justify-between py-2 border-b last:border-0">
                      <span className="text-sm capitalize">{category}</span>
                      <Badge variant="outline">{count as number}</Badge>
                    </div>
                  ))}
                  {Object.keys(stats.memory_by_category || {}).length === 0 && (
                    <p className="text-muted-foreground text-sm">No memory data</p>
                  )}
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle className="text-lg">Learning Signals</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="space-y-4">
                  <div className="flex items-center justify-between">
                    <span className="text-sm">Total Signals</span>
                    <span className="font-bold">{stats.learning_signals || 0}</span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-sm">Positive Outcomes</span>
                    <span className="font-bold text-green-500">{stats.positive_outcomes || 0}</span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-sm">Last Learning</span>
                    <span className="text-sm text-muted-foreground">
                      {stats.last_learning ? new Date(stats.last_learning).toLocaleDateString() : 'N/A'}
                    </span>
                  </div>
                </div>
              </CardContent>
            </Card>
          </div>
        </TabsContent>
      </Tabs>
    </div>
  );
}
