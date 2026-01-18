import { useEffect, useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { useSage, SAGE_STAGES, SAGE_PERSONALITY } from '@/hooks/useSage';
import { AgentPersonalityCard } from '@/components/admin/agents/AgentPersonalityCard';
import { AgentEvolutionProgress } from '@/components/admin/agents/AgentEvolutionProgress';
import { BookOpen, HelpCircle, FileText, Search, Loader2 } from 'lucide-react';
import { supabase } from '@/integrations/supabase/client';

export default function SageDashboard() {
  const { loading, evolution, articles, queries, fetchEvolution, fetchArticles, fetchQueries } = useSage();
  const [collaborations, setCollaborations] = useState<{ agent: string; count: number }[]>([]);
  const [commentary, setCommentary] = useState('');

  useEffect(() => {
    fetchEvolution();
    fetchArticles();
    fetchQueries();
    fetchCollaborations();
  }, [fetchEvolution, fetchArticles, fetchQueries]);

  useEffect(() => {
    const unanswered = queries.filter(q => !q.was_answered).length;
    const answerRate = queries.length > 0 ? (queries.filter(q => q.was_answered).length / queries.length) * 100 : 0;
    
    if (unanswered === 0 && queries.length > 0) {
      setCommentary("Every question has found its answer. Knowledge flows freely to those who seek it.");
    } else if (unanswered > 5) {
      setCommentary(`I sense ${unanswered} knowledge gaps waiting to be filled. Time to create more helpful content.`);
    } else if (unanswered > 0) {
      setCommentary("A few questions remain unanswered. I'm working to bridge these knowledge gaps.");
    } else {
      setCommentary("Ready to transform complex problems into simple solutions. Every question is a gift.");
    }
  }, [queries]);

  const fetchCollaborations = async () => {
    const { data } = await supabase
      .from('agent_collaboration_log')
      .select('to_agent')
      .eq('from_agent', 'sage')
      .order('created_at', { ascending: false })
      .limit(50);
    
    if (data) {
      const counts: Record<string, number> = {};
      data.forEach(d => { counts[d.to_agent] = (counts[d.to_agent] || 0) + 1; });
      setCollaborations(Object.entries(counts).map(([agent, count]) => ({ agent, count })).slice(0, 4));
    }
  };

  const answeredQueries = queries.filter(q => q.was_answered).length;

  return (
    <div className="min-h-screen bg-background p-6">
      <div className="max-w-7xl mx-auto space-y-6">
        {/* Personality Header */}
        <AgentPersonalityCard
          personality={SAGE_PERSONALITY}
          stage={evolution?.stage || 1}
          stages={SAGE_STAGES}
          icon={<BookOpen className="w-6 h-6" />}
          commentary={commentary}
          collaborations={collaborations}
        />

        {/* Evolution Progress */}
        <AgentEvolutionProgress
          currentStage={evolution?.stage || 1}
          totalActions={evolution?.total_actions || 0}
          successRate={evolution?.success_rate || 0}
          stages={SAGE_STAGES}
        />

        {/* Metrics Grid */}
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
          <Card>
            <CardHeader className="pb-2">
              <CardTitle className="text-sm flex items-center gap-2">
                <FileText className="w-4 h-4" /> Articles Published
              </CardTitle>
            </CardHeader>
            <CardContent>
              <p className="text-2xl font-bold">{evolution?.articles_published || articles.length}</p>
            </CardContent>
          </Card>
          <Card>
            <CardHeader className="pb-2">
              <CardTitle className="text-sm flex items-center gap-2">
                <Search className="w-4 h-4" /> Queries Answered
              </CardTitle>
            </CardHeader>
            <CardContent>
              <p className="text-2xl font-bold">{answeredQueries}</p>
            </CardContent>
          </Card>
          <Card>
            <CardHeader className="pb-2">
              <CardTitle className="text-sm flex items-center gap-2">
                <HelpCircle className="w-4 h-4" /> Pending
              </CardTitle>
            </CardHeader>
            <CardContent>
              <p className="text-2xl font-bold text-amber-500">{queries.length - answeredQueries}</p>
            </CardContent>
          </Card>
          <Card>
            <CardHeader className="pb-2">
              <CardTitle className="text-sm">Helpfulness</CardTitle>
            </CardHeader>
            <CardContent>
              <p className="text-2xl font-bold">{((evolution?.avg_helpfulness_score || 0) * 100).toFixed(0)}%</p>
            </CardContent>
          </Card>
        </div>

        {/* Recent Queries */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <HelpCircle className="w-5 h-5" /> Recent Knowledge Requests
            </CardTitle>
          </CardHeader>
          <CardContent>
            {loading ? (
              <div className="flex justify-center py-8"><Loader2 className="w-6 h-6 animate-spin" /></div>
            ) : queries.length === 0 ? (
              <p className="text-muted-foreground text-center py-8">Awaiting the first question. Wisdom begins with curiosity.</p>
            ) : (
              <div className="space-y-2">
                {queries.slice(0, 5).map(q => (
                  <div key={q.id} className="flex items-center justify-between p-3 bg-muted rounded-lg">
                    <p className="font-medium truncate max-w-md">{q.query}</p>
                    <Badge variant={q.was_answered ? 'default' : 'secondary'}>
                      {q.was_answered ? '✓ Answered' : 'Pending'}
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
