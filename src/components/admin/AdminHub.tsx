import { Link } from "react-router-dom";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { useAuth } from "@/contexts/AuthContext";
import { 
  Users, 
  Settings, 
  Shield,
  Terminal,
  Ticket,
  Activity,
  Bell,
  FileText,
  Bug,
  UserCheck,
  Bot,
  Scale,
  Code,
  ArrowRight,
  Brain,
  Sparkles,
  Database,
  Zap,
  TrendingUp,
  Folder,
  Crown,
} from "lucide-react";
import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { AdminGrokChat } from "@/components/admin/AdminGrokChat";

interface Stats {
  totalUsers: number;
  totalProjects: number;
  enterpriseUsers: number;
  unacknowledgedAlerts: number;
  proUsers: number;
}

// Agent categories for organized navigation
const agentCategories = [
  {
    name: "Security & Protection",
    color: "text-green-500",
    bgColor: "bg-green-500/10",
    agents: [
      { name: "Neo", path: "/admin/security", icon: Shield, description: "AI security monitoring" },
      { name: "Alexander", path: "/admin/alexander", icon: Shield, description: "Protection curator" },
      { name: "Catalyst", path: "/admin/catalyst", icon: Zap, description: "Performance optimization" },
    ],
  },
  {
    name: "Quality & Review",
    color: "text-blue-500",
    bgColor: "bg-blue-500/10",
    agents: [
      { name: "Jade", path: "/admin/jade", icon: Sparkles, description: "Quality assurance" },
      { name: "Eggburt", path: "/admin/eggburt", icon: Brain, description: "Code review" },
      { name: "Synthetics", path: "/admin/synthetics", icon: Bot, description: "Automated testing" },
    ],
  },
  {
    name: "User Management",
    color: "text-purple-500",
    bgColor: "bg-purple-500/10",
    agents: [
      { name: "Users", path: "/admin/users", icon: Users, description: "User management" },
      { name: "Roles", path: "/admin/roles", icon: UserCheck, description: "Role management" },
      { name: "Bugs", path: "/admin/bugs", icon: Bug, description: "Bug review" },
    ],
  },
  {
    name: "AI Team",
    color: "text-cyan-500",
    bgColor: "bg-cyan-500/10",
    agents: [
      { name: "Commander", path: "/admin/commander", icon: Brain, description: "Task orchestration" },
      { name: "Sage", path: "/admin/sage", icon: Sparkles, description: "Knowledge agent" },
      { name: "Atlas", path: "/admin/atlas", icon: Database, description: "Database optimization" },
      { name: "Aura", path: "/admin/aura", icon: Sparkles, description: "Creative studio" },
    ],
  },
  {
    name: "System",
    color: "text-amber-500",
    bgColor: "bg-amber-500/10",
    agents: [
      { name: "Control Room", path: "/admin/control-room", icon: Terminal, description: "Site modifications" },
      { name: "Settings", path: "/admin/settings", icon: Settings, description: "System settings" },
      { name: "Dev Lab", path: "/admin/dev-lab", icon: Code, description: "Development tools" },
      { name: "Alerts", path: "/admin/alerts", icon: Bell, description: "System alerts" },
    ],
  },
];

export function AdminHub() {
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
        const { data: profiles } = await supabase
          .from("profiles")
          .select("subscription_tier");

        if (profiles) {
          setStats(prev => ({
            ...prev,
            totalUsers: profiles.length,
            enterpriseUsers: profiles.filter(p => p.subscription_tier === 'enterprise').length,
            proUsers: profiles.filter(p => p.subscription_tier === 'pro').length,
          }));
        }

        const { count } = await supabase
          .from("projects")
          .select("*", { count: 'exact', head: true });

        if (count !== null) {
          setStats(prev => ({ ...prev, totalProjects: count }));
        }

        const { count: alertCount } = await supabase
          .from("system_alerts")
          .select("*", { count: 'exact', head: true })
          .eq("acknowledged", false);

        if (alertCount !== null) {
          setStats(prev => ({ ...prev, unacknowledgedAlerts: alertCount }));
        }
      } finally {
        setLoading(false);
      }
    };

    fetchStats();
  }, []);

  const statCards = [
    { title: "Total Users", value: stats.totalUsers, icon: Users, color: "text-primary" },
    { title: "Total Projects", value: stats.totalProjects, icon: Folder, color: "text-secondary" },
    { title: "Enterprise", value: stats.enterpriseUsers, icon: Crown, color: "text-amber-500" },
    { title: "Pro Users", value: stats.proUsers, icon: TrendingUp, color: "text-green-500" },
  ];

  return (
    <div className="space-y-8">
      {/* Quick Stats */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {statCards.map((stat) => (
          <Card key={stat.title} className="border-border/50">
            <CardContent className="p-4 flex items-center gap-4">
              <div className={`p-3 rounded-xl bg-muted ${stat.color}`}>
                <stat.icon className="w-5 h-5" />
              </div>
              <div>
                <p className="text-2xl font-bold text-foreground">
                  {loading ? "..." : stat.value}
                </p>
                <p className="text-sm text-muted-foreground">{stat.title}</p>
              </div>
            </CardContent>
          </Card>
        ))}
      </div>

      {/* AI Assistant */}
      <AdminGrokChat className="mb-6" />

      {/* Agent Categories */}
      <div className="grid gap-6">
        {agentCategories.map((category) => (
          <Card key={category.name} className="border-border/50">
            <CardHeader className="pb-3">
              <CardTitle className={`text-lg ${category.color}`}>
                {category.name}
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-3">
                {category.agents.map((agent) => (
                  <Link key={agent.path} to={agent.path}>
                    <div className={`p-4 rounded-lg border border-border hover:border-primary/50 transition-all group ${category.bgColor}`}>
                      <div className="flex items-center gap-3">
                        <agent.icon className={`w-5 h-5 ${category.color}`} />
                        <div className="min-w-0">
                          <p className="font-medium text-foreground truncate">{agent.name}</p>
                          <p className="text-xs text-muted-foreground truncate">{agent.description}</p>
                        </div>
                        <ArrowRight className="w-4 h-4 text-muted-foreground opacity-0 group-hover:opacity-100 transition-opacity ml-auto" />
                      </div>
                    </div>
                  </Link>
                ))}
              </div>
            </CardContent>
          </Card>
        ))}
      </div>
    </div>
  );
}
