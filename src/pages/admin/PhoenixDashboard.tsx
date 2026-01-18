import { useEffect, useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { usePhoenix, PHOENIX_STAGES, PHOENIX_PERSONALITY } from '@/hooks/usePhoenix';
import { AgentPersonalityCard } from '@/components/admin/agents/AgentPersonalityCard';
import { AgentEvolutionProgress } from '@/components/admin/agents/AgentEvolutionProgress';
import { Flame, FileText, Eye, Search, Loader2 } from 'lucide-react';
import { supabase } from '@/integrations/supabase/client';

export default function PhoenixDashboard() {
  const { loading, evolution, content, fetchEvolution, fetchContent } = usePhoenix();
  const [collaborations, setCollaborations] = useState<{ agent: string; count: number }[]>([]);
  const [commentary, setCommentary] = useState('');

  useEffect(() => {
    fetchEvolution();
    fetchContent();
    fetchCollaborations();
  }, [fetchEvolution, fetchContent]);

  useEffect(() => {
    const published = content.filter(c => c.status === 'published').length;
    const avgSeo = evolution?.avg_seo_score || 0;
    
    if (published > 10 && avgSeo >= 80) {
      setCommentary("Our content is soaring! High SEO scores and strong engagement. The words are resonating.");
    } else if (avgSeo >= 60) {
      setCommentary("Good foundations, but I see opportunities to make our content more discoverable.");
    } else if (published > 0) {
      setCommentary("Rising from the blank page. Each piece of content is a phoenix ready to take flight.");
    } else {
      setCommentary("Ready to transform ideas into captivating content. Let's create something unforgettable.");
    }
  }, [content, evolution]);

  const fetchCollaborations = async () => {
    const { data } = await supabase
      .from('agent_collaboration_log')
      .select('to_agent')
      .eq('from_agent', 'phoenix')
      .order('created_at', { ascending: false })
      .limit(50);
    
    if (data) {
      const counts: Record<string, number> = {};
      data.forEach(d => { counts[d.to_agent] = (counts[d.to_agent] || 0) + 1; });
      setCollaborations(Object.entries(counts).map(([agent, count]) => ({ agent, count })).slice(0, 4));
    }
  };

  return (
    <div className="min-h-screen bg-background p-6">
      <div className="max-w-7xl mx-auto space-y-6">
        {/* Personality Header */}
        <AgentPersonalityCard
          personality={PHOENIX_PERSONALITY}
          stage={evolution?.stage || 1}
          stages={PHOENIX_STAGES}
          icon={<Flame className="w-6 h-6" />}
          commentary={commentary}
          collaborations={collaborations}
        />

        {/* Evolution Progress */}
        <AgentEvolutionProgress
          currentStage={evolution?.stage || 1}
          totalActions={evolution?.total_actions || 0}
          successRate={evolution?.success_rate || 0}
          stages={PHOENIX_STAGES}
        />

        {/* Metrics Grid */}
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
          <Card>
            <CardHeader className="pb-2">
              <CardTitle className="text-sm flex items-center gap-2">
                <FileText className="w-4 h-4" /> Content Published
              </CardTitle>
            </CardHeader>
            <CardContent>
              <p className="text-2xl font-bold">{evolution?.content_published || content.length}</p>
            </CardContent>
          </Card>
          <Card>
            <CardHeader className="pb-2">
              <CardTitle className="text-sm flex items-center gap-2">
                <Search className="w-4 h-4" /> Avg SEO Score
              </CardTitle>
            </CardHeader>
            <CardContent>
              <p className="text-2xl font-bold">{(evolution?.avg_seo_score || 0).toFixed(0)}%</p>
            </CardContent>
          </Card>
          <Card>
            <CardHeader className="pb-2">
              <CardTitle className="text-sm flex items-center gap-2">
                <Eye className="w-4 h-4" /> Total Views
              </CardTitle>
            </CardHeader>
            <CardContent>
              <p className="text-2xl font-bold">{(evolution?.total_views || 0).toLocaleString()}</p>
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

        {/* Recent Content */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <FileText className="w-5 h-5" /> Content Library
            </CardTitle>
          </CardHeader>
          <CardContent>
            {loading ? (
              <div className="flex justify-center py-8"><Loader2 className="w-6 h-6 animate-spin" /></div>
            ) : content.length === 0 ? (
              <p className="text-muted-foreground text-center py-8">The page awaits its first words. Let's create something magnificent.</p>
            ) : (
              <div className="space-y-2">
                {content.slice(0, 5).map(c => (
                  <div key={c.id} className="flex items-center justify-between p-3 bg-muted rounded-lg">
                    <div>
                      <p className="font-medium">{c.title}</p>
                      <p className="text-sm text-muted-foreground">{c.content_type}</p>
                    </div>
                    <Badge variant={c.status === 'published' ? 'default' : 'secondary'}>{c.status}</Badge>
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
