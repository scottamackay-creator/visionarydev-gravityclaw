import { useState } from "react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { ScrollArea } from "@/components/ui/scroll-area";
import { 
  Bug, 
  Trophy, 
  Clock, 
  CheckCircle2, 
  XCircle, 
  AlertCircle,
  Target,
  Flame,
  Star,
  Medal
} from "lucide-react";
import { useBugReports } from "@/hooks/useBugReports";
import { useTesterCohorts } from "@/hooks/useTesterCohorts";
import { useRoleProgression } from "@/hooks/useRoleProgression";
import { BugReportForm } from "./BugReportForm";
import { RoleBadge } from "./RoleBadge";
import { formatDistanceToNow } from "date-fns";

interface TesterDashboardProps {
  compact?: boolean;
}

export function TesterDashboard({ compact = false }: TesterDashboardProps) {
  const { reports: bugReports, loading: bugsLoading } = useBugReports();
  const { activeCohort: currentCohort, loading: cohortLoading } = useTesterCohorts();
  const { testerStats } = useRoleProgression();
  const [showReportForm, setShowReportForm] = useState(false);
  
  // Mock leaderboard data for now - this would come from a separate hook
  const leaderboard: Array<{userId: string; displayName: string | null; confirmedBugs: number}> = [];

  const getStatusIcon = (status: string) => {
    switch (status) {
      case 'confirmed':
        return <CheckCircle2 className="w-4 h-4 text-green-500" />;
      case 'rejected':
      case 'wontfix':
        return <XCircle className="w-4 h-4 text-red-500" />;
      case 'duplicate':
        return <AlertCircle className="w-4 h-4 text-amber-500" />;
      default:
        return <Clock className="w-4 h-4 text-muted-foreground" />;
    }
  };

  const getSeverityColor = (severity: string) => {
    switch (severity) {
      case 'critical': return 'bg-red-500/10 text-red-500 border-red-500/30';
      case 'high': return 'bg-orange-500/10 text-orange-500 border-orange-500/30';
      case 'medium': return 'bg-amber-500/10 text-amber-500 border-amber-500/30';
      default: return 'bg-muted text-muted-foreground';
    }
  };

  const confirmedBugs = bugReports.filter(b => b.status === 'confirmed').length;
  const pendingBugs = bugReports.filter(b => b.status === 'pending').length;
  const acceptanceRate = bugReports.length > 0 
    ? Math.round((confirmedBugs / bugReports.length) * 100) 
    : 0;

  // Calculate cohort progress
  const cohortProgress = currentCohort ? 
    Math.min(100, (confirmedBugs / 10) * 100) : 0; // 10 bugs to "graduate"

  if (compact) {
    return (
      <Card className="border-border/50">
        <CardHeader className="pb-3">
          <CardTitle className="flex items-center gap-2 text-lg">
            <Bug className="w-5 h-5 text-cyan-500" />
            Pioneer Status
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-3">
          <div className="flex items-center justify-between">
            <RoleBadge role="tester" size="sm" />
            <span className="text-sm text-muted-foreground">
              {confirmedBugs} confirmed bugs
            </span>
          </div>
          <Progress value={acceptanceRate} className="h-2" />
          <p className="text-xs text-muted-foreground">
            {acceptanceRate}% acceptance rate
          </p>
          <Button 
            size="sm" 
            className="w-full gap-2"
            onClick={() => setShowReportForm(true)}
          >
            <Bug className="w-4 h-4" />
            Report Bug
          </Button>
        </CardContent>
        {showReportForm && (
          <div className="p-4">
            <BugReportForm 
              onSuccess={() => setShowReportForm(false)}
              onCancel={() => setShowReportForm(false)}
            />
          </div>
        )}
      </Card>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header Stats */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <Card className="border-border/50">
          <CardContent className="pt-6">
            <div className="flex items-center gap-3">
              <div className="p-2 rounded-lg bg-cyan-500/10">
                <Bug className="w-5 h-5 text-cyan-500" />
              </div>
              <div>
                <p className="text-2xl font-bold">{bugReports.length}</p>
                <p className="text-xs text-muted-foreground">Total Reports</p>
              </div>
            </div>
          </CardContent>
        </Card>

        <Card className="border-border/50">
          <CardContent className="pt-6">
            <div className="flex items-center gap-3">
              <div className="p-2 rounded-lg bg-green-500/10">
                <CheckCircle2 className="w-5 h-5 text-green-500" />
              </div>
              <div>
                <p className="text-2xl font-bold">{confirmedBugs}</p>
                <p className="text-xs text-muted-foreground">Confirmed</p>
              </div>
            </div>
          </CardContent>
        </Card>

        <Card className="border-border/50">
          <CardContent className="pt-6">
            <div className="flex items-center gap-3">
              <div className="p-2 rounded-lg bg-amber-500/10">
                <Target className="w-5 h-5 text-amber-500" />
              </div>
              <div>
                <p className="text-2xl font-bold">{acceptanceRate}%</p>
                <p className="text-xs text-muted-foreground">Acceptance</p>
              </div>
            </div>
          </CardContent>
        </Card>

        <Card className="border-border/50">
          <CardContent className="pt-6">
            <div className="flex items-center gap-3">
              <div className="p-2 rounded-lg bg-primary/10">
                <Star className="w-5 h-5 text-primary" />
              </div>
              <div>
                <p className="text-2xl font-bold">{testerStats?.total_xp_earned || 0}</p>
                <p className="text-xs text-muted-foreground">XP Earned</p>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Main Content */}
      <div className="grid lg:grid-cols-3 gap-6">
        {/* Bug Reports */}
        <div className="lg:col-span-2">
          <Tabs defaultValue="my-bugs">
            <div className="flex items-center justify-between mb-4">
              <TabsList>
                <TabsTrigger value="my-bugs">My Reports</TabsTrigger>
                <TabsTrigger value="pending">Pending ({pendingBugs})</TabsTrigger>
              </TabsList>
              <Button onClick={() => setShowReportForm(true)} className="gap-2">
                <Bug className="w-4 h-4" />
                Report Bug
              </Button>
            </div>

            <TabsContent value="my-bugs">
              <Card className="border-border/50">
                <ScrollArea className="h-[400px]">
                  <div className="p-4 space-y-3">
                    {bugsLoading ? (
                      <p className="text-muted-foreground text-center py-8">Loading...</p>
                    ) : bugReports.length === 0 ? (
                      <div className="text-center py-8">
                        <Bug className="w-12 h-12 mx-auto text-muted-foreground/30 mb-3" />
                        <p className="text-muted-foreground">No bug reports yet</p>
                        <p className="text-sm text-muted-foreground">
                          Start hunting to earn rewards!
                        </p>
                      </div>
                    ) : (
                      bugReports.map((bug) => (
                        <div 
                          key={bug.id} 
                          className="p-3 rounded-lg border border-border/50 hover:border-border transition-colors"
                        >
                          <div className="flex items-start justify-between gap-3">
                            <div className="flex-1 min-w-0">
                              <div className="flex items-center gap-2 mb-1">
                                {getStatusIcon(bug.status || 'pending')}
                                <h4 className="font-medium text-sm truncate">{bug.title}</h4>
                              </div>
                              <p className="text-xs text-muted-foreground line-clamp-2">
                                {bug.description}
                              </p>
                              <div className="flex items-center gap-2 mt-2">
                                <Badge 
                                  variant="outline" 
                                  className={`text-xs ${getSeverityColor(bug.severity || 'low')}`}
                                >
                                  {bug.severity}
                                </Badge>
                                <span className="text-xs text-muted-foreground">
                                  {formatDistanceToNow(new Date(bug.created_at), { addSuffix: true })}
                                </span>
                              </div>
                            </div>
                            {bug.credits_awarded && bug.credits_awarded > 0 && (
                              <Badge className="bg-green-500/10 text-green-500 shrink-0">
                                +{bug.credits_awarded} credits
                              </Badge>
                            )}
                          </div>
                        </div>
                      ))
                    )}
                  </div>
                </ScrollArea>
              </Card>
            </TabsContent>

            <TabsContent value="pending">
              <Card className="border-border/50">
                <ScrollArea className="h-[400px]">
                  <div className="p-4 space-y-3">
                    {bugReports.filter(b => b.status === 'pending').length === 0 ? (
                      <p className="text-muted-foreground text-center py-8">
                        No pending reports
                      </p>
                    ) : (
                      bugReports
                        .filter(b => b.status === 'pending')
                        .map((bug) => (
                          <div 
                            key={bug.id} 
                            className="p-3 rounded-lg border border-border/50"
                          >
                            <div className="flex items-center gap-2 mb-1">
                              <Clock className="w-4 h-4 text-muted-foreground" />
                              <h4 className="font-medium text-sm">{bug.title}</h4>
                            </div>
                            <p className="text-xs text-muted-foreground">
                              Submitted {formatDistanceToNow(new Date(bug.created_at), { addSuffix: true })}
                            </p>
                          </div>
                        ))
                    )}
                  </div>
                </ScrollArea>
              </Card>
            </TabsContent>
          </Tabs>
        </div>

        {/* Sidebar */}
        <div className="space-y-4">
          {/* Cohort Info */}
          {currentCohort && (
            <Card className="border-border/50 border-cyan-500/30">
              <CardHeader className="pb-3">
                <CardTitle className="flex items-center gap-2 text-base">
                  <Flame className="w-5 h-5 text-cyan-500" />
                  {currentCohort.id}
                </CardTitle>
                <CardDescription>
                  {currentCohort.focus_areas?.join(', ') || 'General Testing'}
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <div>
                  <div className="flex justify-between text-sm mb-1">
                    <span>Graduation Progress</span>
                    <span>{confirmedBugs}/10 bugs</span>
                  </div>
                  <Progress value={cohortProgress} className="h-2" />
                </div>
                <p className="text-xs text-muted-foreground">
                  Confirm 10 bugs to graduate and become eligible for Moderator role
                </p>
              </CardContent>
            </Card>
          )}

          {/* Leaderboard */}
          <Card className="border-border/50">
            <CardHeader className="pb-3">
              <CardTitle className="flex items-center gap-2 text-base">
                <Trophy className="w-5 h-5 text-amber-500" />
                Cohort Leaderboard
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-2">
                {cohortLoading ? (
                  <p className="text-sm text-muted-foreground">Loading...</p>
                ) : leaderboard.length === 0 ? (
                  <p className="text-sm text-muted-foreground">No rankings yet</p>
                ) : (
                  leaderboard.slice(0, 5).map((entry, index) => (
                    <div 
                      key={entry.userId}
                      className="flex items-center justify-between p-2 rounded-lg bg-muted/50"
                    >
                      <div className="flex items-center gap-2">
                        {index === 0 && <Medal className="w-4 h-4 text-amber-500" />}
                        {index === 1 && <Medal className="w-4 h-4 text-zinc-400" />}
                        {index === 2 && <Medal className="w-4 h-4 text-amber-700" />}
                        {index > 2 && <span className="w-4 text-center text-sm">{index + 1}</span>}
                        <span className="text-sm truncate max-w-[100px]">
                          {entry.displayName || 'Tester'}
                        </span>
                      </div>
                      <span className="text-sm font-medium">{entry.confirmedBugs} bugs</span>
                    </div>
                  ))
                )}
              </div>
            </CardContent>
          </Card>

          {/* Rewards Info */}
          <Card className="border-border/50">
            <CardHeader className="pb-3">
              <CardTitle className="text-base">Bug Bounties</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-2 text-sm">
                <div className="flex justify-between">
                  <span className="text-red-500">Critical</span>
                  <span>500 credits + 500 XP</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-orange-500">High</span>
                  <span>200 credits + 200 XP</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-amber-500">Medium</span>
                  <span>50 credits + 100 XP</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Low</span>
                  <span>10 credits + 25 XP</span>
                </div>
              </div>
            </CardContent>
          </Card>
        </div>
      </div>

      {/* Bug Report Form Modal */}
      {showReportForm && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50">
          <div className="max-w-2xl w-full m-4 max-h-[90vh] overflow-y-auto">
            <BugReportForm 
              onSuccess={() => setShowReportForm(false)}
              onCancel={() => setShowReportForm(false)}
            />
          </div>
        </div>
      )}
    </div>
  );
}
