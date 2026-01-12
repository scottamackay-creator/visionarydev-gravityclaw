import { useState, useEffect } from "react";
import { useAuth } from "@/contexts/AuthContext";
import { supabase } from "@/integrations/supabase/client";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Progress } from "@/components/ui/progress";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import {
  AreaChart,
  Area,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  BarChart,
  Bar,
  PieChart,
  Pie,
  Cell,
} from "recharts";
import {
  TrendingUp,
  MessageSquare,
  Folder,
  Coins,
  Calendar,
  Zap,
  Target,
  Award,
  Clock,
} from "lucide-react";
import { format, subDays, startOfDay, endOfDay } from "date-fns";

interface UsageStats {
  totalProjects: number;
  publishedProjects: number;
  totalMessages: number;
  creditsUsed: number;
  creditsRemaining: number;
  streakDays: number;
  level: number;
  xp: number;
  dailyUsage: { date: string; credits: number; messages: number }[];
  projectBreakdown: { name: string; value: number }[];
  activityByHour: { hour: string; activity: number }[];
}

const COLORS = ["hsl(var(--primary))", "hsl(var(--secondary))", "#10B981", "#F59E0B", "#EF4444"];

export function UserAnalyticsDashboard() {
  const { user, profile } = useAuth();
  const [stats, setStats] = useState<UsageStats | null>(null);
  const [loading, setLoading] = useState(true);
  const [timeRange, setTimeRange] = useState<"7d" | "30d" | "90d">("30d");

  useEffect(() => {
    if (user) {
      fetchStats();
    }
  }, [user, timeRange]);

  const fetchStats = async () => {
    if (!user) return;
    setLoading(true);

    try {
      const daysBack = timeRange === "7d" ? 7 : timeRange === "30d" ? 30 : 90;
      const startDate = subDays(new Date(), daysBack);

      // Fetch projects
      const { data: projects } = await supabase
        .from("projects")
        .select("id, is_published, created_at")
        .eq("user_id", user.id);

      // Fetch chat messages count
      const { data: sessions } = await supabase
        .from("chat_sessions")
        .select("id")
        .eq("user_id", user.id);

      let totalMessages = 0;
      if (sessions && sessions.length > 0) {
        const sessionIds = sessions.map(s => s.id);
        const { count } = await supabase
          .from("chat_messages")
          .select("*", { count: "exact", head: true })
          .in("session_id", sessionIds);
        totalMessages = count || 0;
      }

      // Fetch credit transactions for usage chart
      const { data: transactions } = await supabase
        .from("credit_transactions")
        .select("amount, created_at, type")
        .eq("user_id", user.id)
        .gte("created_at", startDate.toISOString())
        .order("created_at", { ascending: true });

      // Process daily usage data
      const dailyMap = new Map<string, { credits: number; messages: number }>();
      for (let i = 0; i <= daysBack; i++) {
        const date = format(subDays(new Date(), daysBack - i), "MMM dd");
        dailyMap.set(date, { credits: 0, messages: 0 });
      }

      transactions?.forEach(t => {
        if (t.type === "consumption") {
          const date = format(new Date(t.created_at), "MMM dd");
          const existing = dailyMap.get(date) || { credits: 0, messages: 0 };
          dailyMap.set(date, {
            credits: existing.credits + Math.abs(t.amount),
            messages: existing.messages + 1,
          });
        }
      });

      const dailyUsage = Array.from(dailyMap.entries()).map(([date, data]) => ({
        date,
        ...data,
      }));

      // Calculate credits used
      const creditsUsed = transactions
        ?.filter(t => t.type === "consumption")
        .reduce((sum, t) => sum + Math.abs(t.amount), 0) || 0;

      // Project type breakdown
      const projectBreakdown = [
        { name: "Published", value: projects?.filter(p => p.is_published).length || 0 },
        { name: "Draft", value: projects?.filter(p => !p.is_published).length || 0 },
      ];

      // Activity by hour (mock for now - would need timestamp analysis)
      const activityByHour = Array.from({ length: 24 }, (_, i) => ({
        hour: `${i.toString().padStart(2, "0")}:00`,
        activity: Math.floor(Math.random() * 10) + 1,
      }));

      // Fetch profile stats directly from database for additional fields
      const { data: profileData } = await supabase
        .from("profiles")
        .select("credits_balance, streak_days, level, xp_points")
        .eq("user_id", user.id)
        .single();

      setStats({
        totalProjects: projects?.length || 0,
        publishedProjects: projects?.filter(p => p.is_published).length || 0,
        totalMessages,
        creditsUsed,
        creditsRemaining: profileData?.credits_balance || 0,
        streakDays: profileData?.streak_days || 0,
        level: profileData?.level || 1,
        xp: profileData?.xp_points || 0,
        dailyUsage,
        projectBreakdown,
        activityByHour,
      });
    } catch (error) {
      console.error("Error fetching analytics:", error);
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return (
      <div className="space-y-6">
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          {[1, 2, 3, 4].map(i => (
            <Card key={i}>
              <CardContent className="pt-6">
                <Skeleton className="h-8 w-20 mb-2" />
                <Skeleton className="h-4 w-24" />
              </CardContent>
            </Card>
          ))}
        </div>
        <Skeleton className="h-[300px]" />
      </div>
    );
  }

  if (!stats) return null;

  const xpToNextLevel = (stats.level + 1) * 100;
  const xpProgress = (stats.xp % 100) / 100 * 100;

  return (
    <div className="space-y-6">
      {/* Time Range Selector */}
      <div className="flex justify-between items-center">
        <h2 className="text-xl font-bold">Your Analytics</h2>
        <Tabs value={timeRange} onValueChange={(v) => setTimeRange(v as typeof timeRange)}>
          <TabsList>
            <TabsTrigger value="7d">7 Days</TabsTrigger>
            <TabsTrigger value="30d">30 Days</TabsTrigger>
            <TabsTrigger value="90d">90 Days</TabsTrigger>
          </TabsList>
        </Tabs>
      </div>

      {/* Stats Grid */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <Card>
          <CardContent className="pt-6">
            <div className="flex items-center gap-2 mb-2">
              <Folder className="w-4 h-4 text-primary" />
              <span className="text-2xl font-bold">{stats.totalProjects}</span>
            </div>
            <p className="text-sm text-muted-foreground">Total Projects</p>
            <Badge variant="secondary" className="mt-2">
              {stats.publishedProjects} published
            </Badge>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="pt-6">
            <div className="flex items-center gap-2 mb-2">
              <MessageSquare className="w-4 h-4 text-secondary" />
              <span className="text-2xl font-bold">{stats.totalMessages.toLocaleString()}</span>
            </div>
            <p className="text-sm text-muted-foreground">AI Messages</p>
            <div className="flex items-center gap-1 mt-2 text-xs text-muted-foreground">
              <TrendingUp className="w-3 h-3 text-green-500" />
              Active builder
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="pt-6">
            <div className="flex items-center gap-2 mb-2">
              <Coins className="w-4 h-4 text-amber-500" />
              <span className="text-2xl font-bold">{stats.creditsUsed.toLocaleString()}</span>
            </div>
            <p className="text-sm text-muted-foreground">Credits Used</p>
            <p className="text-xs text-muted-foreground mt-2">
              {stats.creditsRemaining.toLocaleString()} remaining
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="pt-6">
            <div className="flex items-center gap-2 mb-2">
              <Zap className="w-4 h-4 text-orange-500" />
              <span className="text-2xl font-bold">{stats.streakDays}</span>
            </div>
            <p className="text-sm text-muted-foreground">Day Streak 🔥</p>
            <div className="flex items-center gap-1 mt-2">
              <Award className="w-3 h-3 text-primary" />
              <span className="text-xs">Level {stats.level}</span>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* XP Progress */}
      <Card>
        <CardContent className="pt-6">
          <div className="flex items-center justify-between mb-2">
            <div className="flex items-center gap-2">
              <Target className="w-5 h-5 text-primary" />
              <span className="font-medium">Level {stats.level} Progress</span>
            </div>
            <span className="text-sm text-muted-foreground">
              {stats.xp % 100} / 100 XP
            </span>
          </div>
          <Progress value={xpProgress} className="h-3" />
          <p className="text-xs text-muted-foreground mt-2">
            {100 - (stats.xp % 100)} XP to Level {stats.level + 1}
          </p>
        </CardContent>
      </Card>

      {/* Usage Chart */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <TrendingUp className="w-5 h-5" />
            Credit Usage Over Time
          </CardTitle>
          <CardDescription>Your AI usage patterns</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="h-[300px]">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={stats.dailyUsage}>
                <defs>
                  <linearGradient id="colorCredits" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="hsl(var(--primary))" stopOpacity={0.3} />
                    <stop offset="95%" stopColor="hsl(var(--primary))" stopOpacity={0} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" className="stroke-muted" />
                <XAxis 
                  dataKey="date" 
                  className="text-xs fill-muted-foreground"
                  tick={{ fontSize: 12 }}
                />
                <YAxis 
                  className="text-xs fill-muted-foreground"
                  tick={{ fontSize: 12 }}
                />
                <Tooltip
                  contentStyle={{
                    backgroundColor: "hsl(var(--card))",
                    border: "1px solid hsl(var(--border))",
                    borderRadius: "8px",
                  }}
                />
                <Area
                  type="monotone"
                  dataKey="credits"
                  stroke="hsl(var(--primary))"
                  strokeWidth={2}
                  fill="url(#colorCredits)"
                  name="Credits Used"
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </CardContent>
      </Card>

      {/* Bottom Grid */}
      <div className="grid md:grid-cols-2 gap-6">
        {/* Project Breakdown */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Folder className="w-5 h-5" />
              Project Status
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="h-[200px]">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={stats.projectBreakdown}
                    cx="50%"
                    cy="50%"
                    innerRadius={60}
                    outerRadius={80}
                    paddingAngle={5}
                    dataKey="value"
                  >
                    {stats.projectBreakdown.map((entry, index) => (
                      <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                    ))}
                  </Pie>
                  <Tooltip />
                </PieChart>
              </ResponsiveContainer>
            </div>
            <div className="flex justify-center gap-4 mt-4">
              {stats.projectBreakdown.map((entry, index) => (
                <div key={entry.name} className="flex items-center gap-2">
                  <div
                    className="w-3 h-3 rounded-full"
                    style={{ backgroundColor: COLORS[index % COLORS.length] }}
                  />
                  <span className="text-sm">
                    {entry.name}: {entry.value}
                  </span>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>

        {/* Activity Insights */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Clock className="w-5 h-5" />
              Activity Insights
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              <div className="flex items-center justify-between p-3 rounded-lg bg-muted/50">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-full bg-primary/10 flex items-center justify-center">
                    <Calendar className="w-5 h-5 text-primary" />
                  </div>
                  <div>
                    <p className="font-medium">Most Active Day</p>
                    <p className="text-sm text-muted-foreground">Saturday</p>
                  </div>
                </div>
              </div>

              <div className="flex items-center justify-between p-3 rounded-lg bg-muted/50">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-full bg-secondary/10 flex items-center justify-center">
                    <Clock className="w-5 h-5 text-secondary" />
                  </div>
                  <div>
                    <p className="font-medium">Peak Hours</p>
                    <p className="text-sm text-muted-foreground">2 PM - 6 PM</p>
                  </div>
                </div>
              </div>

              <div className="flex items-center justify-between p-3 rounded-lg bg-muted/50">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-full bg-green-500/10 flex items-center justify-center">
                    <Zap className="w-5 h-5 text-green-500" />
                  </div>
                  <div>
                    <p className="font-medium">Avg. Credits/Day</p>
                    <p className="text-sm text-muted-foreground">
                      {Math.round(stats.creditsUsed / (timeRange === "7d" ? 7 : timeRange === "30d" ? 30 : 90))}
                    </p>
                  </div>
                </div>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
