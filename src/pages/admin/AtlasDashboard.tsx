import { useEffect } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { useAtlas } from '@/hooks/useAtlas';
import { Database, Zap, Loader2 } from 'lucide-react';

export default function AtlasDashboard() {
  const { loading, evolution, optimizations, schemaReviews, fetchEvolution, fetchOptimizations, fetchSchemaReviews } = useAtlas();

  useEffect(() => { fetchEvolution(); fetchOptimizations(); fetchSchemaReviews(); }, [fetchEvolution, fetchOptimizations, fetchSchemaReviews]);

  return (
    <div className="min-h-screen bg-background p-6">
      <div className="max-w-7xl mx-auto space-y-6">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-3xl font-bold flex items-center gap-3"><Database className="w-8 h-8 text-indigo-500" />Atlas - Infrastructure Architect</h1>
            <p className="text-muted-foreground mt-1">"Every millisecond matters."</p>
          </div>
          {evolution && <Badge variant="outline" className="text-lg px-4 py-2">Stage {evolution.stage}: {evolution.stage_name}</Badge>}
        </div>
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
          <Card><CardHeader className="pb-2"><CardTitle className="text-sm">Optimizations</CardTitle></CardHeader><CardContent><p className="text-2xl font-bold">{optimizations.length}</p></CardContent></Card>
          <Card><CardHeader className="pb-2"><CardTitle className="text-sm">Schema Reviews</CardTitle></CardHeader><CardContent><p className="text-2xl font-bold">{schemaReviews.length}</p></CardContent></Card>
          <Card><CardHeader className="pb-2"><CardTitle className="text-sm">Success Rate</CardTitle></CardHeader><CardContent><p className="text-2xl font-bold">{((evolution?.success_rate || 0) * 100).toFixed(1)}%</p></CardContent></Card>
          <Card><CardHeader className="pb-2"><CardTitle className="text-sm">Status</CardTitle></CardHeader><CardContent><Badge className="bg-green-500">Active</Badge></CardContent></Card>
        </div>
        <Card>
          <CardHeader><CardTitle className="flex items-center gap-2"><Zap className="w-5 h-5" /> Recent Optimizations</CardTitle></CardHeader>
          <CardContent>{loading ? <div className="flex justify-center py-8"><Loader2 className="w-6 h-6 animate-spin" /></div> : optimizations.length === 0 ? <p className="text-muted-foreground text-center py-8">No optimizations yet</p> : <div className="space-y-2">{optimizations.slice(0, 5).map(o => (<div key={o.id} className="flex items-center justify-between p-3 bg-muted rounded-lg"><div><p className="font-medium">{o.description}</p><p className="text-sm text-muted-foreground">{o.target_table || 'General'}</p></div><Badge>{o.status}</Badge></div>))}</div>}</CardContent>
        </Card>
      </div>
    </div>
  );
}
