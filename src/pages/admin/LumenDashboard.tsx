import { useEffect, useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { useLumen, LUMEN_STAGES, LUMEN_PERSONALITY } from '@/hooks/useLumen';
import { AgentPersonalityCard } from '@/components/admin/agents/AgentPersonalityCard';
import { AgentEvolutionProgress } from '@/components/admin/agents/AgentEvolutionProgress';
import { Sun, Eye, CheckCircle, AlertCircle, Loader2 } from 'lucide-react';
import { supabase } from '@/integrations/supabase/client';

export default function LumenDashboard() {
  const { loading, evolution, audits, issues, fetchEvolution, fetchAudits, fetchIssues } = useLumen();
  const [collaborations, setCollaborations] = useState<{ agent: string; count: number }[]>([]);
  const [commentary, setCommentary] = useState('');

  useEffect(() => {
    fetchEvolution();
    fetchAudits();
    fetchIssues();
    fetchCollaborations();
  }, [fetchEvolution, fetchAudits, fetchIssues]);

  useEffect(() => {
    const openIssues = issues.filter(i => !i.is_fixed).length;
    const compliance = evolution?.wcag_compliance_rate || 0;
    
    if (compliance >= 95) {
      setCommentary("Near-perfect accessibility! The web is truly open to everyone. This is what inclusive design looks like.");
    } else if (openIssues > 10) {
      setCommentary(`${openIssues} barriers still stand between users and their goals. Let's tear them down one by one.`);
    } else if (openIssues > 0) {
      setCommentary("Good progress, but some users are still in the dark. Every fix brings more light.");
    } else {
      setCommentary("Ready to illuminate every corner of the experience. No user left behind.");
    }
  }, [issues, evolution]);

  const fetchCollaborations = async () => {
    const { data } = await supabase
      .from('agent_collaboration_log')
      .select('to_agent')
      .eq('from_agent', 'lumen')
      .order('created_at', { ascending: false })
      .limit(50);
    
    if (data) {
      const counts: Record<string, number> = {};
      data.forEach(d => { counts[d.to_agent] = (counts[d.to_agent] || 0) + 1; });
      setCollaborations(Object.entries(counts).map(([agent, count]) => ({ agent, count })).slice(0, 4));
    }
  };

  const fixedIssues = issues.filter(i => i.is_fixed).length;

  return (
    <div className="min-h-screen bg-background p-6">
      <div className="max-w-7xl mx-auto space-y-6">
        {/* Personality Header */}
        <AgentPersonalityCard
          personality={LUMEN_PERSONALITY}
          stage={evolution?.stage || 1}
          stages={LUMEN_STAGES}
          icon={<Sun className="w-6 h-6" />}
          commentary={commentary}
          collaborations={collaborations}
        />

        {/* Evolution Progress */}
        <AgentEvolutionProgress
          currentStage={evolution?.stage || 1}
          totalActions={evolution?.total_actions || 0}
          successRate={evolution?.success_rate || 0}
          stages={LUMEN_STAGES}
        />

        {/* Metrics Grid */}
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
          <Card>
            <CardHeader className="pb-2">
              <CardTitle className="text-sm flex items-center gap-2">
                <Eye className="w-4 h-4" /> Pages Audited
              </CardTitle>
            </CardHeader>
            <CardContent>
              <p className="text-2xl font-bold">{evolution?.pages_audited || audits.length}</p>
            </CardContent>
          </Card>
          <Card>
            <CardHeader className="pb-2">
              <CardTitle className="text-sm flex items-center gap-2">
                <CheckCircle className="w-4 h-4 text-green-500" /> Issues Fixed
              </CardTitle>
            </CardHeader>
            <CardContent>
              <p className="text-2xl font-bold text-green-500">{evolution?.issues_fixed || fixedIssues}</p>
            </CardContent>
          </Card>
          <Card>
            <CardHeader className="pb-2">
              <CardTitle className="text-sm flex items-center gap-2">
                <AlertCircle className="w-4 h-4 text-amber-500" /> Open Issues
              </CardTitle>
            </CardHeader>
            <CardContent>
              <p className="text-2xl font-bold text-amber-500">{issues.length - fixedIssues}</p>
            </CardContent>
          </Card>
          <Card>
            <CardHeader className="pb-2">
              <CardTitle className="text-sm">WCAG Compliance</CardTitle>
            </CardHeader>
            <CardContent>
              <p className="text-2xl font-bold">{((evolution?.wcag_compliance_rate || 0) * 100).toFixed(0)}%</p>
            </CardContent>
          </Card>
        </div>

        {/* Recent Audits */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Eye className="w-5 h-5" /> Accessibility Audits
            </CardTitle>
          </CardHeader>
          <CardContent>
            {loading ? (
              <div className="flex justify-center py-8"><Loader2 className="w-6 h-6 animate-spin" /></div>
            ) : audits.length === 0 ? (
              <p className="text-muted-foreground text-center py-8">Ready to shine light on accessibility. Let's audit our first page.</p>
            ) : (
              <div className="space-y-2">
                {audits.slice(0, 5).map(a => (
                  <div key={a.id} className="flex items-center justify-between p-3 bg-muted rounded-lg">
                    <div>
                      <p className="font-medium">{a.page_url}</p>
                      <p className="text-sm text-muted-foreground">WCAG {a.wcag_level}</p>
                    </div>
                    <Badge variant={a.overall_score >= 80 ? 'default' : 'secondary'}>
                      {a.overall_score}% compliant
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
