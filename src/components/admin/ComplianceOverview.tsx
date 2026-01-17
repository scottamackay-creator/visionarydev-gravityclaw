import { useState, useEffect } from "react";
import { Link } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { Skeleton } from "@/components/ui/skeleton";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { 
  Scale, 
  RefreshCw, 
  AlertTriangle, 
  CheckCircle, 
  XCircle, 
  ArrowRight,
  Filter,
  BarChart3,
  Globe,
  Clock,
  Search
} from "lucide-react";
import { toast } from "sonner";
import { motion, AnimatePresence } from "framer-motion";

interface ProjectCompliance {
  id: string;
  title: string;
  latestAudit: {
    id: string;
    score: number | null;
    region: string;
    status: string;
    created_at: string;
    findings_count: number;
    critical_count: number;
  } | null;
}

interface ComplianceStats {
  totalProjects: number;
  auditedProjects: number;
  averageScore: number;
  projectsNeedingAttention: number;
  mostCommonIssues: Array<{ issue: string; count: number }>;
}

export function ComplianceOverview() {
  const { user } = useAuth();
  const [projects, setProjects] = useState<ProjectCompliance[]>([]);
  const [stats, setStats] = useState<ComplianceStats | null>(null);
  const [loading, setLoading] = useState(true);
  const [scanning, setScanningId] = useState<string | null>(null);
  const [filter, setFilter] = useState<"all" | "attention" | "compliant" | "unaudited">("all");
  const [searchQuery, setSearchQuery] = useState("");
  const [regionFilter, setRegionFilter] = useState<string>("all");

  useEffect(() => {
    if (user) {
      fetchProjectsWithCompliance();
    }
  }, [user]);

  const fetchProjectsWithCompliance = async () => {
    if (!user) return;
    setLoading(true);

    try {
      // Fetch all user projects
      const { data: userProjects, error: projectsError } = await supabase
        .from("projects")
        .select("id, title")
        .eq("user_id", user.id)
        .order("updated_at", { ascending: false });

      if (projectsError) throw projectsError;

      // Fetch latest audit for each project
      const projectsWithCompliance: ProjectCompliance[] = await Promise.all(
        (userProjects || []).map(async (project) => {
          const { data: audits } = await supabase
            .from("legal_audits")
            .select("id, score, region, status, created_at, findings")
            .eq("project_id", project.id)
            .eq("status", "completed")
            .order("created_at", { ascending: false })
            .limit(1);

          const latestAudit = audits?.[0];
          const findings = latestAudit?.findings as Array<{ severity?: string }> || [];

          return {
            id: project.id,
            title: project.title,
            latestAudit: latestAudit ? {
              id: latestAudit.id,
              score: latestAudit.score,
              region: latestAudit.region,
              status: latestAudit.status,
              created_at: latestAudit.created_at,
              findings_count: findings.length,
              critical_count: findings.filter(f => f.severity === "critical" || f.severity === "high").length
            } : null
          };
        })
      );

      setProjects(projectsWithCompliance);
      calculateStats(projectsWithCompliance);
    } catch (error) {
      console.error("Error fetching compliance data:", error);
      toast.error("Failed to load compliance data");
    } finally {
      setLoading(false);
    }
  };

  const calculateStats = (projectData: ProjectCompliance[]) => {
    const audited = projectData.filter(p => p.latestAudit);
    const scores = audited.map(p => p.latestAudit!.score || 0);
    const avgScore = scores.length > 0 ? scores.reduce((a, b) => a + b, 0) / scores.length : 0;
    const needAttention = audited.filter(p => (p.latestAudit?.score || 0) < 70);

    // Count issue types based on actual findings data
    const issuesByProject = audited.filter(p => p.latestAudit && p.latestAudit.findings_count > 0);
    
    // Since we only have counts, we estimate common issues based on projects with findings
    const mostCommonIssues = issuesByProject.length > 0 ? [
      { issue: "Compliance Review Needed", count: issuesByProject.length },
      { issue: "Critical/High Findings", count: audited.filter(p => (p.latestAudit?.critical_count || 0) > 0).length }
    ].filter(i => i.count > 0) : [];

    setStats({
      totalProjects: projectData.length,
      auditedProjects: audited.length,
      averageScore: Math.round(avgScore),
      projectsNeedingAttention: needAttention.length,
      mostCommonIssues
    });
  };

  const handleRescan = async (projectId: string, region: string = "EU") => {
    setScanningId(projectId);
    
    try {
      const { error } = await supabase.functions.invoke("agent-lex", {
        body: { action: "audit", data: { region, projectId } }
      });

      if (error) throw error;
      
      toast.success("Audit completed!");
      fetchProjectsWithCompliance();
    } catch (error) {
      console.error("Rescan error:", error);
      toast.error("Failed to run audit");
    } finally {
      setScanningId(null);
    }
  };

  const getScoreBadge = (score: number | null) => {
    if (score === null) return { color: "bg-muted text-muted-foreground", icon: Scale, label: "Not audited" };
    if (score >= 85) return { color: "bg-green-500/20 text-green-500 border-green-500/30", icon: CheckCircle, label: "Compliant" };
    if (score >= 60) return { color: "bg-yellow-500/20 text-yellow-500 border-yellow-500/30", icon: AlertTriangle, label: "Needs attention" };
    return { color: "bg-red-500/20 text-red-500 border-red-500/30", icon: XCircle, label: "Critical" };
  };

  const filteredProjects = projects.filter(project => {
    // Text search
    if (searchQuery && !project.title.toLowerCase().includes(searchQuery.toLowerCase())) {
      return false;
    }

    // Region filter
    if (regionFilter !== "all" && project.latestAudit?.region !== regionFilter) {
      return false;
    }

    // Status filter
    switch (filter) {
      case "attention":
        return project.latestAudit && (project.latestAudit.score || 0) < 70;
      case "compliant":
        return project.latestAudit && (project.latestAudit.score || 0) >= 85;
      case "unaudited":
        return !project.latestAudit;
      default:
        return true;
    }
  });

  if (loading) {
    return (
      <div className="space-y-6">
        <Skeleton className="h-32 w-full" />
        <div className="grid md:grid-cols-3 gap-4">
          {[1, 2, 3].map(i => <Skeleton key={i} className="h-48" />)}
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Stats Overview */}
      {stats && (
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          <Card className="bg-gradient-to-br from-blue-500/10 to-cyan-500/5 border-blue-500/20">
            <CardContent className="p-4">
              <div className="flex items-center gap-3">
                <div className="p-2 bg-blue-500/20 rounded-lg">
                  <BarChart3 className="h-5 w-5 text-blue-500" />
                </div>
                <div>
                  <p className="text-2xl font-bold text-foreground">{stats.totalProjects}</p>
                  <p className="text-xs text-muted-foreground">Total Projects</p>
                </div>
              </div>
            </CardContent>
          </Card>

          <Card className="bg-gradient-to-br from-green-500/10 to-emerald-500/5 border-green-500/20">
            <CardContent className="p-4">
              <div className="flex items-center gap-3">
                <div className="p-2 bg-green-500/20 rounded-lg">
                  <CheckCircle className="h-5 w-5 text-green-500" />
                </div>
                <div>
                  <p className="text-2xl font-bold text-foreground">{stats.averageScore}%</p>
                  <p className="text-xs text-muted-foreground">Avg Score</p>
                </div>
              </div>
            </CardContent>
          </Card>

          <Card className="bg-gradient-to-br from-yellow-500/10 to-orange-500/5 border-yellow-500/20">
            <CardContent className="p-4">
              <div className="flex items-center gap-3">
                <div className="p-2 bg-yellow-500/20 rounded-lg">
                  <AlertTriangle className="h-5 w-5 text-yellow-500" />
                </div>
                <div>
                  <p className="text-2xl font-bold text-foreground">{stats.projectsNeedingAttention}</p>
                  <p className="text-xs text-muted-foreground">Need Attention</p>
                </div>
              </div>
            </CardContent>
          </Card>

          <Card className="bg-gradient-to-br from-purple-500/10 to-pink-500/5 border-purple-500/20">
            <CardContent className="p-4">
              <div className="flex items-center gap-3">
                <div className="p-2 bg-purple-500/20 rounded-lg">
                  <Globe className="h-5 w-5 text-purple-500" />
                </div>
                <div>
                  <p className="text-2xl font-bold text-foreground">{stats.auditedProjects}</p>
                  <p className="text-xs text-muted-foreground">Audited</p>
                </div>
              </div>
            </CardContent>
          </Card>
        </div>
      )}

      {/* Filters */}
      <Card className="border-border/50">
        <CardContent className="p-4">
          <div className="flex flex-wrap items-center gap-3">
            <div className="relative flex-1 min-w-[200px]">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
              <Input
                placeholder="Search projects..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="pl-9"
              />
            </div>

            <Select value={filter} onValueChange={(v) => setFilter(v as typeof filter)}>
              <SelectTrigger className="w-[160px]">
                <Filter className="h-4 w-4 mr-2" />
                <SelectValue placeholder="Filter" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Projects</SelectItem>
                <SelectItem value="attention">Needs Attention</SelectItem>
                <SelectItem value="compliant">Compliant</SelectItem>
                <SelectItem value="unaudited">Not Audited</SelectItem>
              </SelectContent>
            </Select>

            <Select value={regionFilter} onValueChange={setRegionFilter}>
              <SelectTrigger className="w-[120px]">
                <Globe className="h-4 w-4 mr-2" />
                <SelectValue placeholder="Region" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Regions</SelectItem>
                <SelectItem value="EU">EU</SelectItem>
                <SelectItem value="US">US</SelectItem>
                <SelectItem value="UK">UK</SelectItem>
                <SelectItem value="CA">Canada</SelectItem>
                <SelectItem value="AU">Australia</SelectItem>
              </SelectContent>
            </Select>

            <Button 
              variant="outline" 
              size="sm" 
              onClick={fetchProjectsWithCompliance}
              className="gap-2"
            >
              <RefreshCw className="h-4 w-4" />
              Refresh
            </Button>
          </div>
        </CardContent>
      </Card>

      {/* Projects Grid */}
      <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-4">
        <AnimatePresence mode="popLayout">
          {filteredProjects.map((project) => {
            const badge = getScoreBadge(project.latestAudit?.score ?? null);
            const BadgeIcon = badge.icon;

            return (
              <motion.div
                key={project.id}
                initial={{ opacity: 0, scale: 0.95 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0, scale: 0.95 }}
                layout
              >
                <Card className="border-border/50 hover:border-blue-500/30 transition-colors h-full">
                  <CardHeader className="pb-2">
                    <div className="flex items-start justify-between gap-2">
                      <div className="flex-1 min-w-0">
                        <CardTitle className="text-base truncate">{project.title}</CardTitle>
                        {project.latestAudit && (
                          <CardDescription className="flex items-center gap-1.5 mt-1">
                            <Clock className="h-3 w-3" />
                            {new Date(project.latestAudit.created_at).toLocaleDateString()}
                          </CardDescription>
                        )}
                      </div>
                      <Badge variant="outline" className={badge.color}>
                        <BadgeIcon className="h-3 w-3 mr-1" />
                        {badge.label}
                      </Badge>
                    </div>
                  </CardHeader>

                  <CardContent className="space-y-4">
                    {project.latestAudit ? (
                      <>
                        <div className="space-y-2">
                          <div className="flex items-center justify-between text-sm">
                            <span className="text-muted-foreground">Compliance Score</span>
                            <span className="font-bold">{project.latestAudit.score}%</span>
                          </div>
                          <Progress 
                            value={project.latestAudit.score || 0} 
                            className="h-2"
                          />
                        </div>

                        <div className="flex items-center gap-2 text-xs text-muted-foreground">
                          <Badge variant="outline" className="text-xs">
                            {project.latestAudit.region}
                          </Badge>
                          <span>{project.latestAudit.findings_count} findings</span>
                          {project.latestAudit.critical_count > 0 && (
                            <Badge variant="destructive" className="text-xs">
                              {project.latestAudit.critical_count} critical
                            </Badge>
                          )}
                        </div>
                      </>
                    ) : (
                      <div className="text-center py-4">
                        <Scale className="h-8 w-8 text-muted-foreground/30 mx-auto mb-2" />
                        <p className="text-sm text-muted-foreground">Not yet audited</p>
                      </div>
                    )}

                    <div className="flex gap-2">
                      <Button
                        size="sm"
                        variant="outline"
                        className="flex-1 gap-1.5"
                        onClick={() => handleRescan(project.id, project.latestAudit?.region || "EU")}
                        disabled={scanning === project.id}
                      >
                        <RefreshCw className={`h-3 w-3 ${scanning === project.id ? "animate-spin" : ""}`} />
                        {scanning === project.id ? "Scanning..." : "Scan"}
                      </Button>
                      <Button size="sm" variant="ghost" asChild>
                        <Link to={`/chat/${project.id}`}>
                          <ArrowRight className="h-4 w-4" />
                        </Link>
                      </Button>
                    </div>
                  </CardContent>
                </Card>
              </motion.div>
            );
          })}
        </AnimatePresence>
      </div>

      {filteredProjects.length === 0 && (
        <Card className="border-dashed">
          <CardContent className="py-12 text-center">
            <Scale className="h-12 w-12 text-muted-foreground/30 mx-auto mb-4" />
            <h3 className="font-medium text-foreground mb-1">No projects found</h3>
            <p className="text-sm text-muted-foreground">
              {filter !== "all" ? "Try adjusting your filters" : "Create your first project to get started"}
            </p>
          </CardContent>
        </Card>
      )}
    </div>
  );
}
