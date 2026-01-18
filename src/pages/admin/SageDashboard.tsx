import { useEffect } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { useSage } from '@/hooks/useSage';
import { BookOpen, HelpCircle, Loader2 } from 'lucide-react';

export default function SageDashboard() {
  const { loading, evolution, articles, queries, fetchEvolution, fetchArticles, fetchQueries } = useSage();

  useEffect(() => {
    fetchEvolution();
    fetchArticles();
    fetchQueries();
  }, [fetchEvolution, fetchArticles, fetchQueries]);

  return (
    <div className="min-h-screen bg-background p-6">
      <div className="max-w-7xl mx-auto space-y-6">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-3xl font-bold flex items-center gap-3">
              <BookOpen className="w-8 h-8 text-emerald-500" />
              Sage - Knowledge Curator
            </h1>
            <p className="text-muted-foreground mt-1">"No question goes unanswered, no solution undocumented."</p>
          </div>
          {evolution && <Badge variant="outline" className="text-lg px-4 py-2">Stage {evolution.stage}: {evolution.stage_name}</Badge>}
        </div>

        <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
          <Card><CardHeader className="pb-2"><CardTitle className="text-sm">Articles</CardTitle></CardHeader><CardContent><p className="text-2xl font-bold">{articles.length}</p></CardContent></Card>
          <Card><CardHeader className="pb-2"><CardTitle className="text-sm">Queries Handled</CardTitle></CardHeader><CardContent><p className="text-2xl font-bold">{queries.length}</p></CardContent></Card>
          <Card><CardHeader className="pb-2"><CardTitle className="text-sm">Success Rate</CardTitle></CardHeader><CardContent><p className="text-2xl font-bold">{((evolution?.success_rate || 0) * 100).toFixed(1)}%</p></CardContent></Card>
          <Card><CardHeader className="pb-2"><CardTitle className="text-sm">Status</CardTitle></CardHeader><CardContent><Badge className="bg-green-500">Active</Badge></CardContent></Card>
        </div>

        <Card>
          <CardHeader><CardTitle className="flex items-center gap-2"><HelpCircle className="w-5 h-5" /> Recent Queries</CardTitle></CardHeader>
          <CardContent>
            {loading ? <div className="flex justify-center py-8"><Loader2 className="w-6 h-6 animate-spin" /></div> : queries.length === 0 ? <p className="text-muted-foreground text-center py-8">No queries yet</p> : (
              <div className="space-y-2">{queries.slice(0, 5).map(q => (
                <div key={q.id} className="flex items-center justify-between p-3 bg-muted rounded-lg">
                  <p className="font-medium truncate max-w-md">{q.query}</p>
                  <Badge variant={q.was_answered ? 'default' : 'destructive'}>{q.was_answered ? 'Answered' : 'Pending'}</Badge>
                </div>
              ))}</div>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
