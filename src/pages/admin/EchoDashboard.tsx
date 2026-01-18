import { useEffect } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { useEcho } from '@/hooks/useEcho';
import { Heart, Users, AlertTriangle, Loader2 } from 'lucide-react';

export default function EchoDashboard() {
  const { loading, evolution, userHealth, churnPredictions, fetchEvolution, fetchUserHealth, fetchChurnPredictions } = useEcho();

  useEffect(() => { fetchEvolution(); fetchUserHealth(); fetchChurnPredictions(); }, [fetchEvolution, fetchUserHealth, fetchChurnPredictions]);

  return (
    <div className="min-h-screen bg-background p-6">
      <div className="max-w-7xl mx-auto space-y-6">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-3xl font-bold flex items-center gap-3"><Heart className="w-8 h-8 text-pink-500" />Echo - User Success Advocate</h1>
            <p className="text-muted-foreground mt-1">"The proactive friend who reaches out before you ask."</p>
          </div>
          {evolution && <Badge variant="outline" className="text-lg px-4 py-2">Stage {evolution.stage}: {evolution.stage_name}</Badge>}
        </div>
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
          <Card><CardHeader className="pb-2"><CardTitle className="text-sm">Users Tracked</CardTitle></CardHeader><CardContent><p className="text-2xl font-bold">{userHealth.length}</p></CardContent></Card>
          <Card><CardHeader className="pb-2"><CardTitle className="text-sm">Churn Risks</CardTitle></CardHeader><CardContent><p className="text-2xl font-bold text-red-500">{churnPredictions.length}</p></CardContent></Card>
          <Card><CardHeader className="pb-2"><CardTitle className="text-sm">Success Rate</CardTitle></CardHeader><CardContent><p className="text-2xl font-bold">{((evolution?.success_rate || 0) * 100).toFixed(1)}%</p></CardContent></Card>
          <Card><CardHeader className="pb-2"><CardTitle className="text-sm">Status</CardTitle></CardHeader><CardContent><Badge className="bg-green-500">Active</Badge></CardContent></Card>
        </div>
        <Card>
          <CardHeader><CardTitle className="flex items-center gap-2"><AlertTriangle className="w-5 h-5" /> At-Risk Users</CardTitle></CardHeader>
          <CardContent>{loading ? <div className="flex justify-center py-8"><Loader2 className="w-6 h-6 animate-spin" /></div> : churnPredictions.length === 0 ? <p className="text-muted-foreground text-center py-8">No at-risk users</p> : <div className="space-y-2">{churnPredictions.slice(0, 5).map(p => (<div key={p.id} className="flex items-center justify-between p-3 bg-muted rounded-lg"><p className="font-medium">{p.user_id.slice(0, 8)}...</p><Badge variant="destructive">{(p.churn_probability * 100).toFixed(0)}% risk</Badge></div>))}</div>}</CardContent>
        </Card>
      </div>
    </div>
  );
}
