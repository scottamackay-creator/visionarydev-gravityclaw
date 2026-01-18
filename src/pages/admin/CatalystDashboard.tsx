import { useEffect } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { useCatalyst } from '@/hooks/useCatalyst';
import { Rocket, FlaskConical, Loader2 } from 'lucide-react';

export default function CatalystDashboard() {
  const { loading, evolution, experiments, insights, fetchEvolution, fetchExperiments, fetchInsights } = useCatalyst();

  useEffect(() => { fetchEvolution(); fetchExperiments(); fetchInsights(); }, [fetchEvolution, fetchExperiments, fetchInsights]);

  return (
    <div className="min-h-screen bg-background p-6">
      <div className="max-w-7xl mx-auto space-y-6">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-3xl font-bold flex items-center gap-3"><Rocket className="w-8 h-8 text-red-500" />Catalyst - Growth Hacker</h1>
            <p className="text-muted-foreground mt-1">"Test, learn, iterate, scale."</p>
          </div>
          {evolution && <Badge variant="outline" className="text-lg px-4 py-2">Stage {evolution.stage}: {evolution.stage_name}</Badge>}
        </div>
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
          <Card><CardHeader className="pb-2"><CardTitle className="text-sm">Experiments</CardTitle></CardHeader><CardContent><p className="text-2xl font-bold">{experiments.length}</p></CardContent></Card>
          <Card><CardHeader className="pb-2"><CardTitle className="text-sm">Insights</CardTitle></CardHeader><CardContent><p className="text-2xl font-bold">{insights.length}</p></CardContent></Card>
          <Card><CardHeader className="pb-2"><CardTitle className="text-sm">Success Rate</CardTitle></CardHeader><CardContent><p className="text-2xl font-bold">{((evolution?.success_rate || 0) * 100).toFixed(1)}%</p></CardContent></Card>
          <Card><CardHeader className="pb-2"><CardTitle className="text-sm">Status</CardTitle></CardHeader><CardContent><Badge className="bg-green-500">Active</Badge></CardContent></Card>
        </div>
        <Card>
          <CardHeader><CardTitle className="flex items-center gap-2"><FlaskConical className="w-5 h-5" /> Active Experiments</CardTitle></CardHeader>
          <CardContent>{loading ? <div className="flex justify-center py-8"><Loader2 className="w-6 h-6 animate-spin" /></div> : experiments.length === 0 ? <p className="text-muted-foreground text-center py-8">No experiments yet</p> : <div className="space-y-2">{experiments.slice(0, 5).map(e => (<div key={e.id} className="flex items-center justify-between p-3 bg-muted rounded-lg"><div><p className="font-medium">{e.name}</p><p className="text-sm text-muted-foreground">{e.hypothesis?.slice(0, 50)}...</p></div><Badge>{e.status}</Badge></div>))}</div>}</CardContent>
        </Card>
      </div>
    </div>
  );
}
