import { useEffect } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { useLumen } from '@/hooks/useLumen';
import { Sun, Eye, Loader2 } from 'lucide-react';

export default function LumenDashboard() {
  const { loading, evolution, audits, issues, fetchEvolution, fetchAudits, fetchIssues } = useLumen();

  useEffect(() => { fetchEvolution(); fetchAudits(); fetchIssues(); }, [fetchEvolution, fetchAudits, fetchIssues]);

  return (
    <div className="min-h-screen bg-background p-6">
      <div className="max-w-7xl mx-auto space-y-6">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-3xl font-bold flex items-center gap-3"><Sun className="w-8 h-8 text-yellow-500" />Lumen - Accessibility Champion</h1>
            <p className="text-muted-foreground mt-1">"Bringing light to all users."</p>
          </div>
          {evolution && <Badge variant="outline" className="text-lg px-4 py-2">Stage {evolution.stage}: {evolution.stage_name}</Badge>}
        </div>
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
          <Card><CardHeader className="pb-2"><CardTitle className="text-sm">Audits</CardTitle></CardHeader><CardContent><p className="text-2xl font-bold">{audits.length}</p></CardContent></Card>
          <Card><CardHeader className="pb-2"><CardTitle className="text-sm">Issues Found</CardTitle></CardHeader><CardContent><p className="text-2xl font-bold text-amber-500">{issues.length}</p></CardContent></Card>
          <Card><CardHeader className="pb-2"><CardTitle className="text-sm">Success Rate</CardTitle></CardHeader><CardContent><p className="text-2xl font-bold">{((evolution?.success_rate || 0) * 100).toFixed(1)}%</p></CardContent></Card>
          <Card><CardHeader className="pb-2"><CardTitle className="text-sm">Status</CardTitle></CardHeader><CardContent><Badge className="bg-green-500">Active</Badge></CardContent></Card>
        </div>
        <Card>
          <CardHeader><CardTitle className="flex items-center gap-2"><Eye className="w-5 h-5" /> Recent Audits</CardTitle></CardHeader>
          <CardContent>{loading ? <div className="flex justify-center py-8"><Loader2 className="w-6 h-6 animate-spin" /></div> : audits.length === 0 ? <p className="text-muted-foreground text-center py-8">No audits yet</p> : <div className="space-y-2">{audits.slice(0, 5).map(a => (<div key={a.id} className="flex items-center justify-between p-3 bg-muted rounded-lg"><div><p className="font-medium">{a.page_url}</p><p className="text-sm text-muted-foreground">WCAG {a.wcag_level}</p></div><Badge>{a.overall_score}%</Badge></div>))}</div>}</CardContent>
        </Card>
      </div>
    </div>
  );
}
