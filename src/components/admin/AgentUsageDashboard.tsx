import { useState } from "react";
import { useAgentUsage } from "@/hooks/useAgentUsage";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, BarChart, Bar } from "recharts";
import { Activity, Zap, Clock, AlertTriangle, RefreshCw, Bot, Brain } from "lucide-react";
import { format } from "date-fns";

const AGENT_TYPES = [
  { value: "all", label: "All Types" },
  { value: "domain", label: "Domain Agents" },
  { value: "review_board", label: "Review Board" },
  { value: "synthetic", label: "Synthetic Agents" },
  { value: "orchestrator", label: "Orchestrators" }
];

const DATE_RANGES = [
  { value: 1, label: "Last 24 hours" },
  { value: 4, label: "Last 4 days" },
  { value: 7, label: "Last 7 days" },
  { value: 14, label: "Last 14 days" },
  { value: 30, label: "Last 30 days" }
];

export function AgentUsageDashboard() {
  const [selectedType, setSelectedType] = useState<string>("all");
  const { 
    agentMetrics, 
    dailyUsage, 
    summary, 
    isLoading, 
    refetch,
    dateRange,
    setDateRange 
  } = useAgentUsage({
    days: 4,
    agentType: selectedType === "all" ? undefined : selectedType
  });

  const formatMs = (ms: number) => {
    if (ms < 1000) return `${ms}ms`;
    return `${(ms / 1000).toFixed(1)}s`;
  };

  const formatTokens = (tokens: number) => {
    if (tokens >= 1000000) return `${(tokens / 1000000).toFixed(1)}M`;
    if (tokens >= 1000) return `${(tokens / 1000).toFixed(1)}K`;
    return tokens.toString();
  };

  return (
    <div className="space-y-6">
      {/* Header with filters */}
      <div className="flex flex-col sm:flex-row justify-between gap-4">
        <div>
          <h2 className="text-2xl font-bold flex items-center gap-2">
            <Activity className="h-6 w-6 text-primary" />
            Agent Usage Dashboard
          </h2>
          <p className="text-muted-foreground text-sm mt-1">
            Track cloud and AI service consumption across all agents
          </p>
        </div>
        <div className="flex gap-2">
          <Select value={String(dateRange)} onValueChange={(v) => setDateRange(Number(v))}>
            <SelectTrigger className="w-[160px]">
              <SelectValue placeholder="Date range" />
            </SelectTrigger>
            <SelectContent>
              {DATE_RANGES.map((range) => (
                <SelectItem key={range.value} value={String(range.value)}>
                  {range.label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
          <Select value={selectedType} onValueChange={setSelectedType}>
            <SelectTrigger className="w-[160px]">
              <SelectValue placeholder="Agent type" />
            </SelectTrigger>
            <SelectContent>
              {AGENT_TYPES.map((type) => (
                <SelectItem key={type.value} value={type.value}>
                  {type.label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
          <Button variant="outline" size="icon" onClick={() => refetch()} disabled={isLoading}>
            <RefreshCw className={`h-4 w-4 ${isLoading ? 'animate-spin' : ''}`} />
          </Button>
        </div>
      </div>

      {/* Summary Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
        <Card>
          <CardContent className="pt-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-muted-foreground">Total Invocations</p>
                <p className="text-2xl font-bold">{summary.totalInvocations.toLocaleString()}</p>
              </div>
              <Activity className="h-8 w-8 text-primary opacity-80" />
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="pt-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-muted-foreground">Total Tokens</p>
                <p className="text-2xl font-bold">{formatTokens(summary.totalTokens)}</p>
              </div>
              <Brain className="h-8 w-8 text-blue-500 opacity-80" />
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="pt-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-muted-foreground">Exec Time</p>
                <p className="text-2xl font-bold">{formatMs(summary.totalExecTimeMs)}</p>
              </div>
              <Clock className="h-8 w-8 text-green-500 opacity-80" />
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="pt-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-muted-foreground">Error Rate</p>
                <p className="text-2xl font-bold">{summary.errorRate}%</p>
              </div>
              <AlertTriangle className={`h-8 w-8 ${summary.errorRate > 10 ? 'text-destructive' : 'text-yellow-500'} opacity-80`} />
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="pt-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-muted-foreground">Active Agents</p>
                <p className="text-2xl font-bold">{summary.activeAgents}</p>
              </div>
              <Bot className="h-8 w-8 text-purple-500 opacity-80" />
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Charts */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <Card>
          <CardHeader>
            <CardTitle className="text-lg">Daily Invocations</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="h-[250px]">
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={dailyUsage}>
                  <CartesianGrid strokeDasharray="3 3" className="stroke-muted" />
                  <XAxis 
                    dataKey="date" 
                    tickFormatter={(date) => format(new Date(date), 'MMM d')}
                    className="text-xs"
                  />
                  <YAxis className="text-xs" />
                  <Tooltip 
                    labelFormatter={(date) => format(new Date(date), 'MMM d, yyyy')}
                    contentStyle={{ backgroundColor: 'hsl(var(--background))', border: '1px solid hsl(var(--border))' }}
                  />
                  <Line 
                    type="monotone" 
                    dataKey="invocations" 
                    stroke="hsl(var(--primary))" 
                    strokeWidth={2}
                    dot={false}
                  />
                </LineChart>
              </ResponsiveContainer>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="text-lg">Token Usage</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="h-[250px]">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={dailyUsage}>
                  <CartesianGrid strokeDasharray="3 3" className="stroke-muted" />
                  <XAxis 
                    dataKey="date" 
                    tickFormatter={(date) => format(new Date(date), 'MMM d')}
                    className="text-xs"
                  />
                  <YAxis className="text-xs" tickFormatter={(v) => formatTokens(v)} />
                  <Tooltip 
                    labelFormatter={(date) => format(new Date(date), 'MMM d, yyyy')}
                    formatter={(value: number) => [formatTokens(value), '']}
                    contentStyle={{ backgroundColor: 'hsl(var(--background))', border: '1px solid hsl(var(--border))' }}
                  />
                  <Bar dataKey="tokensIn" name="Input" fill="hsl(var(--primary))" stackId="tokens" />
                  <Bar dataKey="tokensOut" name="Output" fill="hsl(210 100% 60%)" stackId="tokens" />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Agent Breakdown Table */}
      <Card>
        <CardHeader>
          <CardTitle className="text-lg">Per-Agent Breakdown</CardTitle>
        </CardHeader>
        <CardContent>
          {agentMetrics.length === 0 ? (
            <div className="text-center py-8 text-muted-foreground">
              {isLoading ? 'Loading usage data...' : 'No usage data found for the selected period'}
            </div>
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Agent</TableHead>
                  <TableHead>Type</TableHead>
                  <TableHead className="text-right">Invocations</TableHead>
                  <TableHead className="text-right">Tokens In</TableHead>
                  <TableHead className="text-right">Tokens Out</TableHead>
                  <TableHead className="text-right">Avg Time</TableHead>
                  <TableHead className="text-right">Success Rate</TableHead>
                  <TableHead>Models</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {agentMetrics.map((agent) => (
                  <TableRow key={agent.agentId}>
                    <TableCell className="font-medium capitalize">{agent.agentId}</TableCell>
                    <TableCell>
                      <Badge variant="outline" className="capitalize">
                        {agent.agentType.replace('_', ' ')}
                      </Badge>
                    </TableCell>
                    <TableCell className="text-right">{agent.totalInvocations.toLocaleString()}</TableCell>
                    <TableCell className="text-right">{formatTokens(agent.totalTokensIn)}</TableCell>
                    <TableCell className="text-right">{formatTokens(agent.totalTokensOut)}</TableCell>
                    <TableCell className="text-right">{formatMs(agent.avgExecTimeMs)}</TableCell>
                    <TableCell className="text-right">
                      <span className={agent.successRate < 90 ? 'text-destructive' : 'text-green-500'}>
                        {agent.successRate}%
                      </span>
                    </TableCell>
                    <TableCell>
                      <div className="flex flex-wrap gap-1">
                        {agent.modelsUsed.slice(0, 2).map((model) => (
                          <Badge key={model} variant="secondary" className="text-xs">
                            {model.split('/').pop()}
                          </Badge>
                        ))}
                        {agent.modelsUsed.length > 2 && (
                          <Badge variant="secondary" className="text-xs">
                            +{agent.modelsUsed.length - 2}
                          </Badge>
                        )}
                      </div>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
