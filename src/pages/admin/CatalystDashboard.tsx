import { useEffect, useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { useCatalyst, CATALYST_STAGES, CATALYST_PERSONALITY } from '@/hooks/useCatalyst';
import { AgentPersonalityCard } from '@/components/admin/agents/AgentPersonalityCard';
import { AgentEvolutionProgress } from '@/components/admin/agents/AgentEvolutionProgress';
import { Rocket, FlaskConical, Lightbulb, TrendingUp, Loader2 } from 'lucide-react';
import { supabase } from '@/integrations/supabase/client';

export default function CatalystDashboard() {
  const { loading, evolution, experiments, insights, fetchEvolution, fetchExperiments, fetchInsights } = useCatalyst();
  const [collaborations, setCollaborations] = useState<{ agent: string; count: number }[]>([]);
  const [commentary, setCommentary] = useState('');

  useEffect(() => {
    fetchEvolution();
    fetchExperiments();
    fetchInsights();
    fetchCollaborations();
  }, [fetchEvolution, fetchExperiments, fetchInsights]);

  useEffect(() => {
    const winningExperiments = experiments.filter(e => e.status === 'winner').length;
    const activeExperiments = experiments.filter(e => e.status === 'running').length;
    
    if (winningExperiments > 5) {
      setCommentary(`${winningExperiments} winning experiments! Each one a proven path to growth. Data doesn't lie.`);
    } else if (activeExperiments > 0) {
      setCommentary(`${activeExperiments} experiments running. Every test is a question to the universe—let's find the answers.`);
    } else if (insights.length > 0) {
      setCommentary("Fresh insights waiting to be tested. Hypotheses are just the beginning.");
    } else {
      setCommentary("Ready to turn hunches into hypotheses and hypotheses into growth. Let's experiment!");
    }
  }, [experiments, insights, evolution]);

  const fetchCollaborations = async () => {
    const { data } = await supabase
      .from('agent_collaboration_log')
      .select('to_agent')
      .eq('from_agent', 'catalyst')
      .order('created_at', { ascending: false })
      .limit(50);
    
    if (data) {
      const counts: Record<string, number> = {};
      data.forEach(d => { counts[d.to_agent] = (counts[d.to_agent] || 0) + 1; });
      setCollaborations(Object.entries(counts).map(([agent, count]) => ({ agent, count })).slice(0, 4));
    }
  };

  const winRate = experiments.length > 0 
    ? (experiments.filter(e => e.status === 'winner').length / experiments.length) * 100 
    : 0;

  return (
    <div className="min-h-screen bg-background p-6">
      <div className="max-w-7xl mx-auto space-y-6">
        {/* Personality Header */}
        <AgentPersonalityCard
          personality={CATALYST_PERSONALITY}
          stage={evolution?.stage || 1}
          stages={CATALYST_STAGES}
          icon={<Rocket className="w-6 h-6" />}
          commentary={commentary}
          collaborations={collaborations}
        />

        {/* Evolution Progress */}
        <AgentEvolutionProgress
          currentStage={evolution?.stage || 1}
          totalActions={evolution?.total_actions || 0}
          successRate={evolution?.success_rate || 0}
          stages={CATALYST_STAGES}
        />

        {/* Metrics Grid */}
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
          <Card>
            <CardHeader className="pb-2">
              <CardTitle className="text-sm flex items-center gap-2">
                <FlaskConical className="w-4 h-4" /> Experiments
              </CardTitle>
            </CardHeader>
            <CardContent>
              <p className="text-2xl font-bold">{evolution?.experiments_completed || experiments.length}</p>
            </CardContent>
          </Card>
          <Card>
            <CardHeader className="pb-2">
              <CardTitle className="text-sm flex items-center gap-2">
                <TrendingUp className="w-4 h-4 text-green-500" /> Win Rate
              </CardTitle>
            </CardHeader>
            <CardContent>
              <p className="text-2xl font-bold text-green-500">{winRate.toFixed(0)}%</p>
            </CardContent>
          </Card>
          <Card>
            <CardHeader className="pb-2">
              <CardTitle className="text-sm flex items-center gap-2">
                <Lightbulb className="w-4 h-4" /> Insights
              </CardTitle>
            </CardHeader>
            <CardContent>
              <p className="text-2xl font-bold">{evolution?.insights_actioned || insights.length}</p>
            </CardContent>
          </Card>
          <Card>
            <CardHeader className="pb-2">
              <CardTitle className="text-sm">Conversion Gains</CardTitle>
            </CardHeader>
            <CardContent>
              <p className="text-2xl font-bold">+{evolution?.conversion_improvements || 0}%</p>
            </CardContent>
          </Card>
        </div>

        {/* Active Experiments */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <FlaskConical className="w-5 h-5" /> Experiment Lab
            </CardTitle>
          </CardHeader>
          <CardContent>
            {loading ? (
              <div className="flex justify-center py-8"><Loader2 className="w-6 h-6 animate-spin" /></div>
            ) : experiments.length === 0 ? (
              <p className="text-muted-foreground text-center py-8">The lab is ready. Time to form our first hypothesis.</p>
            ) : (
              <div className="space-y-2">
                {experiments.slice(0, 5).map(e => (
                  <div key={e.id} className="flex items-center justify-between p-3 bg-muted rounded-lg">
                    <div>
                      <p className="font-medium">{e.name}</p>
                      <p className="text-sm text-muted-foreground truncate max-w-md">{e.hypothesis?.slice(0, 60)}...</p>
                    </div>
                    <Badge variant={e.status === 'winner' ? 'default' : e.status === 'loser' ? 'destructive' : 'secondary'}>
                      {e.status}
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
