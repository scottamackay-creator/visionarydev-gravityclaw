import { useState, useEffect } from 'react';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Progress } from '@/components/ui/progress';
import { ScrollArea } from '@/components/ui/scroll-area';
import { 
  ClipboardCheck, 
  CheckCircle2, 
  XCircle, 
  AlertTriangle, 
  Clock,
  TrendingUp,
  Shield,
  Eye,
  Scale,
  Palette,
  Zap,
  Globe,
  Code,
  Users,
  RefreshCw
} from 'lucide-react';
import { supabase } from '@/integrations/supabase/client';
import { useToast } from '@/hooks/use-toast';
import { format } from 'date-fns';
import { AgentPersonalityCard } from '@/components/admin/agents/AgentPersonalityCard';

interface ReviewSession {
  id: string;
  project_id: string;
  project_title?: string;
  status: string;
  overall_score?: number;
  overall_grade?: string;
  publish_approved: boolean;
  blocking_issues: number;
  warning_issues: number;
  created_at: string;
  completed_at?: string;
  user_bypassed?: boolean;
}

interface AgentStats {
  agent_id: string;
  agent_name: string;
  total_reviews: number;
  avg_score: number;
  total_blocking_issues: number;
  total_warnings: number;
}

const AGENT_ICONS: Record<string, typeof Shield> = {
  alexander: Shield,
  lumen: Eye,
  suezen: Scale,
  jade: Palette,
  miles: Zap,
  phoenix: Globe,
  gabriel: Code,
  echo: Users
};

const REVIEW_BOARD_PERSONALITY = {
  name: "The Review Board",
  title: "Quality Gatekeepers",
  catchphrase: "Excellence is not an act, but a habit.",
  traits: ["Thorough", "Unbiased", "Collaborative", "Standards-driven"]
};

export default function ReviewBoardDashboard() {
  const [sessions, setSessions] = useState<ReviewSession[]>([]);
  const [agentStats, setAgentStats] = useState<AgentStats[]>([]);
  const [loading, setLoading] = useState(true);
  const { toast } = useToast();

  const fetchData = async () => {
    setLoading(true);
    try {
      // Fetch recent sessions
      const { data: sessionsData, error: sessionsError } = await supabase
        .from('review_board_sessions')
        .select('*')
        .order('created_at', { ascending: false })
        .limit(50);

      if (sessionsError) throw sessionsError;
      setSessions(sessionsData || []);

      // Fetch agent stats
      const { data: reportsData, error: reportsError } = await supabase
        .from('review_board_agent_reports')
        .select('agent_id, agent_name, score, blocking_issues, warnings')
        .eq('status', 'completed');

      if (reportsError) throw reportsError;

      // Aggregate stats by agent
      const statsMap = new Map<string, AgentStats>();
      (reportsData || []).forEach((report) => {
        const existing = statsMap.get(report.agent_id) || {
          agent_id: report.agent_id,
          agent_name: report.agent_name,
          total_reviews: 0,
          avg_score: 0,
          total_blocking_issues: 0,
          total_warnings: 0
        };
        
        existing.total_reviews++;
        existing.avg_score = ((existing.avg_score * (existing.total_reviews - 1)) + (report.score || 0)) / existing.total_reviews;
        const blockingArr = Array.isArray(report.blocking_issues) ? report.blocking_issues : [];
        const warningsArr = Array.isArray(report.warnings) ? report.warnings : [];
        existing.total_blocking_issues += blockingArr.length;
        existing.total_warnings += warningsArr.length;
        
        statsMap.set(report.agent_id, existing);
      });

      setAgentStats(Array.from(statsMap.values()));
    } catch (error) {
      console.error('Error fetching review board data:', error);
      toast({
        title: "Error",
        description: "Failed to load review board data",
        variant: "destructive"
      });
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, []);

  // Calculate summary stats
  const totalSessions = sessions.length;
  const approvedCount = sessions.filter(s => s.publish_approved && !s.user_bypassed).length;
  const bypassedCount = sessions.filter(s => s.user_bypassed).length;
  const avgScore = sessions.reduce((sum, s) => sum + (s.overall_score || 0), 0) / (totalSessions || 1);
  const totalBlocking = sessions.reduce((sum, s) => sum + (s.blocking_issues || 0), 0);

  const getStatusBadge = (session: ReviewSession) => {
    if (session.user_bypassed) {
      return <Badge variant="outline" className="border-amber-500 text-amber-500">Bypassed</Badge>;
    }
    if (session.status === 'completed') {
      return session.publish_approved 
        ? <Badge className="bg-green-500">Approved</Badge>
        : <Badge variant="destructive">Blocked</Badge>;
    }
    if (session.status === 'in_progress') {
      return <Badge variant="secondary">In Progress</Badge>;
    }
    return <Badge variant="outline">{session.status}</Badge>;
  };

  return (
    <div className="container mx-auto py-8 px-4 space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-4">
          <div className="p-3 rounded-xl bg-gradient-to-br from-primary to-secondary">
            <ClipboardCheck className="w-8 h-8 text-white" />
          </div>
          <div>
            <h1 className="text-3xl font-bold">Review Board Dashboard</h1>
            <p className="text-muted-foreground">Quality gate for all project publications</p>
          </div>
        </div>
        <Button onClick={fetchData} disabled={loading} variant="outline">
          <RefreshCw className={`w-4 h-4 mr-2 ${loading ? 'animate-spin' : ''}`} />
          Refresh
        </Button>
      </div>

      {/* Stats Banner */}
      <Card className="bg-gradient-to-r from-primary/10 to-secondary/10 border-primary/20">
        <CardContent className="p-6">
          <div className="flex items-center gap-4">
            <div className="p-3 rounded-full bg-primary/20">
              <ClipboardCheck className="w-6 h-6 text-primary" />
            </div>
            <div>
              <h2 className="text-xl font-semibold">{REVIEW_BOARD_PERSONALITY.name}</h2>
              <p className="text-muted-foreground italic">"{REVIEW_BOARD_PERSONALITY.catchphrase}"</p>
              <p className="text-sm mt-1">{totalSessions} reviews completed • {approvedCount} approved • Avg score: {avgScore.toFixed(0)}%</p>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Stats Overview */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <Card>
          <CardContent className="p-4">
            <div className="flex items-center gap-3">
              <CheckCircle2 className="w-8 h-8 text-green-500" />
              <div>
                <p className="text-2xl font-bold">{approvedCount}</p>
                <p className="text-sm text-muted-foreground">Approved</p>
              </div>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4">
            <div className="flex items-center gap-3">
              <AlertTriangle className="w-8 h-8 text-amber-500" />
              <div>
                <p className="text-2xl font-bold">{bypassedCount}</p>
                <p className="text-sm text-muted-foreground">Bypassed</p>
              </div>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4">
            <div className="flex items-center gap-3">
              <TrendingUp className="w-8 h-8 text-primary" />
              <div>
                <p className="text-2xl font-bold">{avgScore.toFixed(0)}%</p>
                <p className="text-sm text-muted-foreground">Avg Score</p>
              </div>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4">
            <div className="flex items-center gap-3">
              <XCircle className="w-8 h-8 text-destructive" />
              <div>
                <p className="text-2xl font-bold">{totalBlocking}</p>
                <p className="text-sm text-muted-foreground">Blocking Issues</p>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      <Tabs defaultValue="sessions" className="space-y-4">
        <TabsList>
          <TabsTrigger value="sessions">Recent Sessions</TabsTrigger>
          <TabsTrigger value="agents">Agent Performance</TabsTrigger>
        </TabsList>

        <TabsContent value="sessions">
          <Card>
            <CardHeader>
              <CardTitle>Review Sessions</CardTitle>
              <CardDescription>Recent quality reviews across all projects</CardDescription>
            </CardHeader>
            <CardContent>
              <ScrollArea className="h-[400px]">
                <div className="space-y-2">
                  {sessions.map((session) => (
                    <div 
                      key={session.id}
                      className="flex items-center gap-4 p-3 rounded-lg border hover:bg-muted/50 transition-colors"
                    >
                      <div className="flex-1 min-w-0">
                        <p className="font-medium truncate">
                          {session.project_title || session.project_id}
                        </p>
                        <div className="flex items-center gap-2 text-sm text-muted-foreground">
                          <Clock className="w-3 h-3" />
                          {format(new Date(session.created_at), 'MMM d, yyyy HH:mm')}
                        </div>
                      </div>
                      {session.overall_score !== null && (
                        <div className="text-right">
                          <p className="text-lg font-bold">{session.overall_score?.toFixed(0)}%</p>
                          <p className="text-xs text-muted-foreground">{session.overall_grade}</p>
                        </div>
                      )}
                      <div className="flex items-center gap-2">
                        {session.blocking_issues > 0 && (
                          <Badge variant="destructive" className="text-xs">
                            {session.blocking_issues} blocking
                          </Badge>
                        )}
                        {getStatusBadge(session)}
                      </div>
                    </div>
                  ))}
                  {sessions.length === 0 && !loading && (
                    <p className="text-center text-muted-foreground py-8">
                      No review sessions yet
                    </p>
                  )}
                </div>
              </ScrollArea>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="agents">
          <div className="grid md:grid-cols-2 lg:grid-cols-4 gap-4">
            {agentStats.map((agent) => {
              const Icon = AGENT_ICONS[agent.agent_id] || Code;
              return (
                <Card key={agent.agent_id}>
                  <CardHeader className="pb-2">
                    <div className="flex items-center gap-2">
                      <Icon className="w-5 h-5" />
                      <CardTitle className="text-base">{agent.agent_name}</CardTitle>
                    </div>
                  </CardHeader>
                  <CardContent>
                    <div className="space-y-3">
                      <div>
                        <div className="flex justify-between text-sm mb-1">
                          <span>Avg Score</span>
                          <span className="font-medium">{agent.avg_score.toFixed(0)}%</span>
                        </div>
                        <Progress value={agent.avg_score} className="h-2" />
                      </div>
                      <div className="grid grid-cols-2 gap-2 text-sm">
                        <div>
                          <p className="text-muted-foreground">Reviews</p>
                          <p className="font-medium">{agent.total_reviews}</p>
                        </div>
                        <div>
                          <p className="text-muted-foreground">Blocking</p>
                          <p className="font-medium text-destructive">{agent.total_blocking_issues}</p>
                        </div>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              );
            })}
            {agentStats.length === 0 && !loading && (
              <p className="col-span-full text-center text-muted-foreground py-8">
                No agent statistics available yet
              </p>
            )}
          </div>
        </TabsContent>
      </Tabs>
    </div>
  );
}
