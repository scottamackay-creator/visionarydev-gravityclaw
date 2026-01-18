import { useState, useEffect } from 'react';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Progress } from '@/components/ui/progress';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { 
  Hammer, 
  Play, 
  CheckCircle2, 
  XCircle, 
  Clock, 
  TrendingUp, 
  Lightbulb,
  ExternalLink,
  RefreshCw,
  Calendar,
  Target,
  Zap
} from 'lucide-react';
import { supabase } from '@/integrations/supabase/client';
import { toast } from 'sonner';
import { format } from 'date-fns';

interface BuildStats {
  totalBuilds: number;
  buildsToday: number;
  successfulBuilds: number;
  failedBuilds: number;
  successRate: number;
  avgTestScore: number;
  avgQualityScore: number;
  totalIdeas: number;
  categoryDistribution: Record<string, number>;
}

interface DailyBuild {
  id: string;
  idea_text: string;
  agent_id: string;
  status: string;
  site_name: string | null;
  published_url: string | null;
  test_score: number | null;
  build_quality_score: number | null;
  findings_count: number | null;
  patterns_discovered: string[];
  generation_time_ms: number | null;
  total_time_ms: number | null;
  created_at: string;
  synthetic_app_ideas?: {
    idea: string;
    category: string;
    complexity: string;
  };
}

export function DailyBuildStats() {
  const [stats, setStats] = useState<BuildStats | null>(null);
  const [recentBuilds, setRecentBuilds] = useState<DailyBuild[]>([]);
  const [loading, setLoading] = useState(true);
  const [building, setBuilding] = useState(false);

  const fetchData = async () => {
    setLoading(true);
    try {
      // Fetch stats
      const statsResponse = await supabase.functions.invoke('synthetic-daily-builder', {
        body: { action: 'get_build_stats' }
      });

      if (statsResponse.data?.stats) {
        setStats(statsResponse.data.stats);
      }

      // Fetch recent builds
      const buildsResponse = await supabase.functions.invoke('synthetic-daily-builder', {
        body: { action: 'get_recent_builds', limit: 20 }
      });

      if (buildsResponse.data?.builds) {
        setRecentBuilds(buildsResponse.data.builds);
      }
    } catch (error) {
      console.error('Failed to fetch daily build data:', error);
      toast.error('Failed to load daily build stats');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, []);

  const triggerDailyBuild = async () => {
    setBuilding(true);
    toast.info('Starting daily build...', { duration: 5000 });

    try {
      const response = await supabase.functions.invoke('synthetic-daily-builder', {
        body: { action: 'run_daily_build', agentId: 'manual_trigger' }
      });

      if (response.error) {
        throw response.error;
      }

      if (response.data?.build) {
        toast.success(`Build completed! Score: ${response.data.build.testScore || 'N/A'}`, {
          action: response.data.build.publishedUrl ? {
            label: 'View',
            onClick: () => window.open(response.data.build.publishedUrl, '_blank')
          } : undefined
        });
        fetchData();
      }
    } catch (error) {
      console.error('Build failed:', error);
      toast.error('Build failed. Check logs for details.');
    } finally {
      setBuilding(false);
    }
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'completed': return 'bg-green-500/20 text-green-400';
      case 'failed': return 'bg-red-500/20 text-red-400';
      case 'generating': return 'bg-blue-500/20 text-blue-400';
      case 'publishing': return 'bg-yellow-500/20 text-yellow-400';
      case 'testing': return 'bg-purple-500/20 text-purple-400';
      default: return 'bg-muted text-muted-foreground';
    }
  };

  const getScoreColor = (score: number | null) => {
    if (score === null) return 'text-muted-foreground';
    if (score >= 80) return 'text-green-400';
    if (score >= 60) return 'text-yellow-400';
    return 'text-red-400';
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center py-12">
        <RefreshCw className="w-6 h-6 animate-spin text-primary" />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header with Action */}
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-bold flex items-center gap-2">
            <Hammer className="w-6 h-6 text-primary" />
            Daily App Builder
          </h2>
          <p className="text-muted-foreground">
            Agents build a new app every day to learn and test the platform
          </p>
        </div>
        <div className="flex gap-2">
          <Button variant="outline" onClick={fetchData} disabled={loading}>
            <RefreshCw className={`w-4 h-4 mr-2 ${loading ? 'animate-spin' : ''}`} />
            Refresh
          </Button>
          <Button onClick={triggerDailyBuild} disabled={building}>
            {building ? (
              <>
                <RefreshCw className="w-4 h-4 mr-2 animate-spin" />
                Building...
              </>
            ) : (
              <>
                <Play className="w-4 h-4 mr-2" />
                Trigger Build
              </>
            )}
          </Button>
        </div>
      </div>

      {/* Stats Overview */}
      {stats && (
        <div className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-6 gap-4">
          <Card className="border-border/50">
            <CardContent className="pt-4">
              <div className="flex items-center gap-2 text-muted-foreground text-sm mb-1">
                <Hammer className="w-4 h-4" />
                Total Builds
              </div>
              <div className="text-2xl font-bold">{stats.totalBuilds}</div>
            </CardContent>
          </Card>

          <Card className="border-border/50">
            <CardContent className="pt-4">
              <div className="flex items-center gap-2 text-muted-foreground text-sm mb-1">
                <Calendar className="w-4 h-4" />
                Today
              </div>
              <div className="text-2xl font-bold">{stats.buildsToday}</div>
            </CardContent>
          </Card>

          <Card className="border-border/50">
            <CardContent className="pt-4">
              <div className="flex items-center gap-2 text-muted-foreground text-sm mb-1">
                <Target className="w-4 h-4" />
                Success Rate
              </div>
              <div className="text-2xl font-bold text-green-400">{stats.successRate}%</div>
            </CardContent>
          </Card>

          <Card className="border-border/50">
            <CardContent className="pt-4">
              <div className="flex items-center gap-2 text-muted-foreground text-sm mb-1">
                <TrendingUp className="w-4 h-4" />
                Avg Test Score
              </div>
              <div className={`text-2xl font-bold ${getScoreColor(stats.avgTestScore)}`}>
                {stats.avgTestScore}
              </div>
            </CardContent>
          </Card>

          <Card className="border-border/50">
            <CardContent className="pt-4">
              <div className="flex items-center gap-2 text-muted-foreground text-sm mb-1">
                <Zap className="w-4 h-4" />
                Avg Quality
              </div>
              <div className={`text-2xl font-bold ${getScoreColor(stats.avgQualityScore)}`}>
                {stats.avgQualityScore}
              </div>
            </CardContent>
          </Card>

          <Card className="border-border/50">
            <CardContent className="pt-4">
              <div className="flex items-center gap-2 text-muted-foreground text-sm mb-1">
                <Lightbulb className="w-4 h-4" />
                Ideas Available
              </div>
              <div className="text-2xl font-bold">{stats.totalIdeas}</div>
            </CardContent>
          </Card>
        </div>
      )}

      {/* Category Distribution */}
      {stats && Object.keys(stats.categoryDistribution).length > 0 && (
        <Card className="border-border/50">
          <CardHeader className="pb-3">
            <CardTitle className="text-lg">Category Distribution</CardTitle>
            <CardDescription>Build distribution across app categories (last 30 days)</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="flex flex-wrap gap-2">
              {Object.entries(stats.categoryDistribution).map(([category, count]) => (
                <Badge key={category} variant="secondary" className="text-sm">
                  {category}: {count}
                </Badge>
              ))}
            </div>
          </CardContent>
        </Card>
      )}

      {/* Recent Builds */}
      <Card className="border-border/50">
        <CardHeader className="pb-3">
          <CardTitle className="text-lg">Recent Builds</CardTitle>
          <CardDescription>Latest apps built by synthetic agents</CardDescription>
        </CardHeader>
        <CardContent>
          <Tabs defaultValue="list">
            <TabsList>
              <TabsTrigger value="list">List View</TabsTrigger>
              <TabsTrigger value="gallery">Gallery</TabsTrigger>
            </TabsList>

            <TabsContent value="list">
              <ScrollArea className="h-[400px]">
                <div className="space-y-3">
                  {recentBuilds.length === 0 ? (
                    <p className="text-center text-muted-foreground py-8">
                      No builds yet. Trigger a build to get started!
                    </p>
                  ) : (
                    recentBuilds.map((build) => (
                      <div
                        key={build.id}
                        className="flex items-center justify-between p-3 rounded-lg bg-card border border-border/50 hover:border-border transition-colors"
                      >
                        <div className="flex-1 min-w-0">
                          <div className="flex items-center gap-2 mb-1">
                            <Badge className={getStatusColor(build.status)}>
                              {build.status}
                            </Badge>
                            <span className="text-xs text-muted-foreground">
                              {format(new Date(build.created_at), 'MMM d, HH:mm')}
                            </span>
                          </div>
                          <p className="font-medium truncate">
                            {build.idea_text || build.synthetic_app_ideas?.idea || 'Unknown idea'}
                          </p>
                          <div className="flex items-center gap-4 mt-1 text-sm text-muted-foreground">
                            {build.synthetic_app_ideas?.category && (
                              <span className="capitalize">{build.synthetic_app_ideas.category}</span>
                            )}
                            {build.total_time_ms && (
                              <span className="flex items-center gap-1">
                                <Clock className="w-3 h-3" />
                                {(build.total_time_ms / 1000).toFixed(1)}s
                              </span>
                            )}
                            {build.patterns_discovered?.length > 0 && (
                              <span>{build.patterns_discovered.length} patterns</span>
                            )}
                          </div>
                        </div>

                        <div className="flex items-center gap-4 ml-4">
                          {build.test_score !== null && (
                            <div className="text-center">
                              <div className={`text-lg font-bold ${getScoreColor(build.test_score)}`}>
                                {build.test_score}
                              </div>
                              <div className="text-xs text-muted-foreground">Test</div>
                            </div>
                          )}
                          {build.build_quality_score !== null && (
                            <div className="text-center">
                              <div className={`text-lg font-bold ${getScoreColor(build.build_quality_score)}`}>
                                {build.build_quality_score}
                              </div>
                              <div className="text-xs text-muted-foreground">Quality</div>
                            </div>
                          )}
                          {build.published_url && (
                            <Button
                              variant="ghost"
                              size="sm"
                              onClick={() => window.open(build.published_url!, '_blank')}
                            >
                              <ExternalLink className="w-4 h-4" />
                            </Button>
                          )}
                        </div>
                      </div>
                    ))
                  )}
                </div>
              </ScrollArea>
            </TabsContent>

            <TabsContent value="gallery">
              <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
                {recentBuilds
                  .filter(b => b.status === 'completed' && b.published_url)
                  .map((build) => (
                    <Card
                      key={build.id}
                      className="overflow-hidden cursor-pointer hover:border-primary transition-colors"
                      onClick={() => window.open(build.published_url!, '_blank')}
                    >
                      <div className="aspect-video bg-gradient-to-br from-primary/20 to-secondary/20 flex items-center justify-center">
                        <Hammer className="w-8 h-8 text-primary/50" />
                      </div>
                      <CardContent className="p-3">
                        <p className="text-sm font-medium truncate">
                          {build.synthetic_app_ideas?.idea || build.idea_text}
                        </p>
                        <div className="flex items-center justify-between mt-2 text-xs text-muted-foreground">
                          <Badge variant="outline" className="text-xs capitalize">
                            {build.synthetic_app_ideas?.category || 'app'}
                          </Badge>
                          <span className={getScoreColor(build.test_score)}>
                            {build.test_score ?? '--'}%
                          </span>
                        </div>
                      </CardContent>
                    </Card>
                  ))}
              </div>
            </TabsContent>
          </Tabs>
        </CardContent>
      </Card>
    </div>
  );
}
