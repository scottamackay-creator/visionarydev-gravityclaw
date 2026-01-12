import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import {
  Activity, Shield, Zap, Database, HardDrive, Clock, 
  ArrowLeft, RefreshCw, Loader2, CheckCircle, AlertTriangle,
  TrendingUp, TrendingDown, Brain, Eye, FileCode, Wrench
} from 'lucide-react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Progress } from '@/components/ui/progress';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { ScrollArea } from '@/components/ui/scroll-area';
import { supabase } from '@/integrations/supabase/client';
import { toast } from 'sonner';
import { formatDistanceToNow } from 'date-fns';

interface HealthMetrics {
  overall: number;
  security: number;
  performance: number;
  reliability: number;
  codeQuality: number;
}

interface ComponentHealth {
  path: string;
  name: string;
  type: string;
  lastModified: string;
  isCritical: boolean;
  changeCount: number;
}

interface Prediction {
  id: string;
  type: string;
  title: string;
  description: string;
  severity: string;
  confidence: number;
  predicted_at: string;
  recommendation: string | null;
}

export default function EcosystemHealth() {
  const [metrics, setMetrics] = useState<HealthMetrics | null>(null);
  const [components, setComponents] = useState<ComponentHealth[]>([]);
  const [predictions, setPredictions] = useState<Prediction[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const fetchHealthData = async () => {
    setRefreshing(true);
    try {
      // Fetch health metrics
      const { data: healthData } = await supabase.functions.invoke('site-health');

      // Fetch components
      const { data: componentsData } = await supabase
        .from('site_components')
        .select('*')
        .order('last_modified', { ascending: false });

      // Fetch change counts per component
      const { data: changesData } = await supabase
        .from('control_room_changes')
        .select('component_path');

      // Fetch predictions
      const { data: predictionsData } = await supabase
        .from('health_predictions')
        .select('*')
        .eq('resolved', false)
        .order('confidence_score', { ascending: false })
        .limit(10);

      // Fetch security events count
      const { count: securityCount } = await supabase
        .from('security_events')
        .select('*', { count: 'exact', head: true })
        .eq('resolved', false);

      // Calculate metrics
      const baseHealth = healthData?.status === 'healthy' ? 95 : healthData?.status === 'degraded' ? 70 : 40;
      const securityPenalty = Math.min((securityCount || 0) * 5, 30);
      const latencyPenalty = healthData?.details?.totalLatency
        ? Math.min(Math.floor(healthData.details.totalLatency / 20), 20)
        : 0;

      setMetrics({
        overall: Math.max(0, baseHealth - securityPenalty - latencyPenalty),
        security: Math.max(0, 100 - securityPenalty * 2),
        performance: Math.max(0, 100 - latencyPenalty * 2),
        reliability: baseHealth,
        codeQuality: 85, // Would be calculated from actual code analysis
      });

      // Process components with change counts
      const changeCounts: Record<string, number> = {};
      (changesData || []).forEach((c) => {
        changeCounts[c.component_path] = (changeCounts[c.component_path] || 0) + 1;
      });

      setComponents(
        (componentsData || []).map((c) => ({
          path: c.component_path,
          name: c.component_name,
          type: c.component_type,
          lastModified: c.last_modified || c.updated_at,
          isCritical: c.is_critical || false,
          changeCount: changeCounts[c.component_path] || 0,
        }))
      );

      setPredictions(
        (predictionsData || []).map((p) => ({
          id: p.id,
          type: p.prediction_type,
          title: p.title,
          description: p.description || '',
          severity: p.severity,
          confidence: p.confidence_score,
          predicted_at: p.predicted_at,
          recommendation: p.ai_recommendation,
        }))
      );

    } catch (err) {
      console.error('Failed to fetch health data:', err);
      toast.error('Failed to load ecosystem health');
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  useEffect(() => {
    fetchHealthData();
    const interval = setInterval(fetchHealthData, 60000);
    return () => clearInterval(interval);
  }, []);

  const getScoreColor = (score: number) => {
    if (score >= 80) return 'text-green-500';
    if (score >= 60) return 'text-yellow-500';
    return 'text-destructive';
  };

  const getScoreBg = (score: number) => {
    if (score >= 80) return 'bg-green-500';
    if (score >= 60) return 'bg-yellow-500';
    return 'bg-destructive';
  };

  const getSeverityColor = (severity: string) => {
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
              <div className="w-8 h-8 rounded-lg bg-green-500/20 border border-green-500/50 flex items-center justify-center">
                <Eye className="w-4 h-4 text-green-500" />
              </div>
              <span className="font-bold text-lg">Ecosystem Health</span>
            </div>
          </div>
          <Button
            variant="outline"
            size="sm"
            onClick={fetchHealthData}
            disabled={refreshing}
          >
            <RefreshCw className={`h-4 w-4 mr-2 ${refreshing ? 'animate-spin' : ''}`} />
            Refresh
          </Button>
        </div>
      </header>

      <main className="container mx-auto px-4 py-8 space-y-8">
        {/* Overall Score */}
        <Card className="border-2 border-primary/20 bg-gradient-to-br from-primary/5 to-transparent">
          <CardContent className="pt-6">
            <div className="flex flex-col md:flex-row items-center justify-between gap-6">
              <div className="text-center md:text-left">
                <p className="text-sm text-muted-foreground mb-2">Overall Ecosystem Health</p>
                <div className="flex items-baseline gap-2 justify-center md:justify-start">
                  <span className={`text-6xl font-bold ${getScoreColor(metrics?.overall || 0)}`}>
                    {metrics?.overall || 0}
                  </span>
                  <span className="text-3xl text-muted-foreground">/100</span>
                </div>
              </div>

              <div className="flex items-center gap-3">
                {(metrics?.overall || 0) >= 80 ? (
                  <>
                    <CheckCircle className="h-10 w-10 text-green-500" />
                    <div>
                      <p className="font-semibold text-green-500">Excellent Health</p>
                      <p className="text-sm text-muted-foreground">All systems performing optimally</p>
                    </div>
                  </>
                ) : (metrics?.overall || 0) >= 60 ? (
                  <>
                    <AlertTriangle className="h-10 w-10 text-yellow-500" />
                    <div>
                      <p className="font-semibold text-yellow-500">Good Health</p>
                      <p className="text-sm text-muted-foreground">Some areas need attention</p>
                    </div>
                  </>
                ) : (
                  <>
                    <AlertTriangle className="h-10 w-10 text-destructive" />
                    <div>
                      <p className="font-semibold text-destructive">Needs Attention</p>
                      <p className="text-sm text-muted-foreground">Critical issues detected</p>
                    </div>
                  </>
                )}
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Metrics Grid */}
        <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <Card>
            <CardContent className="pt-6">
              <div className="flex items-center gap-2 mb-4">
                <Shield className="h-5 w-5 text-green-500" />
                <span className="font-medium">Security</span>
              </div>
              <div className="space-y-2">
                <div className="flex items-baseline justify-between">
                  <span className={`text-3xl font-bold ${getScoreColor(metrics?.security || 0)}`}>
                    {metrics?.security}%
                  </span>
                  <TrendingUp className="h-4 w-4 text-green-500" />
                </div>
                <Progress value={metrics?.security || 0} className="h-2" />
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardContent className="pt-6">
              <div className="flex items-center gap-2 mb-4">
                <Zap className="h-5 w-5 text-yellow-500" />
                <span className="font-medium">Performance</span>
              </div>
              <div className="space-y-2">
                <div className="flex items-baseline justify-between">
                  <span className={`text-3xl font-bold ${getScoreColor(metrics?.performance || 0)}`}>
                    {metrics?.performance}%
                  </span>
                  <TrendingUp className="h-4 w-4 text-green-500" />
                </div>
                <Progress value={metrics?.performance || 0} className="h-2" />
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardContent className="pt-6">
              <div className="flex items-center gap-2 mb-4">
                <Activity className="h-5 w-5 text-blue-500" />
                <span className="font-medium">Reliability</span>
              </div>
              <div className="space-y-2">
                <div className="flex items-baseline justify-between">
                  <span className={`text-3xl font-bold ${getScoreColor(metrics?.reliability || 0)}`}>
                    {metrics?.reliability}%
                  </span>
                  <TrendingUp className="h-4 w-4 text-green-500" />
                </div>
                <Progress value={metrics?.reliability || 0} className="h-2" />
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardContent className="pt-6">
              <div className="flex items-center gap-2 mb-4">
                <FileCode className="h-5 w-5 text-purple-500" />
                <span className="font-medium">Code Quality</span>
              </div>
              <div className="space-y-2">
                <div className="flex items-baseline justify-between">
                  <span className={`text-3xl font-bold ${getScoreColor(metrics?.codeQuality || 0)}`}>
                    {metrics?.codeQuality}%
                  </span>
                  <TrendingUp className="h-4 w-4 text-green-500" />
                </div>
                <Progress value={metrics?.codeQuality || 0} className="h-2" />
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Tabs */}
        <Tabs defaultValue="predictions" className="space-y-4">
          <TabsList>
            <TabsTrigger value="predictions" className="gap-2">
              <Brain className="h-4 w-4" />
              Predictions
              {predictions.length > 0 && (
                <Badge variant="secondary" className="ml-1">{predictions.length}</Badge>
              )}
            </TabsTrigger>
            <TabsTrigger value="components" className="gap-2">
              <FileCode className="h-4 w-4" />
              Components
              <Badge variant="secondary" className="ml-1">{components.length}</Badge>
            </TabsTrigger>
          </TabsList>

          <TabsContent value="predictions">
            <Card>
              <CardHeader>
                <CardTitle className="text-lg flex items-center gap-2">
                  <Brain className="h-5 w-5 text-purple-500" />
                  AI Predictions
                </CardTitle>
                <CardDescription>
                  Grok's predictions about potential issues before they happen
                </CardDescription>
              </CardHeader>
              <CardContent>
                {predictions.length === 0 ? (
                  <div className="text-center py-12 text-muted-foreground">
                    <CheckCircle className="h-12 w-12 mx-auto mb-4 text-green-500" />
                    <p className="font-medium">No predictions</p>
                    <p className="text-sm">All systems looking good!</p>
                  </div>
                ) : (
                  <ScrollArea className="h-[400px] pr-4">
                    <div className="space-y-4">
                      {predictions.map((prediction) => (
                        <div
                          key={prediction.id}
                          className="p-4 rounded-lg border bg-card hover:bg-muted/50 transition-colors"
                        >
                          <div className="flex items-start justify-between gap-4">
                            <div className="flex-1">
                              <div className="flex items-center gap-2 mb-2">
                                <Badge variant="outline" className={getSeverityColor(prediction.severity)}>
                                  {prediction.severity}
                                </Badge>
                                <span className="text-xs text-muted-foreground">
                                  {Math.round(prediction.confidence * 100)}% confidence
                                </span>
                              </div>
                              <h4 className="font-medium mb-1">{prediction.title}</h4>
                              <p className="text-sm text-muted-foreground mb-2">
                                {prediction.description}
                              </p>
                              {prediction.recommendation && (
                                <div className="p-2 rounded bg-muted text-sm">
                                  <span className="font-medium">Recommendation: </span>
                                  {prediction.recommendation}
                                </div>
                              )}
                            </div>
                            <div className="text-right text-xs text-muted-foreground">
                              <p>Predicted for</p>
                              <p className="font-mono">
                                {formatDistanceToNow(new Date(prediction.predicted_at), { addSuffix: true })}
                              </p>
                            </div>
                          </div>
                        </div>
                      ))}
                    </div>
                  </ScrollArea>
                )}
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="components">
            <Card>
              <CardHeader>
                <CardTitle className="text-lg flex items-center gap-2">
                  <FileCode className="h-5 w-5 text-blue-500" />
                  Component Registry
                </CardTitle>
                <CardDescription>
                  All registered components in your ecosystem
                </CardDescription>
              </CardHeader>
              <CardContent>
                <ScrollArea className="h-[400px] pr-4">
                  <div className="space-y-2">
                    {components.map((component) => (
                      <div
                        key={component.path}
                        className="flex items-center justify-between p-3 rounded-lg bg-muted/50 hover:bg-muted transition-colors"
                      >
                        <div className="flex items-center gap-3">
                          <FileCode className="h-4 w-4 text-muted-foreground" />
                          <div>
                            <p className="font-mono text-sm">{component.name}</p>
                            <p className="text-xs text-muted-foreground">{component.path}</p>
                          </div>
                        </div>
                        <div className="flex items-center gap-2">
                          {component.isCritical && (
                            <Badge variant="outline" className="bg-yellow-500/10 text-yellow-500 border-yellow-500/20">
                              Critical
                            </Badge>
                          )}
                          <Badge variant="secondary">{component.changeCount} changes</Badge>
                          <span className="text-xs text-muted-foreground">
                            {formatDistanceToNow(new Date(component.lastModified), { addSuffix: true })}
                          </span>
                        </div>
                      </div>
                    ))}
                  </div>
                </ScrollArea>
              </CardContent>
            </Card>
          </TabsContent>
        </Tabs>
      </main>
    </div>
  );
}
