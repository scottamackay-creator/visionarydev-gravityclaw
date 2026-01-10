import { ReactNode } from "react";
import type { SkillMode } from "@/components/chat/SkillModeSelector";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";
import { Badge } from "@/components/ui/badge";
import { 
  TrendingUp, 
  TrendingDown, 
  Minus,
  Users,
  Eye,
  Clock,
  Zap,
  Shield,
  Search,
  BarChart3,
  Activity,
  Sparkles,
  Target,
  Rocket
} from "lucide-react";
import { cn } from "@/lib/utils";

interface AnalyticsData {
  views: number;
  visitors: number;
  loadTime: number;
  assetSize: number;
  trend: "up" | "down" | "stable";
  trendPercent: number;
  performanceScore: number;
  securityScore: number;
  seoScore: number;
}

interface SkillBasedDashboardProps {
  skillMode: SkillMode;
  analytics?: AnalyticsData;
  projectCount: number;
  tutorialsCompleted: number;
  className?: string;
}

// Tutorial Mode - Simple, encouraging metrics
function TutorialDashboard({ projectCount, tutorialsCompleted }: { projectCount: number; tutorialsCompleted: number }) {
  return (
    <div className="space-y-4">
      <Card className="border-green-500/30 bg-gradient-to-br from-green-500/5 to-emerald-500/5">
        <CardHeader className="pb-3">
          <CardTitle className="text-lg flex items-center gap-2">
            <Sparkles className="w-5 h-5 text-green-500" />
            Your Progress
          </CardTitle>
          <CardDescription>You're doing great! Keep building 🎉</CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="flex items-center justify-between">
            <span className="text-sm">Projects Created</span>
            <Badge variant="secondary" className="text-lg px-3">{projectCount}</Badge>
          </div>
          <div className="flex items-center justify-between">
            <span className="text-sm">Tutorials Completed</span>
            <Badge variant="secondary" className="text-lg px-3">{tutorialsCompleted}</Badge>
          </div>
          <div className="pt-2">
            <p className="text-xs text-muted-foreground">
              Complete tutorials to unlock more features!
            </p>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}

// Beginner Mode - Friendly metrics with explanations
function BeginnerDashboard({ analytics }: { analytics?: AnalyticsData }) {
  return (
    <div className="space-y-4">
      <Card>
        <CardHeader className="pb-3">
          <CardTitle className="text-lg flex items-center gap-2">
            <Target className="w-5 h-5 text-blue-500" />
            Project Health
          </CardTitle>
          <CardDescription>How your project is doing</CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="space-y-2">
            <div className="flex justify-between text-sm">
              <span className="flex items-center gap-1.5">
                <Zap className="w-4 h-4 text-yellow-500" />
                Speed
              </span>
              <span className="font-medium">{analytics?.performanceScore || 100}%</span>
            </div>
            <Progress value={analytics?.performanceScore || 100} className="h-2" />
            <p className="text-xs text-muted-foreground">
              How fast your site loads
            </p>
          </div>

          <div className="space-y-2">
            <div className="flex justify-between text-sm">
              <span className="flex items-center gap-1.5">
                <Shield className="w-4 h-4 text-green-500" />
                Security
              </span>
              <span className="font-medium">{analytics?.securityScore || 100}%</span>
            </div>
            <Progress value={analytics?.securityScore || 100} className="h-2" />
            <p className="text-xs text-muted-foreground">
              How safe your site is
            </p>
          </div>
        </CardContent>
      </Card>

      {analytics && analytics.views > 0 && (
        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="text-lg flex items-center gap-2">
              <Eye className="w-5 h-5 text-purple-500" />
              Visitors
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-3xl font-bold">{analytics.views}</div>
            <p className="text-sm text-muted-foreground">People viewed your site!</p>
          </CardContent>
        </Card>
      )}
    </div>
  );
}

// Pro Mode - Professional analytics dashboard
function ProDashboard({ analytics }: { analytics?: AnalyticsData }) {
  const TrendIcon = analytics?.trend === "up" ? TrendingUp : 
                    analytics?.trend === "down" ? TrendingDown : Minus;
  const trendColor = analytics?.trend === "up" ? "text-green-500" : 
                     analytics?.trend === "down" ? "text-red-500" : "text-muted-foreground";

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-2 gap-3">
        <Card>
          <CardContent className="pt-4">
            <div className="flex items-center justify-between">
              <Eye className="w-4 h-4 text-muted-foreground" />
              {analytics?.trend && (
                <div className={cn("flex items-center gap-1 text-xs", trendColor)}>
                  <TrendIcon className="w-3 h-3" />
                  {analytics.trendPercent}%
                </div>
              )}
            </div>
            <div className="text-2xl font-bold mt-1">{analytics?.views || 0}</div>
            <p className="text-xs text-muted-foreground">Page Views</p>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="pt-4">
            <Users className="w-4 h-4 text-muted-foreground" />
            <div className="text-2xl font-bold mt-1">{analytics?.visitors || 0}</div>
            <p className="text-xs text-muted-foreground">Unique Visitors</p>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="pt-4">
            <Clock className="w-4 h-4 text-muted-foreground" />
            <div className="text-2xl font-bold mt-1">{analytics?.loadTime || 0}ms</div>
            <p className="text-xs text-muted-foreground">Load Time</p>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="pt-4">
            <BarChart3 className="w-4 h-4 text-muted-foreground" />
            <div className="text-2xl font-bold mt-1">
              {analytics?.assetSize ? `${Math.round(analytics.assetSize / 1024)}KB` : "0KB"}
            </div>
            <p className="text-xs text-muted-foreground">Asset Size</p>
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader className="pb-2">
          <CardTitle className="text-sm">Performance Scores</CardTitle>
        </CardHeader>
        <CardContent className="space-y-3">
          <div className="flex items-center gap-3">
            <Zap className="w-4 h-4 text-yellow-500" />
            <Progress value={analytics?.performanceScore || 100} className="flex-1 h-2" />
            <span className="text-sm w-8">{analytics?.performanceScore || 100}</span>
          </div>
          <div className="flex items-center gap-3">
            <Shield className="w-4 h-4 text-green-500" />
            <Progress value={analytics?.securityScore || 100} className="flex-1 h-2" />
            <span className="text-sm w-8">{analytics?.securityScore || 100}</span>
          </div>
          <div className="flex items-center gap-3">
            <Search className="w-4 h-4 text-blue-500" />
            <Progress value={analytics?.seoScore || 100} className="flex-1 h-2" />
            <span className="text-sm w-8">{analytics?.seoScore || 100}</span>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}

// Mad Scientist Mode - All data, experimental features
function MadScientistDashboard({ analytics }: { analytics?: AnalyticsData }) {
  return (
    <div className="space-y-4">
      <Card className="border-purple-500/30 bg-gradient-to-br from-purple-500/5 to-pink-500/5">
        <CardHeader className="pb-2">
          <CardTitle className="text-sm flex items-center gap-2">
            <Rocket className="w-4 h-4 text-purple-500" />
            EXPERIMENTAL METRICS
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-3">
          <div className="grid grid-cols-3 gap-2 text-center">
            <div className="bg-background/50 rounded p-2">
              <div className="text-xs text-muted-foreground">PERF</div>
              <div className="text-lg font-mono font-bold text-green-400">
                {analytics?.performanceScore || 100}
              </div>
            </div>
            <div className="bg-background/50 rounded p-2">
              <div className="text-xs text-muted-foreground">SEC</div>
              <div className="text-lg font-mono font-bold text-blue-400">
                {analytics?.securityScore || 100}
              </div>
            </div>
            <div className="bg-background/50 rounded p-2">
              <div className="text-xs text-muted-foreground">SEO</div>
              <div className="text-lg font-mono font-bold text-yellow-400">
                {analytics?.seoScore || 100}
              </div>
            </div>
          </div>

          <div className="border-t border-border/50 pt-3">
            <div className="flex items-center gap-2 text-xs">
              <Activity className="w-3 h-3 text-green-400 animate-pulse" />
              <span className="text-muted-foreground">Real-time monitoring active</span>
            </div>
          </div>

          <div className="text-xs font-mono bg-background/30 rounded p-2 space-y-1">
            <div className="flex justify-between">
              <span className="text-muted-foreground">views:</span>
              <span>{analytics?.views || 0}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-muted-foreground">visitors:</span>
              <span>{analytics?.visitors || 0}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-muted-foreground">latency:</span>
              <span>{analytics?.loadTime || 0}ms</span>
            </div>
            <div className="flex justify-between">
              <span className="text-muted-foreground">payload:</span>
              <span>{analytics?.assetSize || 0} bytes</span>
            </div>
          </div>
        </CardContent>
      </Card>

      <Card className="border-dashed border-purple-500/30">
        <CardContent className="py-4 text-center">
          <p className="text-xs text-purple-400 font-mono">
            // TODO: Add neural network analytics<br />
            // TODO: Implement quantum optimization<br />
            // TODO: Enable time travel debugging
          </p>
        </CardContent>
      </Card>
    </div>
  );
}

export function SkillBasedDashboard({
  skillMode,
  analytics,
  projectCount,
  tutorialsCompleted,
  className,
}: SkillBasedDashboardProps) {
  return (
    <div className={className}>
      {skillMode === "tutorial" && (
        <TutorialDashboard projectCount={projectCount} tutorialsCompleted={tutorialsCompleted} />
      )}
      {skillMode === "beginner" && <BeginnerDashboard analytics={analytics} />}
      {skillMode === "pro" && <ProDashboard analytics={analytics} />}
      {skillMode === "mad" && <MadScientistDashboard analytics={analytics} />}
    </div>
  );
}
