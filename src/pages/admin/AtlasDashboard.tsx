import { useEffect, useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { useAtlas, ATLAS_STAGES, ATLAS_PERSONALITY } from '@/hooks/useAtlas';
import { AgentPersonalityCard } from '@/components/admin/agents/AgentPersonalityCard';
import { AgentEvolutionProgress } from '@/components/admin/agents/AgentEvolutionProgress';
import { Database, Zap, TrendingUp, Activity, Loader2 } from 'lucide-react';
import { supabase } from '@/integrations/supabase/client';

export default function AtlasDashboard() {
  const { loading, evolution, optimizations, schemaReviews, fetchEvolution, fetchOptimizations, fetchSchemaReviews } = useAtlas();
  const [collaborations, setCollaborations] = useState<{ agent: string; count: number }[]>([]);
  const [commentary, setCommentary] = useState('');

  useEffect(() => {
    fetchEvolution();
    fetchOptimizations();
    fetchSchemaReviews();
    fetchCollaborations();
  }, [fetchEvolution, fetchOptimizations, fetchSchemaReviews]);

  useEffect(() => {
    const pendingOptimizations = optimizations.filter(o => o.status === 'pending').length;
    const avgHealth = schemaReviews.length > 0 
      ? schemaReviews.reduce((sum, r) => sum + (r.overall_health_score || 0), 0) / schemaReviews.length 
      : 0;
    
    if (avgHealth >= 90) {
      setCommentary("The infrastructure is rock solid. Every query runs at peak efficiency. This foundation can scale infinitely.");
    } else if (pendingOptimizations > 3) {
      setCommentary(`I've identified ${pendingOptimizations} performance opportunities. Every millisecond we save compounds across all users.`);
    } else if (avgHealth >= 70) {
      setCommentary("Solid foundation with room for improvement. I'm continuously monitoring for optimization opportunities.");
    } else {
      setCommentary("Ready to bear the weight of any system. Let's build foundations that never crack.");
    }
  }, [optimizations, schemaReviews]);

  const fetchCollaborations = async () => {
    const { data } = await supabase
      .from('agent_collaboration_log')
      .select('to_agent')
      .eq('from_agent', 'atlas')
      .order('created_at', { ascending: false })
      .limit(50);
    
    if (data) {
      const counts: Record<string, number> = {};
      data.forEach(d => { counts[d.to_agent] = (counts[d.to_agent] || 0) + 1; });
      setCollaborations(Object.entries(counts).map(([agent, count]) => ({ agent, count })).slice(0, 4));
    }
  };

  const appliedOptimizations = optimizations.filter(o => o.status === 'applied').length;

  return (
    <div className="min-h-screen bg-background p-6">
      <div className="max-w-7xl mx-auto space-y-6">
        {/* Personality Header */}
        <AgentPersonalityCard
          personality={ATLAS_PERSONALITY}
          stage={evolution?.stage || 1}
          stages={ATLAS_STAGES}
          icon={<Database className="w-6 h-6" />}
          commentary={commentary}
          collaborations={collaborations}
        />

        {/* Evolution Progress */}
        <AgentEvolutionProgress
          currentStage={evolution?.stage || 1}
          totalActions={evolution?.total_actions || 0}
          successRate={evolution?.success_rate || 0}
          stages={ATLAS_STAGES}
        />

        {/* Metrics Grid */}
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
          <Card>
            <CardHeader className="pb-2">
              <CardTitle className="text-sm flex items-center gap-2">
                <Zap className="w-4 h-4" /> Optimizations Applied
              </CardTitle>
            </CardHeader>
            <CardContent>
              <p className="text-2xl font-bold">{evolution?.optimizations_applied || appliedOptimizations}</p>
            </CardContent>
          </Card>
          <Card>
            <CardHeader className="pb-2">
              <CardTitle className="text-sm flex items-center gap-2">
                <TrendingUp className="w-4 h-4" /> Performance Gains
              </CardTitle>
            </CardHeader>
            <CardContent>
              <p className="text-2xl font-bold text-green-500">{evolution?.performance_improvements || 0}</p>
            </CardContent>
          </Card>
          <Card>
            <CardHeader className="pb-2">
              <CardTitle className="text-sm flex items-center gap-2">
                <Activity className="w-4 h-4" /> Schema Health
              </CardTitle>
            </CardHeader>
            <CardContent>
              <p className="text-2xl font-bold">{((evolution?.schema_health_trend || 0) * 100).toFixed(0)}%</p>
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

        {/* Recent Optimizations */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Zap className="w-5 h-5" /> Performance Optimizations
            </CardTitle>
          </CardHeader>
          <CardContent>
            {loading ? (
              <div className="flex justify-center py-8"><Loader2 className="w-6 h-6 animate-spin" /></div>
            ) : optimizations.length === 0 ? (
              <p className="text-muted-foreground text-center py-8">Infrastructure running smoothly. Monitoring for opportunities.</p>
            ) : (
              <div className="space-y-2">
                {optimizations.slice(0, 5).map(o => (
                  <div key={o.id} className="flex items-center justify-between p-3 bg-muted rounded-lg">
                    <div>
                      <p className="font-medium">{o.description}</p>
                      <p className="text-sm text-muted-foreground">{o.target_table || 'General'}</p>
                    </div>
                    <Badge variant={o.status === 'applied' ? 'default' : 'secondary'}>{o.status}</Badge>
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
