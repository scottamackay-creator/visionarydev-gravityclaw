import { useMemo, useState, useEffect } from "react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { 
  BarChart, 
  Bar, 
  XAxis, 
  YAxis, 
  CartesianGrid, 
  Tooltip, 
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell,
  LineChart,
  Line,
  Legend
} from "recharts";
import { 
  BarChart3, 
  TrendingUp, 
  PieChart as PieIcon,
  Activity,
  Loader2
} from "lucide-react";
import { format, subDays, startOfDay } from "date-fns";
import { useSyntheticAdminControls } from "@/hooks/useSyntheticAdminControls";

interface ProjectTestResult {
  run_id: string;
  project_id: string;
  project_title: string;
  project_owner_id: string;
  status: string;
  final_score: number;
  findings_count: number;
  created_at: string;
  completed_at: string;
}

interface AgentMetrics {
  agent_id: string;
  tests_run: number;
  bugs_found: number;
  false_positives: number;
}

interface CrossProjectAnalyticsProps {
  tests?: ProjectTestResult[];
  agentMetrics?: AgentMetrics[];
}

const COLORS = ['#10b981', '#3b82f6', '#f59e0b', '#ef4444', '#8b5cf6'];

export function CrossProjectAnalytics({ tests: externalTests, agentMetrics: externalMetrics }: CrossProjectAnalyticsProps = {}) {
  const { allProjectTests, agentMetrics: fetchedMetrics, loading } = useSyntheticAdminControls();
  
  const tests = externalTests || allProjectTests;
  const agentMetrics = externalMetrics || fetchedMetrics;
  // Score distribution data
  const scoreDistribution = useMemo(() => {
    const ranges = [
      { name: '90-100', min: 90, max: 100, count: 0, color: '#10b981' },
      { name: '70-89', min: 70, max: 89, count: 0, color: '#3b82f6' },
      { name: '50-69', min: 50, max: 69, count: 0, color: '#f59e0b' },
      { name: '30-49', min: 30, max: 49, count: 0, color: '#f97316' },
      { name: '0-29', min: 0, max: 29, count: 0, color: '#ef4444' }
    ];

    tests.forEach(test => {
      const score = test.final_score || 0;
      const range = ranges.find(r => score >= r.min && score <= r.max);
      if (range) range.count++;
    });

    return ranges.filter(r => r.count > 0);
  }, [tests]);

  // Daily test trend (last 7 days)
  const dailyTrend = useMemo(() => {
    const days = Array.from({ length: 7 }, (_, i) => {
      const date = startOfDay(subDays(new Date(), 6 - i));
      return {
        date: format(date, 'MMM d'),
        fullDate: date,
        tests: 0,
        avgScore: 0,
        totalScore: 0
      };
    });

    tests.forEach(test => {
      const testDate = startOfDay(new Date(test.created_at));
      const dayData = days.find(d => d.fullDate.getTime() === testDate.getTime());
      if (dayData) {
        dayData.tests++;
        dayData.totalScore += test.final_score || 0;
      }
    });

    return days.map(d => ({
      date: d.date,
      tests: d.tests,
      avgScore: d.tests > 0 ? Math.round(d.totalScore / d.tests) : 0
    }));
  }, [tests]);

  // Agent performance data
  const agentPerformance = useMemo(() => {
    return agentMetrics.map(m => ({
      name: m.agent_id.replace(/_/g, ' ').replace(/bot/g, '').trim(),
      tests: m.tests_run,
      bugs: m.bugs_found,
      falsePositives: m.false_positives,
      accuracy: m.tests_run > 0 
        ? Math.round(((m.bugs_found - m.false_positives) / Math.max(m.bugs_found, 1)) * 100)
        : 100
    }));
  }, [agentMetrics]);

  // Top projects by test count
  const topProjects = useMemo(() => {
    const projectCounts: Record<string, { title: string; count: number; avgScore: number; totalScore: number }> = {};
    
    tests.forEach(test => {
      if (!projectCounts[test.project_id]) {
        projectCounts[test.project_id] = {
          title: test.project_title || 'Unknown',
          count: 0,
          avgScore: 0,
          totalScore: 0
        };
      }
      projectCounts[test.project_id].count++;
      projectCounts[test.project_id].totalScore += test.final_score || 0;
    });

    return Object.entries(projectCounts)
      .map(([id, data]) => ({
        id,
        title: data.title,
        tests: data.count,
        avgScore: Math.round(data.totalScore / data.count)
      }))
      .sort((a, b) => b.tests - a.tests)
      .slice(0, 5);
  }, [tests]);

  return (
    <div className="space-y-6">
      {/* Charts Row */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Daily Trend */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-base">
              <TrendingUp className="w-4 h-4" />
              Test Activity (Last 7 Days)
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="h-64">
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={dailyTrend}>
                  <CartesianGrid strokeDasharray="3 3" className="stroke-muted" />
                  <XAxis dataKey="date" className="text-xs" />
                  <YAxis yAxisId="left" className="text-xs" />
                  <YAxis yAxisId="right" orientation="right" domain={[0, 100]} className="text-xs" />
                  <Tooltip 
                    contentStyle={{ 
                      backgroundColor: 'hsl(var(--card))',
                      border: '1px solid hsl(var(--border))'
                    }}
                  />
                  <Legend />
                  <Bar yAxisId="left" dataKey="tests" fill="hsl(var(--primary))" name="Tests Run" />
                  <Line 
                    yAxisId="right" 
                    type="monotone" 
                    dataKey="avgScore" 
                    stroke="#10b981" 
                    strokeWidth={2}
                    name="Avg Score"
                  />
                </LineChart>
              </ResponsiveContainer>
            </div>
          </CardContent>
        </Card>

        {/* Score Distribution */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-base">
              <PieIcon className="w-4 h-4" />
              Score Distribution
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="h-64 flex items-center">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={scoreDistribution}
                    cx="50%"
                    cy="50%"
                    innerRadius={60}
                    outerRadius={80}
                    paddingAngle={2}
                    dataKey="count"
                    label={({ name, percent }) => `${name}: ${(percent * 100).toFixed(0)}%`}
                  >
                    {scoreDistribution.map((entry, index) => (
                      <Cell key={`cell-${index}`} fill={entry.color} />
                    ))}
                  </Pie>
                  <Tooltip 
                    contentStyle={{ 
                      backgroundColor: 'hsl(var(--card))',
                      border: '1px solid hsl(var(--border))'
                    }}
                  />
                </PieChart>
              </ResponsiveContainer>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Agent Performance & Top Projects */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Agent Performance */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-base">
              <Activity className="w-4 h-4" />
              Agent Performance
            </CardTitle>
            <CardDescription>
              Bug detection and accuracy by agent
            </CardDescription>
          </CardHeader>
          <CardContent>
            <div className="h-64">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={agentPerformance} layout="vertical">
                  <CartesianGrid strokeDasharray="3 3" className="stroke-muted" />
                  <XAxis type="number" className="text-xs" />
                  <YAxis type="category" dataKey="name" width={80} className="text-xs" />
                  <Tooltip 
                    contentStyle={{ 
                      backgroundColor: 'hsl(var(--card))',
                      border: '1px solid hsl(var(--border))'
                    }}
                  />
                  <Legend />
                  <Bar dataKey="bugs" fill="#ef4444" name="Bugs Found" />
                  <Bar dataKey="falsePositives" fill="#f59e0b" name="False Positives" />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </CardContent>
        </Card>

        {/* Top Projects */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-base">
              <BarChart3 className="w-4 h-4" />
              Most Tested Projects
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-3">
              {topProjects.length === 0 ? (
                <p className="text-center text-muted-foreground py-8">
                  No test data yet
                </p>
              ) : (
                topProjects.map((project, index) => (
                  <div 
                    key={project.id}
                    className="flex items-center justify-between p-3 rounded-lg bg-muted/50"
                  >
                    <div className="flex items-center gap-3">
                      <span className="text-lg font-bold text-muted-foreground">
                        #{index + 1}
                      </span>
                      <div>
                        <p className="font-medium truncate max-w-[200px]">
                          {project.title}
                        </p>
                        <p className="text-xs text-muted-foreground">
                          {project.tests} test{project.tests !== 1 ? 's' : ''}
                        </p>
                      </div>
                    </div>
                    <Badge 
                      variant={
                        project.avgScore >= 80 ? 'default' :
                        project.avgScore >= 60 ? 'secondary' : 'destructive'
                      }
                    >
                      Avg: {project.avgScore}%
                    </Badge>
                  </div>
                ))
              )}
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}