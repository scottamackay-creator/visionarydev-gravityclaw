import { useEffect } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { useTempo } from '@/hooks/useTempo';
import { Clock, Play, Loader2 } from 'lucide-react';

export default function TempoDashboard() {
  const { loading, evolution, workflows, executionLogs, fetchEvolution, fetchWorkflows, fetchExecutionLogs } = useTempo();

  useEffect(() => { fetchEvolution(); fetchWorkflows(); fetchExecutionLogs(); }, [fetchEvolution, fetchWorkflows, fetchExecutionLogs]);

  return (
    <div className="min-h-screen bg-background p-6">
      <div className="max-w-7xl mx-auto space-y-6">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-3xl font-bold flex items-center gap-3"><Clock className="w-8 h-8 text-purple-500" />Tempo - Automation Orchestrator</h1>
            <p className="text-muted-foreground mt-1">"Master of rhythm and flow."</p>
          </div>
          {evolution && <Badge variant="outline" className="text-lg px-4 py-2">Stage {evolution.stage}: {evolution.stage_name}</Badge>}
        </div>
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
          <Card><CardHeader className="pb-2"><CardTitle className="text-sm">Workflows</CardTitle></CardHeader><CardContent><p className="text-2xl font-bold">{workflows.length}</p></CardContent></Card>
          <Card><CardHeader className="pb-2"><CardTitle className="text-sm">Executions</CardTitle></CardHeader><CardContent><p className="text-2xl font-bold">{executionLogs.length}</p></CardContent></Card>
          <Card><CardHeader className="pb-2"><CardTitle className="text-sm">Success Rate</CardTitle></CardHeader><CardContent><p className="text-2xl font-bold">{((evolution?.success_rate || 0) * 100).toFixed(1)}%</p></CardContent></Card>
          <Card><CardHeader className="pb-2"><CardTitle className="text-sm">Status</CardTitle></CardHeader><CardContent><Badge className="bg-green-500">Active</Badge></CardContent></Card>
        </div>
        <Card>
          <CardHeader><CardTitle className="flex items-center gap-2"><Play className="w-5 h-5" /> Recent Executions</CardTitle></CardHeader>
          <CardContent>{loading ? <div className="flex justify-center py-8"><Loader2 className="w-6 h-6 animate-spin" /></div> : executionLogs.length === 0 ? <p className="text-muted-foreground text-center py-8">No executions yet</p> : <div className="space-y-2">{executionLogs.slice(0, 5).map(e => (<div key={e.id} className="flex items-center justify-between p-3 bg-muted rounded-lg"><p className="font-medium">{e.workflow_id.slice(0, 8)}...</p><Badge variant={e.status === 'completed' ? 'default' : 'destructive'}>{e.status}</Badge></div>))}</div>}</CardContent>
        </Card>
      </div>
    </div>
  );
}
