import { useState } from "react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { 
  Bot, 
  BarChart3, 
  Calendar, 
  Shield, 
  Activity, 
  AlertTriangle,
  CheckCircle,
  Clock,
  RefreshCw
} from "lucide-react";
import { useSyntheticAdminControls } from "@/hooks/useSyntheticAdminControls";
import { AgentManagement } from "./AgentManagement";
import { TestScheduler } from "./TestScheduler";
import { CrossProjectAnalytics } from "./CrossProjectAnalytics";
import { format } from "date-fns";

export function AdminSyntheticsDashboard() {
  const { 
    isAdmin, 
    loading, 
    stats, 
    allProjectTests, 
    schedules,
    agentMetrics,
    fetchStats,
    fetchAllProjectTests,
    runAdminTest
  } = useSyntheticAdminControls();

  const [refreshing, setRefreshing] = useState(false);

  const handleRefresh = async () => {
    setRefreshing(true);
    await Promise.all([fetchStats(), fetchAllProjectTests()]);
    setRefreshing(false);
  };

  if (!isAdmin) {
    return (
      <div className="flex items-center justify-center h-64">
        <p className="text-muted-foreground">Admin access required</p>
      </div>
    );
  }

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <RefreshCw className="w-6 h-6 animate-spin text-primary" />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold flex items-center gap-2">
            <Bot className="w-6 h-6 text-primary" />
            Synthetic Testing Command Center
          </h1>
          <p className="text-muted-foreground">
            Monitor and control AI testing agents across all projects
          </p>
        </div>
        <Button 
          variant="outline" 
          onClick={handleRefresh}
          disabled={refreshing}
        >
          <RefreshCw className={`w-4 h-4 mr-2 ${refreshing ? 'animate-spin' : ''}`} />
          Refresh
        </Button>
      </div>

      {/* Stats Overview */}
      <div className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-7 gap-4">
        <Card>
          <CardContent className="pt-4">
            <div className="text-2xl font-bold">{stats?.total_runs || 0}</div>
            <p className="text-xs text-muted-foreground">Total Runs</p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="pt-4">
            <div className="text-2xl font-bold text-primary">{stats?.runs_today || 0}</div>
            <p className="text-xs text-muted-foreground">Today</p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="pt-4">
            <div className="text-2xl font-bold">{Math.round(stats?.avg_score || 0)}%</div>
            <p className="text-xs text-muted-foreground">Avg Score</p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="pt-4">
            <div className="text-2xl font-bold">{stats?.total_findings || 0}</div>
            <p className="text-xs text-muted-foreground">Findings</p>
          </CardContent>
        </Card>
        <Card className="border-destructive/50">
          <CardContent className="pt-4">
            <div className="text-2xl font-bold text-destructive">{stats?.critical_findings || 0}</div>
            <p className="text-xs text-muted-foreground">Critical</p>
          </CardContent>
        </Card>
        <Card className="border-green-500/50">
          <CardContent className="pt-4">
            <div className="text-2xl font-bold text-green-500">{stats?.certified_projects || 0}</div>
            <p className="text-xs text-muted-foreground">Certified</p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="pt-4">
            <div className="text-2xl font-bold">{stats?.scheduled_tests || 0}</div>
            <p className="text-xs text-muted-foreground">Scheduled</p>
          </CardContent>
        </Card>
      </div>

      {/* Main Tabs */}
      <Tabs defaultValue="tests" className="space-y-4">
        <TabsList className="grid grid-cols-4 w-full max-w-2xl">
          <TabsTrigger value="tests" className="gap-2">
            <Activity className="w-4 h-4" />
            All Tests
          </TabsTrigger>
          <TabsTrigger value="agents" className="gap-2">
            <Bot className="w-4 h-4" />
            Agents
          </TabsTrigger>
          <TabsTrigger value="schedules" className="gap-2">
            <Calendar className="w-4 h-4" />
            Schedules
          </TabsTrigger>
          <TabsTrigger value="analytics" className="gap-2">
            <BarChart3 className="w-4 h-4" />
            Analytics
          </TabsTrigger>
        </TabsList>

        {/* All Tests Tab */}
        <TabsContent value="tests" className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle>Recent Test Runs Across All Projects</CardTitle>
              <CardDescription>
                View and manage synthetic test runs for all user projects
              </CardDescription>
            </CardHeader>
            <CardContent>
              <div className="space-y-3">
                {allProjectTests.length === 0 ? (
                  <p className="text-center text-muted-foreground py-8">
                    No test runs found
                  </p>
                ) : (
                  allProjectTests.map((test) => (
                    <div 
                      key={test.run_id}
                      className="flex items-center justify-between p-3 rounded-lg border bg-card hover:bg-muted/50 transition-colors"
                    >
                      <div className="flex items-center gap-4">
                        {test.status === 'completed' ? (
                          <CheckCircle className="w-5 h-5 text-green-500" />
                        ) : test.status === 'failed' ? (
                          <AlertTriangle className="w-5 h-5 text-destructive" />
                        ) : (
                          <Clock className="w-5 h-5 text-yellow-500 animate-pulse" />
                        )}
                        <div>
                          <p className="font-medium">{test.project_title || 'Unknown Project'}</p>
                          <p className="text-xs text-muted-foreground">
                            {format(new Date(test.created_at), 'MMM d, yyyy HH:mm')}
                          </p>
                        </div>
                      </div>
                      <div className="flex items-center gap-4">
                        <Badge 
                          variant={
                            test.final_score >= 80 ? 'default' :
                            test.final_score >= 60 ? 'secondary' : 'destructive'
                          }
                        >
                          {test.final_score || 0}%
                        </Badge>
                        <Badge variant="outline">
                          {test.findings_count} findings
                        </Badge>
                        <Button 
                          size="sm" 
                          variant="ghost"
                          onClick={() => runAdminTest(test.project_id)}
                        >
                          Re-run
                        </Button>
                      </div>
                    </div>
                  ))
                )}
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        {/* Agents Tab */}
        <TabsContent value="agents">
          <AgentManagement metrics={agentMetrics} />
        </TabsContent>

        {/* Schedules Tab */}
        <TabsContent value="schedules">
          <TestScheduler schedules={schedules} />
        </TabsContent>

        {/* Analytics Tab */}
        <TabsContent value="analytics">
          <CrossProjectAnalytics 
            tests={allProjectTests} 
            agentMetrics={agentMetrics}
          />
        </TabsContent>
      </Tabs>
    </div>
  );
}