import { useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { 
  Gauge, Zap, Eye, MousePointer, Clock, Server, 
  AlertTriangle, CheckCircle, ChevronRight, Copy, 
  RefreshCw, X, TrendingUp, Code
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Progress } from "@/components/ui/progress";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";

interface PerformanceMetric {
  name: string;
  value: number;
  rating: 'good' | 'needs-improvement' | 'poor';
  description: string;
  recommendation?: string;
}

interface CodeChange {
  file: string;
  before: string;
  after: string;
  description: string;
}

interface PerformanceReport {
  score: number;
  metrics: PerformanceMetric[];
  issues: string[];
  optimizations: string[];
  codeChanges?: CodeChange[];
}

interface PerformanceAnalyzerProps {
  html?: string;
  css?: string;
  js?: string;
  onApplyOptimization?: (changes: CodeChange[]) => void;
  onClose?: () => void;
}

const metricIcons: Record<string, React.ReactNode> = {
  'LCP': <Eye className="h-4 w-4" />,
  'FID': <MousePointer className="h-4 w-4" />,
  'INP': <MousePointer className="h-4 w-4" />,
  'CLS': <TrendingUp className="h-4 w-4" />,
  'TTFB': <Server className="h-4 w-4" />,
  'FCP': <Clock className="h-4 w-4" />,
};

const ratingColors: Record<string, string> = {
  'good': 'text-green-500 bg-green-500/10',
  'needs-improvement': 'text-yellow-500 bg-yellow-500/10',
  'poor': 'text-red-500 bg-red-500/10',
};

export function PerformanceAnalyzer({ 
  html, 
  css, 
  js, 
  onApplyOptimization,
  onClose 
}: PerformanceAnalyzerProps) {
  const [report, setReport] = useState<PerformanceReport | null>(null);
  const [loading, setLoading] = useState(false);
  const [action, setAction] = useState<'analyze' | 'optimize'>('analyze');

  const analyze = async () => {
    if (!html) {
      toast.error("No HTML content to analyze");
      return;
    }

    setLoading(true);
    try {
      const { data, error } = await supabase.functions.invoke('perf-analyzer', {
        body: { html, css, js, action }
      });

      if (error) throw error;
      setReport(data.report);
      toast.success("Performance analysis complete");
    } catch (error) {
      console.error('Performance analysis error:', error);
      toast.error("Failed to analyze performance");
    } finally {
      setLoading(false);
    }
  };

  const copyRecommendation = (text: string) => {
    navigator.clipboard.writeText(text);
    toast.success("Copied to clipboard");
  };

  const getScoreColor = (score: number) => {
    if (score >= 90) return 'text-green-500';
    if (score >= 50) return 'text-yellow-500';
    return 'text-red-500';
  };

  const getScoreLabel = (score: number) => {
    if (score >= 90) return 'Excellent';
    if (score >= 70) return 'Good';
    if (score >= 50) return 'Needs Work';
    return 'Poor';
  };

  return (
    <Card className="w-full max-w-2xl bg-background/95 backdrop-blur border-border shadow-xl">
      <CardHeader className="flex flex-row items-center justify-between pb-2">
        <CardTitle className="flex items-center gap-2 text-lg">
          <Gauge className="h-5 w-5 text-primary" />
          Performance Analyzer
        </CardTitle>
        {onClose && (
          <Button variant="ghost" size="icon" onClick={onClose}>
            <X className="h-4 w-4" />
          </Button>
        )}
      </CardHeader>

      <CardContent className="space-y-4">
        {!report ? (
          <div className="space-y-4">
            <p className="text-sm text-muted-foreground">
              Analyze your code for Core Web Vitals and performance optimization opportunities.
            </p>
            
            <div className="flex gap-2">
              <Button
                variant={action === 'analyze' ? 'default' : 'outline'}
                size="sm"
                onClick={() => setAction('analyze')}
              >
                Analyze Only
              </Button>
              <Button
                variant={action === 'optimize' ? 'default' : 'outline'}
                size="sm"
                onClick={() => setAction('optimize')}
              >
                Analyze & Suggest Fixes
              </Button>
            </div>

            <Button 
              onClick={analyze} 
              disabled={loading || !html}
              className="w-full"
            >
              {loading ? (
                <>
                  <RefreshCw className="h-4 w-4 mr-2 animate-spin" />
                  Analyzing...
                </>
              ) : (
                <>
                  <Zap className="h-4 w-4 mr-2" />
                  Run Performance Analysis
                </>
              )}
            </Button>
          </div>
        ) : (
          <Tabs defaultValue="overview" className="w-full">
            <TabsList className="grid w-full grid-cols-4">
              <TabsTrigger value="overview">Overview</TabsTrigger>
              <TabsTrigger value="metrics">Metrics</TabsTrigger>
              <TabsTrigger value="issues">Issues</TabsTrigger>
              {report.codeChanges && <TabsTrigger value="fixes">Fixes</TabsTrigger>}
            </TabsList>

            <TabsContent value="overview" className="space-y-4 mt-4">
              <div className="text-center py-4">
                <div className={`text-6xl font-bold ${getScoreColor(report.score)}`}>
                  {report.score}
                </div>
                <div className="text-muted-foreground mt-1">
                  {getScoreLabel(report.score)}
                </div>
                <Progress 
                  value={report.score} 
                  className="mt-4 h-2"
                />
              </div>

              <div className="grid grid-cols-3 gap-2 text-center">
                {report.metrics.slice(0, 3).map((metric) => (
                  <div key={metric.name} className="p-2 rounded-lg bg-muted/50">
                    <div className={`text-sm font-medium ${ratingColors[metric.rating].split(' ')[0]}`}>
                      {metric.name}
                    </div>
                    <div className="text-xs text-muted-foreground">
                      {metric.rating}
                    </div>
                  </div>
                ))}
              </div>

              <ScrollArea className="h-32">
                <div className="space-y-2">
                  <h4 className="text-sm font-medium">Quick Optimizations</h4>
                  {report.optimizations.slice(0, 3).map((opt, i) => (
                    <div key={i} className="flex items-start gap-2 text-xs">
                      <ChevronRight className="h-3 w-3 mt-0.5 text-primary shrink-0" />
                      <span className="text-muted-foreground">{opt}</span>
                    </div>
                  ))}
                </div>
              </ScrollArea>

              <Button 
                variant="outline" 
                size="sm" 
                className="w-full"
                onClick={() => setReport(null)}
              >
                <RefreshCw className="h-3 w-3 mr-2" />
                Run New Analysis
              </Button>
            </TabsContent>

            <TabsContent value="metrics" className="mt-4">
              <ScrollArea className="h-64">
                <div className="space-y-3">
                  {report.metrics.map((metric) => (
                    <motion.div
                      key={metric.name}
                      initial={{ opacity: 0, x: -10 }}
                      animate={{ opacity: 1, x: 0 }}
                      className="p-3 rounded-lg border bg-card"
                    >
                      <div className="flex items-center justify-between mb-2">
                        <div className="flex items-center gap-2">
                          {metricIcons[metric.name] || <Gauge className="h-4 w-4" />}
                          <span className="font-medium">{metric.name}</span>
                        </div>
                        <Badge className={ratingColors[metric.rating]}>
                          {metric.rating}
                        </Badge>
                      </div>
                      <p className="text-xs text-muted-foreground mb-1">
                        {metric.description}
                      </p>
                      {metric.recommendation && (
                        <div className="flex items-start gap-1 mt-2 p-2 rounded bg-muted/50">
                          <Zap className="h-3 w-3 text-primary shrink-0 mt-0.5" />
                          <span className="text-xs">{metric.recommendation}</span>
                        </div>
                      )}
                    </motion.div>
                  ))}
                </div>
              </ScrollArea>
            </TabsContent>

            <TabsContent value="issues" className="mt-4">
              <ScrollArea className="h-64">
                <div className="space-y-2">
                  {report.issues.map((issue, i) => (
                    <div 
                      key={i}
                      className="flex items-start gap-2 p-2 rounded-lg bg-destructive/10"
                    >
                      <AlertTriangle className="h-4 w-4 text-destructive shrink-0 mt-0.5" />
                      <span className="text-sm">{issue}</span>
                    </div>
                  ))}
                  
                  <div className="pt-4">
                    <h4 className="text-sm font-medium mb-2">Recommendations</h4>
                    {report.optimizations.map((opt, i) => (
                      <div 
                        key={i}
                        className="flex items-start gap-2 p-2 rounded-lg bg-primary/10 mb-2"
                      >
                        <CheckCircle className="h-4 w-4 text-primary shrink-0 mt-0.5" />
                        <span className="text-sm flex-1">{opt}</span>
                        <Button 
                          variant="ghost" 
                          size="icon"
                          className="h-6 w-6"
                          onClick={() => copyRecommendation(opt)}
                        >
                          <Copy className="h-3 w-3" />
                        </Button>
                      </div>
                    ))}
                  </div>
                </div>
              </ScrollArea>
            </TabsContent>

            {report.codeChanges && (
              <TabsContent value="fixes" className="mt-4">
                <ScrollArea className="h-64">
                  <div className="space-y-4">
                    {report.codeChanges.map((change, i) => (
                      <div key={i} className="p-3 rounded-lg border bg-card">
                        <div className="flex items-center justify-between mb-2">
                          <Badge variant="outline">{change.file.toUpperCase()}</Badge>
                          <Button 
                            variant="ghost" 
                            size="sm"
                            onClick={() => copyRecommendation(change.after)}
                          >
                            <Copy className="h-3 w-3 mr-1" />
                            Copy Fix
                          </Button>
                        </div>
                        <p className="text-xs text-muted-foreground mb-2">
                          {change.description}
                        </p>
                        <div className="grid grid-cols-2 gap-2">
                          <div className="p-2 rounded bg-destructive/10">
                            <div className="text-[10px] text-destructive mb-1">Before</div>
                            <pre className="text-[10px] overflow-x-auto">
                              <code>{change.before.slice(0, 200)}</code>
                            </pre>
                          </div>
                          <div className="p-2 rounded bg-primary/10">
                            <div className="text-[10px] text-primary mb-1">After</div>
                            <pre className="text-[10px] overflow-x-auto">
                              <code>{change.after.slice(0, 200)}</code>
                            </pre>
                          </div>
                        </div>
                      </div>
                    ))}
                    
                    {onApplyOptimization && report.codeChanges.length > 0 && (
                      <Button 
                        className="w-full"
                        onClick={() => onApplyOptimization(report.codeChanges!)}
                      >
                        <Code className="h-4 w-4 mr-2" />
                        Apply All Fixes
                      </Button>
                    )}
                  </div>
                </ScrollArea>
              </TabsContent>
            )}
          </Tabs>
        )}
      </CardContent>
    </Card>
  );
}
