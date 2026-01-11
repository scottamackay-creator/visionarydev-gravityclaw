import { useState } from "react";
import { motion } from "framer-motion";
import { 
  Accessibility, CheckCircle, AlertTriangle, XCircle,
  RefreshCw, Copy, X, Shield, Eye, Keyboard, Type
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Progress } from "@/components/ui/progress";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";

interface WCAGIssue {
  level: 'A' | 'AA' | 'AAA';
  criterion: string;
  issue: string;
  element?: string;
  fix: string;
  fixCode?: string;
}

interface WCAGReport {
  score: number;
  level: 'A' | 'AA' | 'AAA' | 'Non-compliant';
  issues: WCAGIssue[];
  passes: string[];
  autoFixes?: { before: string; after: string; description: string }[];
}

interface WCAGAnalyzerProps {
  html?: string;
  css?: string;
  onApplyFixes?: (fixes: { before: string; after: string }[]) => void;
  onClose?: () => void;
}

const levelColors: Record<string, string> = {
  'A': 'bg-red-500/10 text-red-500 border-red-500/20',
  'AA': 'bg-yellow-500/10 text-yellow-500 border-yellow-500/20',
  'AAA': 'bg-blue-500/10 text-blue-500 border-blue-500/20',
};

const complianceLevelColors: Record<string, string> = {
  'AAA': 'text-green-500',
  'AA': 'text-blue-500',
  'A': 'text-yellow-500',
  'Non-compliant': 'text-red-500',
};

export function WCAGAnalyzer({ html, css, onApplyFixes, onClose }: WCAGAnalyzerProps) {
  const [report, setReport] = useState<WCAGReport | null>(null);
  const [loading, setLoading] = useState(false);
  const [action, setAction] = useState<'check' | 'fix'>('check');

  const analyze = async () => {
    if (!html) {
      toast.error("No HTML content to analyze");
      return;
    }

    setLoading(true);
    try {
      const { data, error } = await supabase.functions.invoke('wcag-analyzer', {
        body: { html, css, action }
      });

      if (error) throw error;
      setReport(data.report);
      toast.success("WCAG analysis complete");
    } catch (error) {
      console.error('WCAG analysis error:', error);
      toast.error("Failed to analyze accessibility");
    } finally {
      setLoading(false);
    }
  };

  const copyFix = (text: string) => {
    navigator.clipboard.writeText(text);
    toast.success("Copied to clipboard");
  };

  const getScoreColor = (score: number) => {
    if (score >= 90) return 'text-green-500';
    if (score >= 70) return 'text-yellow-500';
    if (score >= 50) return 'text-orange-500';
    return 'text-red-500';
  };

  const issuesByLevel = report?.issues.reduce((acc, issue) => {
    acc[issue.level] = (acc[issue.level] || 0) + 1;
    return acc;
  }, {} as Record<string, number>) || {};

  return (
    <Card className="w-full max-w-2xl bg-background/95 backdrop-blur border-border shadow-xl">
      <CardHeader className="flex flex-row items-center justify-between pb-2">
        <CardTitle className="flex items-center gap-2 text-lg">
          <Accessibility className="h-5 w-5 text-primary" />
          WCAG Accessibility Checker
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
              Check your code against WCAG 2.1 accessibility guidelines (Level A, AA, AAA).
            </p>

            <div className="grid grid-cols-3 gap-2 text-center">
              <div className="p-3 rounded-lg bg-red-500/10 border border-red-500/20">
                <Shield className="h-5 w-5 mx-auto mb-1 text-red-500" />
                <div className="text-xs font-medium text-red-500">Level A</div>
                <div className="text-[10px] text-muted-foreground">Must have</div>
              </div>
              <div className="p-3 rounded-lg bg-yellow-500/10 border border-yellow-500/20">
                <Eye className="h-5 w-5 mx-auto mb-1 text-yellow-500" />
                <div className="text-xs font-medium text-yellow-500">Level AA</div>
                <div className="text-[10px] text-muted-foreground">Should have</div>
              </div>
              <div className="p-3 rounded-lg bg-blue-500/10 border border-blue-500/20">
                <Keyboard className="h-5 w-5 mx-auto mb-1 text-blue-500" />
                <div className="text-xs font-medium text-blue-500">Level AAA</div>
                <div className="text-[10px] text-muted-foreground">Nice to have</div>
              </div>
            </div>

            <div className="flex gap-2">
              <Button
                variant={action === 'check' ? 'default' : 'outline'}
                size="sm"
                onClick={() => setAction('check')}
              >
                Check Only
              </Button>
              <Button
                variant={action === 'fix' ? 'default' : 'outline'}
                size="sm"
                onClick={() => setAction('fix')}
              >
                Check & Auto-fix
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
                  <Accessibility className="h-4 w-4 mr-2" />
                  Run WCAG Check
                </>
              )}
            </Button>
          </div>
        ) : (
          <Tabs defaultValue="overview" className="w-full">
            <TabsList className="grid w-full grid-cols-3">
              <TabsTrigger value="overview">Overview</TabsTrigger>
              <TabsTrigger value="issues">
                Issues ({report.issues.length})
              </TabsTrigger>
              <TabsTrigger value="passes">Passes</TabsTrigger>
            </TabsList>

            <TabsContent value="overview" className="space-y-4 mt-4">
              <div className="text-center py-4">
                <div className={`text-5xl font-bold ${getScoreColor(report.score)}`}>
                  {report.score}
                </div>
                <div className="text-muted-foreground mt-1 text-sm">
                  Accessibility Score
                </div>
                <div className={`text-lg font-medium mt-2 ${complianceLevelColors[report.level]}`}>
                  {report.level === 'Non-compliant' ? 'Non-compliant' : `Level ${report.level} Compliant`}
                </div>
                <Progress value={report.score} className="mt-4 h-2" />
              </div>

              <div className="grid grid-cols-3 gap-2 text-center">
                <div className="p-2 rounded-lg bg-red-500/10">
                  <div className="text-lg font-bold text-red-500">{issuesByLevel['A'] || 0}</div>
                  <div className="text-[10px] text-muted-foreground">Level A Issues</div>
                </div>
                <div className="p-2 rounded-lg bg-yellow-500/10">
                  <div className="text-lg font-bold text-yellow-500">{issuesByLevel['AA'] || 0}</div>
                  <div className="text-[10px] text-muted-foreground">Level AA Issues</div>
                </div>
                <div className="p-2 rounded-lg bg-blue-500/10">
                  <div className="text-lg font-bold text-blue-500">{issuesByLevel['AAA'] || 0}</div>
                  <div className="text-[10px] text-muted-foreground">Level AAA Issues</div>
                </div>
              </div>

              {report.autoFixes && report.autoFixes.length > 0 && onApplyFixes && (
                <Button 
                  className="w-full"
                  onClick={() => onApplyFixes(report.autoFixes!)}
                >
                  <CheckCircle className="h-4 w-4 mr-2" />
                  Apply {report.autoFixes.length} Auto-fixes
                </Button>
              )}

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

            <TabsContent value="issues" className="mt-4">
              <ScrollArea className="h-64">
                <div className="space-y-3">
                  {report.issues.length === 0 ? (
                    <div className="text-center py-8 text-muted-foreground">
                      <CheckCircle className="h-8 w-8 mx-auto mb-2 text-green-500" />
                      No accessibility issues found!
                    </div>
                  ) : (
                    report.issues.map((issue, i) => (
                      <motion.div
                        key={i}
                        initial={{ opacity: 0, y: 10 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{ delay: i * 0.05 }}
                        className="p-3 rounded-lg border bg-card"
                      >
                        <div className="flex items-start justify-between gap-2 mb-2">
                          <div className="flex items-center gap-2">
                            <Badge className={levelColors[issue.level]} variant="outline">
                              {issue.level}
                            </Badge>
                            <span className="text-xs font-mono text-muted-foreground">
                              {issue.criterion}
                            </span>
                          </div>
                          {issue.level === 'A' ? (
                            <XCircle className="h-4 w-4 text-red-500 shrink-0" />
                          ) : (
                            <AlertTriangle className="h-4 w-4 text-yellow-500 shrink-0" />
                          )}
                        </div>
                        
                        <p className="text-sm mb-2">{issue.issue}</p>
                        
                        {issue.element && (
                          <div className="text-[10px] font-mono p-1.5 rounded bg-muted/50 mb-2 overflow-x-auto">
                            {issue.element}
                          </div>
                        )}
                        
                        <div className="flex items-start gap-2 p-2 rounded bg-primary/5">
                          <Type className="h-3 w-3 text-primary shrink-0 mt-0.5" />
                          <span className="text-xs flex-1">{issue.fix}</span>
                          {issue.fixCode && (
                            <Button 
                              variant="ghost" 
                              size="icon"
                              className="h-5 w-5"
                              onClick={() => copyFix(issue.fixCode!)}
                            >
                              <Copy className="h-3 w-3" />
                            </Button>
                          )}
                        </div>
                      </motion.div>
                    ))
                  )}
                </div>
              </ScrollArea>
            </TabsContent>

            <TabsContent value="passes" className="mt-4">
              <ScrollArea className="h-64">
                <div className="space-y-2">
                  {report.passes.map((pass, i) => (
                    <motion.div
                      key={i}
                      initial={{ opacity: 0, x: -10 }}
                      animate={{ opacity: 1, x: 0 }}
                      transition={{ delay: i * 0.05 }}
                      className="flex items-center gap-2 p-2 rounded-lg bg-green-500/5"
                    >
                      <CheckCircle className="h-4 w-4 text-green-500 shrink-0" />
                      <span className="text-sm">{pass}</span>
                    </motion.div>
                  ))}
                </div>
              </ScrollArea>
            </TabsContent>
          </Tabs>
        )}
      </CardContent>
    </Card>
  );
}
