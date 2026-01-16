import { useState, useEffect, useMemo } from "react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { ScrollArea } from "@/components/ui/scroll-area";
import { 
  Shield, 
  Users, 
  CheckCircle2, 
  Clock,
  TrendingUp,
  MessageSquare,
  BookOpen,
  Star,
  Award,
  Activity
} from "lucide-react";
import { useRoleProgression } from "@/hooks/useRoleProgression";
import { RoleBadge } from "./RoleBadge";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";
import { formatDistanceToNow } from "date-fns";

interface ModeratorDashboardProps {
  compact?: boolean;
}

interface ModActivity {
  id: string;
  actionType: string;
  targetId: string | null;
  metadata: Record<string, unknown> | null;
  createdAt: string;
}

interface Mentee {
  id: string;
  userId: string;
  displayName: string | null;
  startedAt: string;
  status: string;
}

export function ModeratorDashboard({ compact = false }: ModeratorDashboardProps) {
  const { user } = useAuth();
  const { moderatorTier, isModerator } = useRoleProgression();
  const [activities, setActivities] = useState<ModActivity[]>([]);
  const [mentees, setMentees] = useState<Mentee[]>([]);
  const [monthlyActions, setMonthlyActions] = useState(0);
  const [kbContributions, setKbContributions] = useState(0);
  const [loading, setLoading] = useState(true);

  // Get tier level as number for comparisons
  const tierLevel = moderatorTier?.level ?? 1;
  
  // Memoize mentoring hours calculation to prevent re-render loops
  const mentoringHours = useMemo(() => mentees.length * 2, [mentees.length]);
  
  // Memoize monthly stats to prevent unnecessary recalculations
  const monthlyStats = useMemo(() => ({
    actions: monthlyActions,
    kbContributions,
    mentoringHours
  }), [monthlyActions, kbContributions, mentoringHours]);

  useEffect(() => {
    if (!user || !isModerator) return;

    const fetchData = async () => {
      // Fetch recent activities - using any to avoid TypeScript deep recursion issue
      const { data: activityData } = await (supabase as any)
        .from('moderator_activity')
        .select('*')
        .eq('moderator_id', user.id)
        .order('created_at', { ascending: false })
        .limit(20) as { data: Array<{
          id: string;
          action_type: string;
          target_id: string | null;
          metadata: Record<string, unknown> | null;
          created_at: string | null;
        }> | null };

      if (activityData) {
        setActivities(activityData.map(a => ({
          id: a.id,
          actionType: a.action_type,
          targetId: a.target_id,
          metadata: a.metadata as Record<string, unknown> | null,
          createdAt: a.created_at || ''
        })));
      }

      // Fetch mentees
      const { data: menteeData } = await supabase
        .from('moderator_mentorships')
        .select(`
          id,
          mentee_id,
          started_at,
          status,
          profiles!moderator_mentorships_mentee_id_fkey(display_name)
        `)
        .eq('mentor_id', user.id)
        .eq('status', 'active');

      if (menteeData) {
        setMentees(menteeData.map(m => ({
          id: m.id,
          userId: m.mentee_id,
          displayName: (m.profiles as { display_name?: string | null })?.display_name || null,
          startedAt: m.started_at || '',
          status: m.status || 'active'
        })));
      }

      // Calculate monthly stats
      const startOfMonth = new Date();
      startOfMonth.setDate(1);
      startOfMonth.setHours(0, 0, 0, 0);

      const { count: actionsCount } = await (supabase as any)
        .from('moderator_activity')
        .select('*', { count: 'exact', head: true })
        .eq('moderator_id', user.id)
        .gte('created_at', startOfMonth.toISOString()) as { count: number | null };

      const { count: kbCount } = await (supabase as any)
        .from('moderator_activity')
        .select('*', { count: 'exact', head: true })
        .eq('moderator_id', user.id)
        .eq('action_type', 'kb_contribution')
        .gte('created_at', startOfMonth.toISOString()) as { count: number | null };

      // Set individual state values instead of object to prevent re-render loops
      setMonthlyActions(actionsCount || 0);
      setKbContributions(kbCount || 0);

      setLoading(false);
    };

    fetchData();
  }, [user, isModerator]);

  const tierConfig = {
    1: { name: 'Guardian I', color: 'text-zinc-400', minActions: 0, nextTierActions: 50 },
    2: { name: 'Guardian II', color: 'text-zinc-300', minActions: 50, nextTierActions: 150 },
    3: { name: 'Guardian III', color: 'text-amber-500', minActions: 150, nextTierActions: 300 },
    4: { name: 'Guardian Elite', color: 'text-purple-500', minActions: 300, nextTierActions: null }
  };

  const currentTierConfig = tierConfig[tierLevel as keyof typeof tierConfig] || tierConfig[1];
  const progressToNextTier = currentTierConfig.nextTierActions 
    ? Math.min(100, (monthlyStats.actions / currentTierConfig.nextTierActions) * 100)
    : 100;

  const monthlyRequirements = {
    actions: { current: monthlyStats.actions, required: 20, label: 'Mod Actions' },
    kb: { current: monthlyStats.kbContributions, required: 2, label: 'KB Contributions' },
    mentoring: { current: monthlyStats.mentoringHours, required: 4, label: 'Mentoring Hours' }
  };

  const getActionIcon = (type: string) => {
    switch (type) {
      case 'review': return <CheckCircle2 className="w-4 h-4 text-green-500" />;
      case 'mentor': return <Users className="w-4 h-4 text-blue-500" />;
      case 'kb_contribution': return <BookOpen className="w-4 h-4 text-purple-500" />;
      default: return <Activity className="w-4 h-4 text-muted-foreground" />;
    }
  };

  if (compact) {
    return (
      <Card className="border-border/50 border-purple-500/30">
        <CardHeader className="pb-3">
          <CardTitle className="flex items-center gap-2 text-lg">
            <Shield className="w-5 h-5 text-purple-500" />
            Guardian Status
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-3">
          <div className="flex items-center justify-between">
            <RoleBadge role="moderator" tierLevel={tierLevel} size="sm" />
            <span className={`text-sm font-medium ${currentTierConfig.color}`}>
              {currentTierConfig.name}
            </span>
          </div>
          <div>
            <div className="flex justify-between text-xs mb-1">
              <span>Monthly Actions</span>
              <span>{monthlyStats.actions}/20</span>
            </div>
            <Progress value={(monthlyStats.actions / 20) * 100} className="h-2" />
          </div>
          <div className="flex items-center gap-2 text-sm text-muted-foreground">
            <Users className="w-4 h-4" />
            <span>{mentees.length} active mentees</span>
          </div>
        </CardContent>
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
              <div className="p-2 rounded-lg bg-purple-500/10">
                <Shield className="w-5 h-5 text-purple-500" />
              </div>
              <div>
                <p className={`text-lg font-bold ${currentTierConfig.color}`}>
                  {currentTierConfig.name}
                </p>
                <p className="text-xs text-muted-foreground">Current Tier</p>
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
                <p className="text-2xl font-bold">{monthlyStats.actions}</p>
                <p className="text-xs text-muted-foreground">Monthly Actions</p>
              </div>
            </div>
          </CardContent>
        </Card>

        <Card className="border-border/50">
          <CardContent className="pt-6">
            <div className="flex items-center gap-3">
              <div className="p-2 rounded-lg bg-blue-500/10">
                <Users className="w-5 h-5 text-blue-500" />
              </div>
              <div>
                <p className="text-2xl font-bold">{mentees.length}</p>
                <p className="text-xs text-muted-foreground">Active Mentees</p>
              </div>
            </div>
          </CardContent>
        </Card>

        <Card className="border-border/50">
          <CardContent className="pt-6">
            <div className="flex items-center gap-3">
              <div className="p-2 rounded-lg bg-amber-500/10">
                <Star className="w-5 h-5 text-amber-500" />
              </div>
              <div>
                <p className="text-2xl font-bold">{monthlyStats.kbContributions}</p>
                <p className="text-xs text-muted-foreground">KB Contributions</p>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Tier Progression */}
      <Card className="border-border/50 border-purple-500/30">
        <CardHeader className="pb-3">
          <CardTitle className="flex items-center gap-2">
            <TrendingUp className="w-5 h-5 text-purple-500" />
            Tier Progression
          </CardTitle>
          <CardDescription>
            {currentTierConfig.nextTierActions 
              ? `${currentTierConfig.nextTierActions - monthlyStats.actions} more actions to next tier`
              : 'Maximum tier reached!'}
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="space-y-4">
            <Progress value={progressToNextTier} className="h-3" />
              <div className="flex justify-between text-sm">
                <div className="flex items-center gap-2">
                  <Badge variant="outline" className={currentTierConfig.color}>
                    {currentTierConfig.name}
                  </Badge>
                </div>
                {tierLevel < 4 && (
                  <div className="flex items-center gap-2">
                    <Badge variant="outline" className={tierConfig[(tierLevel + 1) as 1 | 2 | 3 | 4]?.color}>
                      {tierConfig[(tierLevel + 1) as 1 | 2 | 3 | 4]?.name}
                    </Badge>
                  </div>
                )}
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Main Content */}
      <div className="grid lg:grid-cols-3 gap-6">
        {/* Activity Log */}
        <div className="lg:col-span-2">
          <Tabs defaultValue="activity">
            <TabsList className="mb-4">
              <TabsTrigger value="activity">Activity Log</TabsTrigger>
              <TabsTrigger value="mentees">Mentees ({mentees.length})</TabsTrigger>
            </TabsList>

            <TabsContent value="activity">
              <Card className="border-border/50">
                <ScrollArea className="h-[400px]">
                  <div className="p-4 space-y-3">
                    {loading ? (
                      <p className="text-muted-foreground text-center py-8">Loading...</p>
                    ) : activities.length === 0 ? (
                      <div className="text-center py-8">
                        <Activity className="w-12 h-12 mx-auto text-muted-foreground/30 mb-3" />
                        <p className="text-muted-foreground">No activities yet</p>
                        <p className="text-sm text-muted-foreground">
                          Start moderating to build your record
                        </p>
                      </div>
                    ) : (
                      activities.map((activity) => (
                        <div 
                          key={activity.id}
                          className="flex items-center gap-3 p-3 rounded-lg border border-border/50"
                        >
                          {getActionIcon(activity.actionType)}
                          <div className="flex-1 min-w-0">
                            <p className="text-sm font-medium capitalize">
                              {activity.actionType.replace('_', ' ')}
                            </p>
                            <p className="text-xs text-muted-foreground">
                              {formatDistanceToNow(new Date(activity.createdAt), { addSuffix: true })}
                            </p>
                          </div>
                        </div>
                      ))
                    )}
                  </div>
                </ScrollArea>
              </Card>
            </TabsContent>

            <TabsContent value="mentees">
              <Card className="border-border/50">
                <ScrollArea className="h-[400px]">
                  <div className="p-4 space-y-3">
                    {mentees.length === 0 ? (
                      <div className="text-center py-8">
                        <Users className="w-12 h-12 mx-auto text-muted-foreground/30 mb-3" />
                        <p className="text-muted-foreground">No mentees assigned</p>
                        <p className="text-sm text-muted-foreground">
                          New testers will be assigned as they join
                        </p>
                      </div>
                    ) : (
                      mentees.map((mentee) => (
                        <div 
                          key={mentee.id}
                          className="flex items-center justify-between p-3 rounded-lg border border-border/50"
                        >
                          <div className="flex items-center gap-3">
                            <div className="w-8 h-8 rounded-full bg-muted flex items-center justify-center">
                              <Users className="w-4 h-4 text-muted-foreground" />
                            </div>
                            <div>
                              <p className="text-sm font-medium">
                                {mentee.displayName || 'New Tester'}
                              </p>
                              <p className="text-xs text-muted-foreground">
                                Since {formatDistanceToNow(new Date(mentee.startedAt), { addSuffix: true })}
                              </p>
                            </div>
                          </div>
                          <Button variant="outline" size="sm" className="gap-1">
                            <MessageSquare className="w-3 h-3" />
                            Message
                          </Button>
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
          {/* Monthly Requirements */}
          <Card className="border-border/50">
            <CardHeader className="pb-3">
              <CardTitle className="flex items-center gap-2 text-base">
                <Clock className="w-5 h-5 text-primary" />
                Monthly Requirements
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              {Object.entries(monthlyRequirements).map(([key, req]) => (
                <div key={key}>
                  <div className="flex justify-between text-sm mb-1">
                    <span>{req.label}</span>
                    <span className={req.current >= req.required ? 'text-green-500' : ''}>
                      {req.current}/{req.required}
                    </span>
                  </div>
                  <Progress 
                    value={Math.min(100, (req.current / req.required) * 100)} 
                    className="h-2"
                  />
                </div>
              ))}
              <p className="text-xs text-muted-foreground pt-2">
                Meet all requirements to maintain your Guardian status
              </p>
            </CardContent>
          </Card>

          {/* Tier Benefits */}
          <Card className="border-border/50">
            <CardHeader className="pb-3">
              <CardTitle className="flex items-center gap-2 text-base">
                <Award className="w-5 h-5 text-amber-500" />
                Your Benefits
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-2 text-sm">
                <div className="flex items-center gap-2">
                  <CheckCircle2 className="w-4 h-4 text-green-500" />
                  <span>Free Pro subscription</span>
                </div>
                <div className="flex items-center gap-2">
                  <CheckCircle2 className="w-4 h-4 text-green-500" />
                  <span>750 monthly credits</span>
                </div>
                <div className="flex items-center gap-2">
                  <CheckCircle2 className="w-4 h-4 text-green-500" />
                  <span>Priority support</span>
                </div>
                <div className="flex items-center gap-2">
                  <CheckCircle2 className="w-4 h-4 text-green-500" />
                  <span>5% referral revenue share</span>
                </div>
                {tierLevel >= 3 && (
                  <div className="flex items-center gap-2">
                    <CheckCircle2 className="w-4 h-4 text-green-500" />
                    <span>Exclusive merch access</span>
                  </div>
                )}
                {tierLevel >= 4 && (
                  <div className="flex items-center gap-2">
                    <CheckCircle2 className="w-4 h-4 text-green-500" />
                    <span>Quarterly team calls</span>
                  </div>
                )}
              </div>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}
