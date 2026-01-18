import { useEffect, useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { useHermes, HERMES_STAGES, HERMES_PERSONALITY } from '@/hooks/useHermes';
import { AgentPersonalityCard } from '@/components/admin/agents/AgentPersonalityCard';
import { AgentEvolutionProgress } from '@/components/admin/agents/AgentEvolutionProgress';
import { Mail, Send, TrendingUp, MousePointer, Loader2 } from 'lucide-react';
import { supabase } from '@/integrations/supabase/client';

export default function HermesDashboard() {
  const { loading, evolution, campaigns, fetchEvolution, fetchCampaigns } = useHermes();
  const [collaborations, setCollaborations] = useState<{ agent: string; count: number }[]>([]);
  const [commentary, setCommentary] = useState('');

  useEffect(() => {
    fetchEvolution();
    fetchCampaigns();
    fetchCollaborations();
  }, [fetchEvolution, fetchCampaigns]);

  useEffect(() => {
    // Generate commentary based on metrics
    const openRate = evolution?.open_rate_avg || 0;
    if (openRate >= 40) {
      setCommentary("Our messages are resonating beautifully! Open rates above 40% mean we've found the sweet spot of timing and relevance.");
    } else if (openRate >= 20) {
      setCommentary("Solid engagement, but I see room for improvement. Let's test some subject line variations.");
    } else if (openRate > 0) {
      setCommentary("These open rates concern me. We need to rethink our approach - perhaps the timing or the message tone needs adjustment.");
    } else {
      setCommentary("Ready to craft the perfect message. Every notification should feel like a note from a trusted friend.");
    }
  }, [evolution]);

  const fetchCollaborations = async () => {
    const { data } = await supabase
      .from('agent_collaboration_log')
      .select('to_agent')
      .eq('from_agent', 'hermes')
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
          personality={HERMES_PERSONALITY}
          stage={evolution?.stage || 1}
          stages={HERMES_STAGES}
          icon={<Mail className="w-6 h-6" />}
          commentary={commentary}
          collaborations={collaborations}
        />

        {/* Evolution Progress */}
        <AgentEvolutionProgress
          currentStage={evolution?.stage || 1}
          totalActions={evolution?.total_actions || 0}
          successRate={evolution?.success_rate || 0}
          stages={HERMES_STAGES}
        />

        {/* Metrics Grid */}
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
          <Card>
            <CardHeader className="pb-2">
              <CardTitle className="text-sm flex items-center gap-2">
                <Send className="w-4 h-4" /> Messages Sent
              </CardTitle>
            </CardHeader>
            <CardContent>
              <p className="text-2xl font-bold">{evolution?.total_actions || 0}</p>
            </CardContent>
          </Card>
          <Card>
            <CardHeader className="pb-2">
              <CardTitle className="text-sm flex items-center gap-2">
                <TrendingUp className="w-4 h-4" /> Open Rate
              </CardTitle>
            </CardHeader>
            <CardContent>
              <p className="text-2xl font-bold">{((evolution?.open_rate_avg || 0) * 100).toFixed(1)}%</p>
            </CardContent>
          </Card>
          <Card>
            <CardHeader className="pb-2">
              <CardTitle className="text-sm flex items-center gap-2">
                <MousePointer className="w-4 h-4" /> Click Rate
              </CardTitle>
            </CardHeader>
            <CardContent>
              <p className="text-2xl font-bold">{((evolution?.click_rate_avg || 0) * 100).toFixed(1)}%</p>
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

        {/* Recent Campaigns */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Send className="w-5 h-5" /> Recent Campaigns
            </CardTitle>
          </CardHeader>
          <CardContent>
            {loading ? (
              <div className="flex justify-center py-8"><Loader2 className="w-6 h-6 animate-spin" /></div>
            ) : campaigns.length === 0 ? (
              <p className="text-muted-foreground text-center py-8">No campaigns yet. Time to craft our first message!</p>
            ) : (
              <div className="space-y-2">
                {campaigns.slice(0, 5).map(c => (
                  <div key={c.id} className="flex items-center justify-between p-3 bg-muted rounded-lg">
                    <div>
                      <p className="font-medium">{c.name}</p>
                      <p className="text-sm text-muted-foreground">{c.campaign_type}</p>
                    </div>
                    <Badge>{c.status}</Badge>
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
