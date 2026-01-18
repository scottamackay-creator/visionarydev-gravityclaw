import { useEffect, useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { useTempo, TEMPO_STAGES, TEMPO_PERSONALITY } from '@/hooks/useTempo';
import { AgentPersonalityCard } from '@/components/admin/agents/AgentPersonalityCard';
import { AgentEvolutionProgress } from '@/components/admin/agents/AgentEvolutionProgress';
import { Clock, Play, GitBranch, Timer, Loader2 } from 'lucide-react';
import { supabase } from '@/integrations/supabase/client';

export default function TempoDashboard() {
  const { loading, evolution, workflows, executionLogs, fetchEvolution, fetchWorkflows, fetchExecutionLogs } = useTempo();
  const [collaborations, setCollaborations] = useState<{ agent: string; count: number }[]>([]);
  const [commentary, setCommentary] = useState('');

  useEffect(() => {
    fetchEvolution();
    fetchWorkflows();
    fetchExecutionLogs();
    fetchCollaborations();
  }, [fetchEvolution, fetchWorkflows, fetchExecutionLogs]);

  useEffect(() => {
    const failedExecutions = executionLogs.filter(e => e.status === 'failed').length;
    const successRate = evolution?.success_rate || 0;
    
    if (successRate >= 0.95) {
      setCommentary("Perfect rhythm! Workflows are executing flawlessly. Automation has never been more elegant.");
    } else if (failedExecutions > 3) {
      setCommentary(`${failedExecutions} workflows stumbled. I'm analyzing patterns to prevent future failures.`);
    } else if (workflows.length > 0) {
      setCommentary("The orchestra is playing. Every agent moving in harmony to create seamless experiences.");
    } else {
      setCommentary("Ready to orchestrate complexity into simplicity. Let's compose our first automation.");
    }
  }, [executionLogs, workflows, evolution]);

  const fetchCollaborations = async () => {
    const { data } = await supabase
      .from('agent_collaboration_log')
      .select('to_agent')
      .eq('from_agent', 'tempo')
      .order('created_at', { ascending: false })
      .limit(50);
    
    if (data) {
      const counts: Record<string, number> = {};
      data.forEach(d => { counts[d.to_agent] = (counts[d.to_agent] || 0) + 1; });
      setCollaborations(Object.entries(counts).map(([agent, count]) => ({ agent, count })).slice(0, 4));
    }
  };

  const completedExecutions = executionLogs.filter(e => e.status === 'completed').length;

  return (
    <div className="min-h-screen bg-background p-6">
      <div className="max-w-7xl mx-auto space-y-6">
        {/* Personality Header */}
        <AgentPersonalityCard
          personality={TEMPO_PERSONALITY}
          stage={evolution?.stage || 1}
          stages={TEMPO_STAGES}
          icon={<Clock className="w-6 h-6" />}
          commentary={commentary}
          collaborations={collaborations}
        />

        {/* Evolution Progress */}
        <AgentEvolutionProgress
          currentStage={evolution?.stage || 1}
          totalActions={evolution?.total_actions || 0}
          successRate={evolution?.success_rate || 0}
          stages={TEMPO_STAGES}
        />

        {/* Metrics Grid */}
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
          <Card>
            <CardHeader className="pb-2">
              <CardTitle className="text-sm flex items-center gap-2">
                <GitBranch className="w-4 h-4" /> Workflows
              </CardTitle>
            </CardHeader>
            <CardContent>
              <p className="text-2xl font-bold">{evolution?.workflows_created || workflows.length}</p>
            </CardContent>
          </Card>
          <Card>
            <CardHeader className="pb-2">
              <CardTitle className="text-sm flex items-center gap-2">
                <Play className="w-4 h-4" /> Automations Run
              </CardTitle>
            </CardHeader>
            <CardContent>
              <p className="text-2xl font-bold">{evolution?.automations_run || executionLogs.length}</p>
            </CardContent>
          </Card>
          <Card>
            <CardHeader className="pb-2">
              <CardTitle className="text-sm flex items-center gap-2">
                <Timer className="w-4 h-4" /> Time Saved
              </CardTitle>
            </CardHeader>
            <CardContent>
              <p className="text-2xl font-bold">{(evolution?.time_saved_hours || 0).toFixed(1)}h</p>
            </CardContent>
          </Card>
          <Card>
            <CardHeader className="pb-2">
              <CardTitle className="text-sm">Success Rate</CardTitle>
            </CardHeader>
            <CardContent>
              <p className="text-2xl font-bold">{((evolution?.success_rate || 0) * 100).toFixed(1)}%</p>
            </CardContent>
          </Card>
        </div>

        {/* Recent Executions */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Play className="w-5 h-5" /> Workflow Executions
            </CardTitle>
          </CardHeader>
          <CardContent>
            {loading ? (
              <div className="flex justify-center py-8"><Loader2 className="w-6 h-6 animate-spin" /></div>
            ) : executionLogs.length === 0 ? (
              <p className="text-muted-foreground text-center py-8">The stage is set. Waiting for the first automation to begin.</p>
            ) : (
              <div className="space-y-2">
                {executionLogs.slice(0, 5).map(e => (
                  <div key={e.id} className="flex items-center justify-between p-3 bg-muted rounded-lg">
                    <div>
                      <p className="font-medium">{e.workflow_id.slice(0, 8)}...</p>
                      <p className="text-sm text-muted-foreground">{e.duration_ms ? `${e.duration_ms}ms` : 'Running...'}</p>
                    </div>
                    <Badge variant={e.status === 'completed' ? 'default' : e.status === 'failed' ? 'destructive' : 'secondary'}>
                      {e.status}
                    </Badge>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
