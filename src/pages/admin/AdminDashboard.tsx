import { Link } from "react-router-dom";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { useAuth } from "@/contexts/AuthContext";
import { 
  Users, 
  Settings, 
  TrendingUp,
  Folder,
  Crown,
  ArrowRight,
  Shield,
  Terminal,
  Ticket,
  Activity,
  Bell,
  FileText,
  MessageSquare,
  Bug,
  UserCheck,
  Bot,
  Scale
} from "lucide-react";
import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { AdminGrokChat } from "@/components/admin/AdminGrokChat";
import { WorkspaceModeSelector } from "@/components/admin/WorkspaceModeSelector";
import { CloudflareQuickStats } from "@/components/admin/CloudflareQuickStats";
import { Code } from "lucide-react";

interface Stats {
  totalUsers: number;
  totalProjects: number;
  enterpriseUsers: number;
  unacknowledgedAlerts: number;
  proUsers: number;
}

export default function AdminDashboard() {
  const { profile } = useAuth();
  const [stats, setStats] = useState<Stats>({
    totalUsers: 0,
    totalProjects: 0,
    enterpriseUsers: 0,
    proUsers: 0,
    unacknowledgedAlerts: 0,
  });
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchStats = async () => {
      try {
        // Fetch all profiles for stats
        const { data: profiles, error: profilesError } = await supabase
          .from("profiles")
          .select("subscription_tier");

        if (!profilesError && profiles) {
          setStats(prev => ({
            ...prev,
            totalUsers: profiles.length,
            enterpriseUsers: profiles.filter(p => p.subscription_tier === 'enterprise').length,
            proUsers: profiles.filter(p => p.subscription_tier === 'pro').length,
          }));
        }

        // Fetch project count (admin can see all via RLS policy)
        const { count, error: projectsError } = await supabase
          .from("projects")
          .select("*", { count: 'exact', head: true });

        if (!projectsError && count !== null) {
          setStats(prev => ({ ...prev, totalProjects: count }));
        }

        // Fetch unacknowledged alerts count
        const { count: alertCount, error: alertsError } = await supabase
          .from("system_alerts")
          .select("*", { count: 'exact', head: true })
          .eq("acknowledged", false);

        if (!alertsError && alertCount !== null) {
          setStats(prev => ({ ...prev, unacknowledgedAlerts: alertCount }));
        }
      } catch (error) {
        console.error("Error fetching stats:", error);
      } finally {
        setLoading(false);
      }
    };

    fetchStats();
  }, []);

  const statCards = [
    { 
      title: "Total Users", 
      value: stats.totalUsers, 
      icon: Users, 
      color: "text-primary",
      bgColor: "bg-primary/10" 
    },
    { 
      title: "Total Projects", 
      value: stats.totalProjects, 
      icon: Folder, 
      color: "text-secondary",
      bgColor: "bg-secondary/10" 
    },
    { 
      title: "Enterprise Users", 
      value: stats.enterpriseUsers, 
      icon: Crown, 
      color: "text-amber-500",
      bgColor: "bg-amber-500/10" 
    },
    { 
      title: "Pro Users", 
      value: stats.proUsers, 
      icon: TrendingUp, 
      color: "text-green-500",
      bgColor: "bg-green-500/10" 
    },
  ];

  return (
    <div className="min-h-screen bg-background">
      {/* Header */}
      <header className="sticky top-0 z-50 bg-background/80 backdrop-blur-md border-b border-border">
        <div className="container mx-auto px-4 h-16 flex items-center justify-between">
          <div className="flex items-center gap-4">
            <Link to="/" className="flex items-center gap-2">
              <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-primary to-secondary flex items-center justify-center">
                <span className="text-primary-foreground font-bold text-sm">V</span>
              </div>
              <span className="font-bold text-lg text-foreground">VisionaryDev</span>
            </Link>
            <span className="text-muted-foreground">/</span>
            <span className="font-medium text-foreground">Admin</span>
          </div>
          
          <div className="flex items-center gap-4">
            <WorkspaceModeSelector />
            <Button variant="ghost" asChild>
              <Link to="/dashboard">← Back to Dashboard</Link>
            </Button>
          </div>
        </div>
      </header>

      <main className="container mx-auto px-4 py-8">
        {/* Grok Partner Chat - Always at top */}
        <AdminGrokChat className="mb-8" />
        
        <div className="mb-8">
          <h1 className="text-3xl font-bold text-foreground">Admin Dashboard</h1>
          <p className="text-muted-foreground">
            Welcome back, {profile?.display_name || 'Admin'}
          </p>
        </div>

        {/* Stats Grid */}
        <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
          {statCards.map((stat) => (
            <Card key={stat.title} className="border-border/50">
              <CardContent className="pt-6">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm text-muted-foreground">{stat.title}</p>
                    <p className="text-3xl font-bold text-foreground">
                      {loading ? "..." : stat.value}
                    </p>
                  </div>
                  <div className={`p-3 rounded-full ${stat.bgColor}`}>
                    <stat.icon className={`w-6 h-6 ${stat.color}`} />
                  </div>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>

        {/* Quick Actions */}
        <div className="grid md:grid-cols-2 lg:grid-cols-4 gap-6">
          <Card className="border-border/50 hover:border-primary/50 transition-colors">
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Users className="w-5 h-5 text-primary" />
                User Management
              </CardTitle>
              <CardDescription>
                Manage users, roles, and subscription tiers
              </CardDescription>
            </CardHeader>
            <CardContent>
              <Button asChild className="gap-2">
                <Link to="/admin/users">
                  Manage Users
                  <ArrowRight className="w-4 h-4" />
                </Link>
              </Button>
            </CardContent>
          </Card>

          <Card className="border-border/50 hover:border-primary/50 transition-colors">
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Shield className="w-5 h-5 text-green-500" />
                Security Center
              </CardTitle>
              <CardDescription>
                Agent Neo - AI security monitoring
              </CardDescription>
            </CardHeader>
            <CardContent>
              <Button asChild variant="outline" className="gap-2 border-green-500/50 text-green-500 hover:bg-green-500/10">
                <Link to="/admin/security">
                  Open Security
                  <ArrowRight className="w-4 h-4" />
                </Link>
              </Button>
            </CardContent>
          </Card>

          <Card className="border-border/50 hover:border-blue-500/50 transition-colors">
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Scale className="w-5 h-5 text-blue-500" />
                Legal Lab
              </CardTitle>
              <CardDescription>
                Agent Lex - Regional legal compliance auditor
              </CardDescription>
            </CardHeader>
            <CardContent>
              <Button asChild variant="outline" className="gap-2 border-blue-500/50 text-blue-500 hover:bg-blue-500/10">
                <Link to="/admin/legal">
                  Open Legal Lab
                  <ArrowRight className="w-4 h-4" />
                </Link>
              </Button>
            </CardContent>
          </Card>

          <Card className="border-border/50 hover:border-amber-500/50 transition-colors">
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Terminal className="w-5 h-5 text-amber-500" />
                Control Room
              </CardTitle>
              <CardDescription>
                Safe site modifications with AI assistance
              </CardDescription>
            </CardHeader>
            <CardContent>
              <Button asChild variant="outline" className="gap-2 border-amber-500/50 text-amber-500 hover:bg-amber-500/10">
                <Link to="/admin/control-room">
                  Enter Control Room
                  <ArrowRight className="w-4 h-4" />
                </Link>
              </Button>
            </CardContent>
          </Card>

          <Card className="border-border/50 hover:border-primary/50 transition-colors">
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Settings className="w-5 h-5 text-primary" />
                System Settings
              </CardTitle>
              <CardDescription>
                Configure application settings and templates
              </CardDescription>
            </CardHeader>
            <CardContent>
              <Button asChild variant="outline" className="gap-2">
                <Link to="/admin/settings">
                  Open Settings
                  <ArrowRight className="w-4 h-4" />
                </Link>
              </Button>
            </CardContent>
          </Card>

          <Card className="border-border/50 hover:border-purple-500/50 transition-colors">
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Ticket className="w-5 h-5 text-purple-500" />
                Redemption Codes
              </CardTitle>
              <CardDescription>
                Create and manage promotional codes
              </CardDescription>
            </CardHeader>
            <CardContent>
              <Button asChild variant="outline" className="gap-2 border-purple-500/50 text-purple-500 hover:bg-purple-500/10">
                <Link to="/admin/redemption-codes">
                  Manage Codes
                  <ArrowRight className="w-4 h-4" />
                </Link>
              </Button>
            </CardContent>
          </Card>

          {/* System Monitor */}
          <Card className="border-border/50 hover:border-cyan-500/50 transition-colors">
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Activity className="w-5 h-5 text-cyan-500" />
                System Monitor
              </CardTitle>
              <CardDescription>
                Real-time platform health and performance
              </CardDescription>
            </CardHeader>
            <CardContent>
              <Button asChild variant="outline" className="gap-2 border-cyan-500/50 text-cyan-500 hover:bg-cyan-500/10">
                <Link to="/admin/system">
                  View Health
                  <ArrowRight className="w-4 h-4" />
                </Link>
              </Button>
            </CardContent>
          </Card>

          {/* Alerts Center */}
          <Card className="border-border/50 hover:border-red-500/50 transition-colors">
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Bell className="w-5 h-5 text-red-500" />
                Alerts Center
                {stats.unacknowledgedAlerts > 0 && (
                  <Badge variant="destructive" className="ml-2">
                    {stats.unacknowledgedAlerts}
                  </Badge>
                )}
              </CardTitle>
              <CardDescription>
                System alerts and notifications
              </CardDescription>
            </CardHeader>
            <CardContent>
              <Button asChild variant="outline" className="gap-2 border-red-500/50 text-red-500 hover:bg-red-500/10">
                <Link to="/admin/alerts">
                  View Alerts
                  <ArrowRight className="w-4 h-4" />
                </Link>
              </Button>
            </CardContent>
          </Card>

          {/* Audit Logs */}
          <Card className="border-border/50 hover:border-blue-500/50 transition-colors">
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <FileText className="w-5 h-5 text-blue-500" />
                Audit Logs
              </CardTitle>
              <CardDescription>
                Browse all system activity logs
              </CardDescription>
            </CardHeader>
            <CardContent>
              <Button asChild variant="outline" className="gap-2 border-blue-500/50 text-blue-500 hover:bg-blue-500/10">
                <Link to="/admin/audit">
                  View Logs
                  <ArrowRight className="w-4 h-4" />
                </Link>
              </Button>
            </CardContent>
          </Card>

          {/* Dev Lab */}
          <Card className="border-border/50 hover:border-emerald-500/50 transition-colors">
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Code className="w-5 h-5 text-emerald-500" />
                Dev Lab
              </CardTitle>
              <CardDescription>
                Experimental development environment
              </CardDescription>
            </CardHeader>
            <CardContent>
              <Button asChild variant="outline" className="gap-2 border-emerald-500/50 text-emerald-500 hover:bg-emerald-500/10">
                <Link to="/admin/dev-lab">
                  Open Lab
                  <ArrowRight className="w-4 h-4" />
                </Link>
              </Button>
            </CardContent>
          </Card>

          {/* Role Management */}
          <Card className="border-border/50 hover:border-purple-500/50 transition-colors">
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <UserCheck className="w-5 h-5 text-purple-500" />
                Role Management
              </CardTitle>
              <CardDescription>
                Manage Moderators and Testers
              </CardDescription>
            </CardHeader>
            <CardContent>
              <Button asChild variant="outline" className="gap-2 border-purple-500/50 text-purple-500 hover:bg-purple-500/10">
                <Link to="/admin/roles">
                  Manage Roles
                  <ArrowRight className="w-4 h-4" />
                </Link>
              </Button>
            </CardContent>
          </Card>

          {/* Bug Review */}
          <Card className="border-border/50 hover:border-cyan-500/50 transition-colors">
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Bug className="w-5 h-5 text-cyan-500" />
                Bug Review
              </CardTitle>
              <CardDescription>
                Review tester bug reports
              </CardDescription>
            </CardHeader>
            <CardContent>
              <Button asChild variant="outline" className="gap-2 border-cyan-500/50 text-cyan-500 hover:bg-cyan-500/10">
                <Link to="/admin/bugs">
                  Review Bugs
                  <ArrowRight className="w-4 h-4" />
                </Link>
              </Button>
            </CardContent>
          </Card>

          {/* Synthetic Lab */}
          <Card className="border-border/50 hover:border-pink-500/50 transition-colors">
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Bot className="w-5 h-5 text-pink-500" />
                Synthetic Lab
              </CardTitle>
              <CardDescription>
                AI agents that test user sites before launch
              </CardDescription>
            </CardHeader>
            <CardContent>
              <Button asChild variant="outline" className="gap-2 border-pink-500/50 text-pink-500 hover:bg-pink-500/10">
                <Link to="/admin/synthetics">
                  Open Lab
                  <ArrowRight className="w-4 h-4" />
                </Link>
              </Button>
            </CardContent>
          </Card>

          {/* Cloudflare Usage Widget */}
          <CloudflareQuickStats />
        </div>
      </main>
    </div>
  );
}
