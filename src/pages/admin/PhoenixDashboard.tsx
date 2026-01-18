import { useEffect } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { usePhoenix } from '@/hooks/usePhoenix';
import { Flame, FileText, Loader2 } from 'lucide-react';

export default function PhoenixDashboard() {
  const { loading, evolution, content, fetchEvolution, fetchContent } = usePhoenix();

  useEffect(() => { fetchEvolution(); fetchContent(); }, [fetchEvolution, fetchContent]);

  return (
    <div className="min-h-screen bg-background p-6">
      <div className="max-w-7xl mx-auto space-y-6">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-3xl font-bold flex items-center gap-3"><Flame className="w-8 h-8 text-orange-500" />Phoenix - Content Strategist</h1>
            <p className="text-muted-foreground mt-1">"Rising from the blank page to create content that captivates."</p>
          </div>
          {evolution && <Badge variant="outline" className="text-lg px-4 py-2">Stage {evolution.stage}: {evolution.stage_name}</Badge>}
        </div>
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
          <Card><CardHeader className="pb-2"><CardTitle className="text-sm">Content Pieces</CardTitle></CardHeader><CardContent><p className="text-2xl font-bold">{content.length}</p></CardContent></Card>
          <Card><CardHeader className="pb-2"><CardTitle className="text-sm">Total Actions</CardTitle></CardHeader><CardContent><p className="text-2xl font-bold">{evolution?.total_actions || 0}</p></CardContent></Card>
          <Card><CardHeader className="pb-2"><CardTitle className="text-sm">Success Rate</CardTitle></CardHeader><CardContent><p className="text-2xl font-bold">{((evolution?.success_rate || 0) * 100).toFixed(1)}%</p></CardContent></Card>
          <Card><CardHeader className="pb-2"><CardTitle className="text-sm">Status</CardTitle></CardHeader><CardContent><Badge className="bg-green-500">Active</Badge></CardContent></Card>
        </div>
        <Card>
          <CardHeader><CardTitle className="flex items-center gap-2"><FileText className="w-5 h-5" /> Recent Content</CardTitle></CardHeader>
          <CardContent>{loading ? <div className="flex justify-center py-8"><Loader2 className="w-6 h-6 animate-spin" /></div> : content.length === 0 ? <p className="text-muted-foreground text-center py-8">No content yet</p> : <div className="space-y-2">{content.slice(0, 5).map(c => (<div key={c.id} className="flex items-center justify-between p-3 bg-muted rounded-lg"><div><p className="font-medium">{c.title}</p><p className="text-sm text-muted-foreground">{c.content_type}</p></div><Badge>{c.status}</Badge></div>))}</div>}</CardContent>
        </Card>
      </div>
    </div>
  );
}
