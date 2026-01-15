import { useState, useEffect } from 'react';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { ScrollArea } from '@/components/ui/scroll-area';
import { 
  Bot, 
  Beaker, 
  History, 
  Award,
  ArrowRight,
  CheckCircle,
  Clock,
  XCircle,
  Loader2,
  Download,
  FileJson
} from 'lucide-react';
import { cn } from '@/lib/utils';
import { useSyntheticLab } from '@/hooks/useSyntheticLab';
import { TestRunConfig } from './TestRunConfig';
import { LiveRunMonitor } from './LiveRunMonitor';
import { TestResults } from './TestResults';
import type { SyntheticTestRun } from '@/hooks/useSyntheticLab';
import { toast } from 'sonner';

interface SyntheticLabProps {
  projectId: string;
  projectTitle?: string;
  isAdmin?: boolean;
}

type View = 'config' | 'running' | 'results';

export function SyntheticLab({ projectId, projectTitle, isAdmin = false }: SyntheticLabProps) {
  const {
    agents,
    loading,
    startTestRun,
    cancelRun,
    getResults,
    getProjectRuns,
    getProjectCertification,
    updateFindingStatus
  } = useSyntheticLab();

  const [view, setView] = useState<View>('config');
  const [currentRunId, setCurrentRunId] = useState<string | null>(null);
  const [runHistory, setRunHistory] = useState<SyntheticTestRun[]>([]);
  const [selectedRun, setSelectedRun] = useState<SyntheticTestRun | null>(null);
  const [resultsData, setResultsData] = useState<any>(null);
  const [certification, setCertification] = useState<any>(null);
  const [isStarting, setIsStarting] = useState(false);

  // Load run history and certification
  useEffect(() => {
    const loadData = async () => {
      const [runs, cert] = await Promise.all([
        getProjectRuns(projectId),
        getProjectCertification(projectId)
      ]);
      setRunHistory(runs);
      setCertification(cert);
    };
    loadData();
  }, [projectId, getProjectRuns, getProjectCertification]);

  const handleStartRun = async (selectedAgents: string[], focusAreas: string[]) => {
    setIsStarting(true);
    const result = await startTestRun(projectId, selectedAgents, focusAreas);
    setIsStarting(false);
    
    if (result?.run_id) {
      setCurrentRunId(result.run_id);
      setView('running');
    }
  };

  const handleCancelRun = async () => {
    if (currentRunId) {
      await cancelRun(currentRunId);
      setView('config');
      setCurrentRunId(null);
    }
  };

  const handleRunComplete = async () => {
    if (currentRunId) {
      const results = await getResults(currentRunId);
      setResultsData(results);
      setSelectedRun(results?.run);
      setView('results');
      
      // Refresh history and certification
      const [runs, cert] = await Promise.all([
        getProjectRuns(projectId),
        getProjectCertification(projectId)
      ]);
      setRunHistory(runs);
      setCertification(cert);
    }
  };

  const viewHistoricRun = async (run: SyntheticTestRun) => {
    setSelectedRun(run);
    const results = await getResults(run.id);
    setResultsData(results);
    setView('results');
  };

  const getStatusIcon = (status: SyntheticTestRun['status']) => {
    switch (status) {
      case 'completed': return <CheckCircle className="w-4 h-4 text-green-500" />;
      case 'running': return <Loader2 className="w-4 h-4 text-blue-500 animate-spin" />;
      case 'failed': return <XCircle className="w-4 h-4 text-red-500" />;
      case 'cancelled': return <XCircle className="w-4 h-4 text-muted-foreground" />;
      default: return <Clock className="w-4 h-4 text-muted-foreground" />;
    }
  };

  const exportResults = (format: 'json' | 'csv') => {
    if (!resultsData) return;
    
    if (format === 'json') {
      const blob = new Blob([JSON.stringify(resultsData, null, 2)], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `synthetic-test-${selectedRun?.id || 'results'}.json`;
      a.click();
      URL.revokeObjectURL(url);
      toast.success('Results exported as JSON');
    } else {
      // Simple CSV export of findings
      const findings = resultsData.findings || [];
      const headers = ['ID', 'Severity', 'Title', 'Description', 'Status'];
      const rows = findings.map((f: any) => [f.id, f.severity, f.title, f.description, f.status]);
      const csv = [headers, ...rows].map(r => r.join(',')).join('\n');
      const blob = new Blob([csv], { type: 'text/csv' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `synthetic-findings-${selectedRun?.id || 'results'}.csv`;
      a.click();
      URL.revokeObjectURL(url);
      toast.success('Findings exported as CSV');
    }
  };

  if (loading) {
    return (
      <Card className="border-border/50">
        <CardContent className="py-12 text-center">
          <Loader2 className="w-8 h-8 animate-spin mx-auto text-primary mb-4" />
          <p className="text-muted-foreground">Loading Synthetic Lab...</p>
        </CardContent>
      </Card>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-3">
          <div className="p-2 rounded-lg bg-primary/10">
            <Beaker className="w-6 h-6 text-primary" />
          </div>
          <div>
            <h1 className="text-2xl font-bold text-foreground">Synthetic Lab</h1>
            <p className="text-sm text-muted-foreground">
              AI-powered testing for {projectTitle || 'your project'}
            </p>
          </div>
        </div>
        
        {/* Certification Badge and Export */}
        <div className="flex items-center gap-3">
          {resultsData && (
            <div className="flex gap-2">
              <Button
                variant="outline"
                size="sm"
                onClick={() => exportResults('json')}
                className="gap-1.5"
              >
                <FileJson className="w-4 h-4" />
                Export JSON
              </Button>
              <Button
                variant="outline"
                size="sm"
                onClick={() => exportResults('csv')}
                className="gap-1.5"
              >
                <Download className="w-4 h-4" />
                Export CSV
              </Button>
            </div>
          )}
          {certification?.passed && (
            <Badge className="bg-green-500/10 text-green-500 border-green-500/30 gap-1 py-1.5 px-3">
              <Award className="w-4 h-4" />
              Launch Ready
            </Badge>
          )}
        </div>
      </div>

      {/* Main Content */}
      <Tabs defaultValue="test" className="space-y-6">
        <TabsList>
          <TabsTrigger value="test" className="gap-2">
            <Bot className="w-4 h-4" />
            Test
          </TabsTrigger>
          <TabsTrigger value="history" className="gap-2">
            <History className="w-4 h-4" />
            History ({runHistory.length})
          </TabsTrigger>
        </TabsList>

        <TabsContent value="test">
          {view === 'config' && (
            <TestRunConfig 
              agents={agents}
              onStartRun={handleStartRun}
              loading={isStarting}
            />
          )}

          {view === 'running' && currentRunId && (
            <LiveRunMonitor
              runId={currentRunId}
              onCancel={handleCancelRun}
              onComplete={handleRunComplete}
            />
          )}

          {view === 'results' && selectedRun && resultsData && (
            <TestResults
              run={selectedRun}
              findings={resultsData.findings || []}
              sessions={resultsData.sessions || []}
              onRunAgain={() => {
                setView('config');
                setCurrentRunId(null);
                setSelectedRun(null);
                setResultsData(null);
              }}
              onUpdateFinding={updateFindingStatus}
            />
          )}
        </TabsContent>

        <TabsContent value="history">
          <Card className="border-border/50">
            <CardHeader>
              <CardTitle>Test Run History</CardTitle>
              <CardDescription>
                View results from previous synthetic test runs
              </CardDescription>
            </CardHeader>
            <CardContent>
              {runHistory.length === 0 ? (
                <div className="text-center py-12 text-muted-foreground">
                  <Bot className="w-12 h-12 mx-auto mb-4 opacity-50" />
                  <p>No test runs yet</p>
                  <p className="text-sm">Start your first synthetic test to see results here</p>
                </div>
              ) : (
                <ScrollArea className="h-[400px]">
                  <div className="space-y-2">
                    {runHistory.map(run => (
                      <div
                        key={run.id}
                        className="flex items-center justify-between p-4 rounded-lg bg-muted/30 border border-border/50 hover:bg-muted/50 cursor-pointer transition-colors"
                        onClick={() => viewHistoricRun(run)}
                      >
                        <div className="flex items-center gap-3">
                          {getStatusIcon(run.status)}
                          <div>
                            <p className="font-medium text-sm">
                              {run.agents.length} agent{run.agents.length !== 1 ? 's' : ''} deployed
                            </p>
                            <p className="text-xs text-muted-foreground">
                              {new Date(run.created_at).toLocaleString()}
                            </p>
                          </div>
                        </div>
                        <div className="flex items-center gap-3">
                          {run.summary?.score !== undefined && (
                            <Badge 
                              variant="outline"
                              className={cn(
                                run.summary.score >= 70 ? 'border-green-500/50 text-green-500' :
                                run.summary.score >= 50 ? 'border-amber-500/50 text-amber-500' :
                                'border-red-500/50 text-red-500'
                              )}
                            >
                              Score: {run.summary.score}
                            </Badge>
                          )}
                          <ArrowRight className="w-4 h-4 text-muted-foreground" />
                        </div>
                      </div>
                    ))}
                  </div>
                </ScrollArea>
              )}
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  );
}
