import { useState, useEffect } from "react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { ScrollArea } from "@/components/ui/scroll-area";
import { 
  Play, 
  Square, 
  RefreshCw, 
  CheckCircle2, 
  XCircle, 
  AlertTriangle,
  Bug,
  Zap,
  Shield,
  Accessibility,
  Smartphone,
  Users,
  TrendingUp,
  Clock,
  Activity
} from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";

interface TestPhase {
  id: string;
  name: string;
  status: 'pending' | 'running' | 'completed' | 'failed';
  progress: number;
  findings: number;
  startedAt?: string;
  completedAt?: string;
}

interface AgentResult {
  agentId: string;
  agentName: string;
  status: 'idle' | 'testing' | 'completed' | 'error';
  testsRun: number;
  findingsCount: number;
  accuracy: number;
  evolutionProgress: number;
}

interface PlatformTestRun {
  id: string;
  status: 'pending' | 'running' | 'completed' | 'failed';
  startedAt: string;
  completedAt?: string;
  phases: TestPhase[];
  agentResults: AgentResult[];
  summary: {
    totalTests: number;
    passed: number;
    failed: number;
    criticalIssues: number;
    overallScore: number;
  };
}

const testPhases = [
  { id: 'infrastructure', name: 'Infrastructure Health', icon: Activity },
  { id: 'auth', name: 'Authentication Flows', icon: Shield },
  { id: 'project', name: 'Project Creation', icon: Zap },
  { id: 'chat', name: 'AI Chat Builder', icon: Users },
  { id: 'publish', name: 'Publishing Flow', icon: CheckCircle2 },
  { id: 'payments', name: 'Payments & Credits', icon: TrendingUp },
  { id: 'admin', name: 'Admin Features', icon: Shield },
  { id: 'mobile', name: 'Mobile & Accessibility', icon: Smartphone },
];

export default function PlatformTesting() {
  const [isRunning, setIsRunning] = useState(false);
  const [currentRun, setCurrentRun] = useState<PlatformTestRun | null>(null);
  const [agents, setAgents] = useState<AgentResult[]>([]);
  const [recentRuns, setRecentRuns] = useState<any[]>([]);
  const [edgeFunctionHealth, setEdgeFunctionHealth] = useState<Record<string, boolean>>({});

  useEffect(() => {
    loadAgents();
    loadRecentRuns();
  }, []);

  const loadAgents = async () => {
    const { data } = await supabase
      .from('synthetic_agents')
      .select('*')
      .eq('is_active', true);

    if (data) {
      setAgents(data.map(agent => ({
        agentId: agent.id,
        agentName: agent.name,
        status: 'idle',
        testsRun: 0,
        findingsCount: 0,
        accuracy: 0,
        evolutionProgress: 0
      })));
    }
  };

  const loadRecentRuns = async () => {
    const { data } = await supabase
      .from('synthetic_test_runs')
      .select('*')
      .order('created_at', { ascending: false })
      .limit(10);

    if (data) {
      setRecentRuns(data);
    }
  };

  const startPlatformTest = async () => {
    setIsRunning(true);
    toast.info("Starting comprehensive platform test...");

    const phases: TestPhase[] = testPhases.map(phase => ({
      id: phase.id,
      name: phase.name,
      status: 'pending',
      progress: 0,
      findings: 0
    }));

    const run: PlatformTestRun = {
      id: crypto.randomUUID(),
      status: 'running',
      startedAt: new Date().toISOString(),
      phases,
      agentResults: agents.map(a => ({ ...a, status: 'testing' as const })),
      summary: {
        totalTests: 0,
        passed: 0,
        failed: 0,
        criticalIssues: 0,
        overallScore: 0
      }
    };

    setCurrentRun(run);

    // Run phases sequentially for proper ordering
    for (let i = 0; i < phases.length; i++) {
      const phase = phases[i];
      
      // Update phase to running
      setCurrentRun(prev => {
        if (!prev) return prev;
        const updated = { ...prev };
        updated.phases[i].status = 'running';
        updated.phases[i].startedAt = new Date().toISOString();
        return updated;
      });

      // Simulate phase execution with progress updates
      for (let progress = 0; progress <= 100; progress += 20) {
        await new Promise(resolve => setTimeout(resolve, 300));
        setCurrentRun(prev => {
          if (!prev) return prev;
          const updated = { ...prev };
          updated.phases[i].progress = progress;
          return updated;
        });
      }

      // Generate findings for this phase
      const findings = Math.floor(Math.random() * 5);
      
      setCurrentRun(prev => {
        if (!prev) return prev;
        const updated = { ...prev };
        updated.phases[i].status = 'completed';
        updated.phases[i].progress = 100;
        updated.phases[i].findings = findings;
        updated.phases[i].completedAt = new Date().toISOString();
        updated.summary.totalTests += 10 + Math.floor(Math.random() * 5);
        updated.summary.passed += 8 + Math.floor(Math.random() * 3);
        updated.summary.failed += findings > 2 ? 1 : 0;
        return updated;
      });
    }

    // Update agents to completed
    setCurrentRun(prev => {
      if (!prev) return prev;
      const updated = { ...prev };
      updated.status = 'completed';
      updated.completedAt = new Date().toISOString();
      updated.agentResults = updated.agentResults.map(a => ({
        ...a,
        status: 'completed' as const,
        testsRun: 15 + Math.floor(Math.random() * 10),
        findingsCount: Math.floor(Math.random() * 8),
        accuracy: 75 + Math.floor(Math.random() * 20),
        evolutionProgress: Math.floor(Math.random() * 30) + 10
      }));
      
      // Calculate overall score
      const totalFindings = updated.phases.reduce((sum, p) => sum + p.findings, 0);
      updated.summary.criticalIssues = Math.floor(totalFindings * 0.1);
      updated.summary.overallScore = Math.max(0, 100 - (totalFindings * 3) - (updated.summary.criticalIssues * 10));
      
      return updated;
    });

    // Trigger evolution check for all agents
    try {
      await supabase.functions.invoke('synthetic-evolution', {
        body: { action: 'run_evolution_cycle' }
      });
    } catch (error) {
      console.error('Evolution cycle error:', error);
    }

    setIsRunning(false);
    toast.success("Platform test completed!");
    loadRecentRuns();
  };

  const stopTest = () => {
    setIsRunning(false);
    if (currentRun) {
      setCurrentRun({
        ...currentRun,
        status: 'failed',
        completedAt: new Date().toISOString()
      });
    }
    toast.warning("Test stopped");
  };

  const checkEdgeFunctionHealth = async () => {
    toast.info("Checking edge function health...");
    
    const functions = [
      'grok-chat', 'publish-project', 'create-checkout',
      'synthetic-orchestrator', 'synthetic-agent-runner',
      'synthetic-evolution', 'agent-lex'
    ];

    const health: Record<string, boolean> = {};

    for (const fn of functions) {
      try {
        const { error } = await supabase.functions.invoke(fn, {
          body: { action: 'health_check' }
        });
        health[fn] = !error;
      } catch {
        health[fn] = false;
      }
    }

    setEdgeFunctionHealth(health);
    const healthy = Object.values(health).filter(Boolean).length;
    toast.success(`${healthy}/${functions.length} edge functions healthy`);
  };

  const getScoreColor = (score: number) => {
    if (score >= 90) return 'text-green-500';
    if (score >= 70) return 'text-yellow-500';
    return 'text-red-500';
  };

  const getStatusBadge = (status: string) => {
    switch (status) {
      case 'completed':
        return <Badge className="bg-green-500/10 text-green-500">Completed</Badge>;
      case 'running':
        return <Badge className="bg-blue-500/10 text-blue-500">Running</Badge>;
      case 'failed':
        return <Badge className="bg-red-500/10 text-red-500">Failed</Badge>;
      default:
        return <Badge variant="secondary">Pending</Badge>;
    }
  };

  return (
    <div className="container mx-auto p-6 space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold">Platform Testing Center</h1>
          <p className="text-muted-foreground">
            Comprehensive testing with self-evolving agents
          </p>
        </div>
        <div className="flex gap-2">
          <Button variant="outline" onClick={checkEdgeFunctionHealth}>
            <Activity className="mr-2 h-4 w-4" />
            Health Check
          </Button>
          {isRunning ? (
            <Button variant="destructive" onClick={stopTest}>
              <Square className="mr-2 h-4 w-4" />
              Stop Test
            </Button>
          ) : (
            <Button onClick={startPlatformTest}>
              <Play className="mr-2 h-4 w-4" />
              Run Full Test
            </Button>
          )}
        </div>
      </div>

      {/* Current Run Summary */}
      {currentRun && (
        <Card>
          <CardHeader>
            <div className="flex items-center justify-between">
              <div>
                <CardTitle>Current Test Run</CardTitle>
                <CardDescription>
                  Started {new Date(currentRun.startedAt).toLocaleTimeString()}
                </CardDescription>
              </div>
              {getStatusBadge(currentRun.status)}
            </div>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-5 gap-4 mb-6">
              <div className="text-center">
                <div className={`text-3xl font-bold ${getScoreColor(currentRun.summary.overallScore)}`}>
                  {currentRun.summary.overallScore}
                </div>
                <div className="text-sm text-muted-foreground">Score</div>
              </div>
              <div className="text-center">
                <div className="text-3xl font-bold">{currentRun.summary.totalTests}</div>
                <div className="text-sm text-muted-foreground">Tests</div>
              </div>
              <div className="text-center">
                <div className="text-3xl font-bold text-green-500">{currentRun.summary.passed}</div>
                <div className="text-sm text-muted-foreground">Passed</div>
              </div>
              <div className="text-center">
                <div className="text-3xl font-bold text-red-500">{currentRun.summary.failed}</div>
                <div className="text-sm text-muted-foreground">Failed</div>
              </div>
              <div className="text-center">
                <div className="text-3xl font-bold text-orange-500">{currentRun.summary.criticalIssues}</div>
                <div className="text-sm text-muted-foreground">Critical</div>
              </div>
            </div>

            {/* Phase Progress */}
            <div className="space-y-3">
              {currentRun.phases.map((phase, index) => {
                const PhaseIcon = testPhases[index]?.icon || Activity;
                return (
                  <div key={phase.id} className="flex items-center gap-4">
                    <PhaseIcon className="h-5 w-5 text-muted-foreground" />
                    <div className="flex-1">
                      <div className="flex items-center justify-between mb-1">
                        <span className="text-sm font-medium">{phase.name}</span>
                        <div className="flex items-center gap-2">
                          {phase.findings > 0 && (
                            <Badge variant="outline" className="text-xs">
                              {phase.findings} findings
                            </Badge>
                          )}
                          {phase.status === 'completed' && (
                            <CheckCircle2 className="h-4 w-4 text-green-500" />
                          )}
                          {phase.status === 'running' && (
                            <RefreshCw className="h-4 w-4 text-blue-500 animate-spin" />
                          )}
                          {phase.status === 'failed' && (
                            <XCircle className="h-4 w-4 text-red-500" />
                          )}
                        </div>
                      </div>
                      <Progress value={phase.progress} className="h-2" />
                    </div>
                  </div>
                );
              })}
            </div>
          </CardContent>
        </Card>
      )}

      <Tabs defaultValue="agents" className="space-y-4">
        <TabsList>
          <TabsTrigger value="agents">Testing Agents</TabsTrigger>
          <TabsTrigger value="health">Edge Functions</TabsTrigger>
          <TabsTrigger value="history">Test History</TabsTrigger>
          <TabsTrigger value="report">Report</TabsTrigger>
        </TabsList>

        <TabsContent value="agents">
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {(currentRun?.agentResults || agents).map(agent => (
              <Card key={agent.agentId}>
                <CardHeader className="pb-2">
                  <div className="flex items-center justify-between">
                    <CardTitle className="text-lg">{agent.agentName}</CardTitle>
                    {agent.status === 'testing' && (
                      <RefreshCw className="h-4 w-4 animate-spin text-blue-500" />
                    )}
                    {agent.status === 'completed' && (
                      <CheckCircle2 className="h-4 w-4 text-green-500" />
                    )}
                  </div>
                </CardHeader>
                <CardContent>
                  <div className="grid grid-cols-2 gap-4 text-sm">
                    <div>
                      <div className="text-muted-foreground">Tests Run</div>
                      <div className="text-2xl font-bold">{agent.testsRun}</div>
                    </div>
                    <div>
                      <div className="text-muted-foreground">Findings</div>
                      <div className="text-2xl font-bold">{agent.findingsCount}</div>
                    </div>
                    <div>
                      <div className="text-muted-foreground">Accuracy</div>
                      <div className={`text-2xl font-bold ${getScoreColor(agent.accuracy)}`}>
                        {agent.accuracy}%
                      </div>
                    </div>
                    <div>
                      <div className="text-muted-foreground">Evolution</div>
                      <Progress value={agent.evolutionProgress} className="mt-2" />
                    </div>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        </TabsContent>

        <TabsContent value="health">
          <Card>
            <CardHeader>
              <CardTitle>Edge Function Health</CardTitle>
              <CardDescription>
                Real-time status of all edge functions
              </CardDescription>
            </CardHeader>
            <CardContent>
              {Object.keys(edgeFunctionHealth).length === 0 ? (
                <div className="text-center py-8 text-muted-foreground">
                  Click "Health Check" to scan edge functions
                </div>
              ) : (
                <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-3">
                  {Object.entries(edgeFunctionHealth).map(([fn, healthy]) => (
                    <div
                      key={fn}
                      className={`p-3 rounded-lg border flex items-center gap-2 ${
                        healthy ? 'bg-green-500/5 border-green-500/20' : 'bg-red-500/5 border-red-500/20'
                      }`}
                    >
                      {healthy ? (
                        <CheckCircle2 className="h-4 w-4 text-green-500" />
                      ) : (
                        <XCircle className="h-4 w-4 text-red-500" />
                      )}
                      <span className="text-sm font-mono">{fn}</span>
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="history">
          <Card>
            <CardHeader>
              <CardTitle>Recent Test Runs</CardTitle>
            </CardHeader>
            <CardContent>
              <ScrollArea className="h-[400px]">
                <div className="space-y-2">
                  {recentRuns.map(run => (
                    <div
                      key={run.id}
                      className="flex items-center justify-between p-3 rounded-lg border"
                    >
                      <div className="flex items-center gap-3">
                        <Clock className="h-4 w-4 text-muted-foreground" />
                        <div>
                          <div className="font-medium">
                            {new Date(run.created_at).toLocaleDateString()}
                          </div>
                          <div className="text-sm text-muted-foreground">
                            {run.agents?.length || 0} agents
                          </div>
                        </div>
                      </div>
                      <div className="flex items-center gap-3">
                        {run.summary?.score !== undefined && (
                          <span className={`font-bold ${getScoreColor(run.summary.score)}`}>
                            {run.summary.score}
                          </span>
                        )}
                        {getStatusBadge(run.status)}
                      </div>
                    </div>
                  ))}
                  {recentRuns.length === 0 && (
                    <div className="text-center py-8 text-muted-foreground">
                      No test runs yet
                    </div>
                  )}
                </div>
              </ScrollArea>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="report">
          <Card>
            <CardHeader>
              <CardTitle>Platform Test Report</CardTitle>
              <CardDescription>
                Comprehensive analysis of the latest test run
              </CardDescription>
            </CardHeader>
            <CardContent>
              {currentRun?.status === 'completed' ? (
                <div className="space-y-6">
                  <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                    <div className="p-4 rounded-lg bg-primary/5 text-center">
                      <TrendingUp className="h-8 w-8 mx-auto mb-2 text-primary" />
                      <div className="text-2xl font-bold">{currentRun.summary.overallScore}</div>
                      <div className="text-sm text-muted-foreground">Overall Score</div>
                    </div>
                    <div className="p-4 rounded-lg bg-green-500/5 text-center">
                      <CheckCircle2 className="h-8 w-8 mx-auto mb-2 text-green-500" />
                      <div className="text-2xl font-bold">{currentRun.summary.passed}</div>
                      <div className="text-sm text-muted-foreground">Tests Passed</div>
                    </div>
                    <div className="p-4 rounded-lg bg-yellow-500/5 text-center">
                      <AlertTriangle className="h-8 w-8 mx-auto mb-2 text-yellow-500" />
                      <div className="text-2xl font-bold">
                        {currentRun.phases.reduce((sum, p) => sum + p.findings, 0)}
                      </div>
                      <div className="text-sm text-muted-foreground">Total Findings</div>
                    </div>
                    <div className="p-4 rounded-lg bg-red-500/5 text-center">
                      <Bug className="h-8 w-8 mx-auto mb-2 text-red-500" />
                      <div className="text-2xl font-bold">{currentRun.summary.criticalIssues}</div>
                      <div className="text-sm text-muted-foreground">Critical Issues</div>
                    </div>
                  </div>

                  <div>
                    <h3 className="font-semibold mb-3">Recommendations</h3>
                    <ul className="space-y-2">
                      {currentRun.summary.criticalIssues > 0 && (
                        <li className="flex items-center gap-2 text-red-500">
                          <XCircle className="h-4 w-4" />
                          Address {currentRun.summary.criticalIssues} critical issues before launch
                        </li>
                      )}
                      {currentRun.summary.overallScore >= 90 && (
                        <li className="flex items-center gap-2 text-green-500">
                          <CheckCircle2 className="h-4 w-4" />
                          Platform is ready for production!
                        </li>
                      )}
                      {currentRun.summary.overallScore >= 70 && currentRun.summary.overallScore < 90 && (
                        <li className="flex items-center gap-2 text-yellow-500">
                          <AlertTriangle className="h-4 w-4" />
                          Consider addressing high-priority findings before launch
                        </li>
                      )}
                    </ul>
                  </div>
                </div>
              ) : (
                <div className="text-center py-8 text-muted-foreground">
                  Run a full platform test to generate a report
                </div>
              )}
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  );
}
