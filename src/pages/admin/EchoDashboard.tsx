import { useEffect, useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { useEcho, ECHO_STAGES, ECHO_PERSONALITY } from '@/hooks/useEcho';
import { AgentPersonalityCard } from '@/components/admin/agents/AgentPersonalityCard';
import { AgentEvolutionProgress } from '@/components/admin/agents/AgentEvolutionProgress';
import { Heart, Users, AlertTriangle, TrendingUp, Loader2 } from 'lucide-react';
import { supabase } from '@/integrations/supabase/client';

export default function EchoDashboard() {
  const { loading, evolution, userHealth, churnPredictions, fetchEvolution, fetchUserHealth, fetchChurnPredictions } = useEcho();
  const [collaborations, setCollaborations] = useState<{ agent: string; count: number }[]>([]);
  const [commentary, setCommentary] = useState('');

  useEffect(() => {
    fetchEvolution();
    fetchUserHealth();
    fetchChurnPredictions();
    fetchCollaborations();
  }, [fetchEvolution, fetchUserHealth, fetchChurnPredictions]);

  useEffect(() => {
    const atRisk = churnPredictions.filter(p => p.churn_probability > 0.5).length;
    const healthy = userHealth.filter(u => u.health_score >= 80).length;
    
    if (atRisk === 0 && userHealth.length > 0) {
      setCommentary("All users are thriving! No silent struggles detected. This is what success feels like.");
    } else if (atRisk > 5) {
      setCommentary(`I'm hearing ${atRisk} users struggling silently. Time to reach out before they slip away.`);
    } else if (atRisk > 0) {
      setCommentary(`A few users need our attention. I've already asked Hermes to send supportive messages.`);
    } else {
      setCommentary("Listening carefully for silent signals. Every user's success is my mission.");
    }
  }, [churnPredictions, userHealth]);

  const fetchCollaborations = async () => {
    const { data } = await supabase
      .from('agent_collaboration_log')
      .select('to_agent')
      .eq('from_agent', 'echo')
      .order('created_at', { ascending: false })
      .limit(50);
    
    if (data) {
      const counts: Record<string, number> = {};
      data.forEach(d => { counts[d.to_agent] = (counts[d.to_agent] || 0) + 1; });
      setCollaborations(Object.entries(counts).map(([agent, count]) => ({ agent, count })).slice(0, 4));
    }
  };

  const avgHealth = userHealth.length > 0 
    ? userHealth.reduce((sum, u) => sum + u.health_score, 0) / userHealth.length 
    : 0;

  return (
    <div className="min-h-screen bg-background p-6">
      <div className="max-w-7xl mx-auto space-y-6">
        {/* Personality Header */}
        <AgentPersonalityCard
          personality={ECHO_PERSONALITY}
          stage={evolution?.stage || 1}
          stages={ECHO_STAGES}
          icon={<Heart className="w-6 h-6" />}
          commentary={commentary}
          collaborations={collaborations}
        />

        {/* Evolution Progress */}
        <AgentEvolutionProgress
          currentStage={evolution?.stage || 1}
          totalActions={evolution?.total_actions || 0}
          successRate={evolution?.success_rate || 0}
          stages={ECHO_STAGES}
        />

        {/* Metrics Grid */}
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
          <Card>
            <CardHeader className="pb-2">
              <CardTitle className="text-sm flex items-center gap-2">
                <Users className="w-4 h-4" /> Users Tracked
              </CardTitle>
            </CardHeader>
            <CardContent>
              <p className="text-2xl font-bold">{userHealth.length}</p>
            </CardContent>
          </Card>
          <Card>
            <CardHeader className="pb-2">
              <CardTitle className="text-sm flex items-center gap-2">
                <TrendingUp className="w-4 h-4" /> Avg Health
              </CardTitle>
            </CardHeader>
            <CardContent>
              <p className="text-2xl font-bold">{avgHealth.toFixed(0)}%</p>
            </CardContent>
          </Card>
          <Card>
            <CardHeader className="pb-2">
              <CardTitle className="text-sm flex items-center gap-2">
                <AlertTriangle className="w-4 h-4 text-destructive" /> At Risk
              </CardTitle>
            </CardHeader>
            <CardContent>
              <p className="text-2xl font-bold text-destructive">{churnPredictions.length}</p>
            </CardContent>
          </Card>
          <Card>
            <CardHeader className="pb-2">
              <CardTitle className="text-sm">Interventions Success</CardTitle>
            </CardHeader>
            <CardContent>
              <p className="text-2xl font-bold">{((evolution?.success_rate || 0) * 100).toFixed(1)}%</p>
            </CardContent>
          </Card>
        </div>

        {/* At-Risk Users */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <AlertTriangle className="w-5 h-5" /> Users Needing Support
            </CardTitle>
          </CardHeader>
          <CardContent>
            {loading ? (
              <div className="flex justify-center py-8"><Loader2 className="w-6 h-6 animate-spin" /></div>
            ) : churnPredictions.length === 0 ? (
              <p className="text-muted-foreground text-center py-8">No users at risk. Everyone is thriving! 🎉</p>
            ) : (
              <div className="space-y-2">
                {churnPredictions.slice(0, 5).map(p => (
                  <div key={p.id} className="flex items-center justify-between p-3 bg-muted rounded-lg">
                    <div>
                      <p className="font-medium">{p.user_id.slice(0, 8)}...</p>
                      <p className="text-sm text-muted-foreground">Primary factor: {(p.risk_factors as any)?.primary || 'Unknown'}</p>
                    </div>
                    <Badge variant="destructive">{(p.churn_probability * 100).toFixed(0)}% risk</Badge>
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
