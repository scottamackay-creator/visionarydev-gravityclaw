import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { subDays, format } from "date-fns";

export interface AgentUsageMetrics {
  agentId: string;
  agentType: string;
  totalInvocations: number;
  totalTokensIn: number;
  totalTokensOut: number;
  totalExecTimeMs: number;
  avgExecTimeMs: number;
  errorCount: number;
  successRate: number;
  modelsUsed: string[];
}

export interface DailyUsageData {
  date: string;
  invocations: number;
  tokensIn: number;
  tokensOut: number;
  errors: number;
}

export interface UsageSummary {
  totalInvocations: number;
  totalTokens: number;
  totalExecTimeMs: number;
  errorRate: number;
  activeAgents: number;
}

export function useAgentUsage(options?: {
  days?: number;
  agentId?: string;
  agentType?: string;
}) {
  const { days = 4, agentId, agentType } = options || {};
  const [dateRange, setDateRange] = useState(days);

  const startDate = subDays(new Date(), dateRange);

  // Fetch raw usage logs
  const { data: rawLogs, isLoading, error, refetch } = useQuery({
    queryKey: ['agent-usage', dateRange, agentId, agentType],
    queryFn: async () => {
      let query = supabase
        .from('agent_usage_log')
        .select('*')
        .gte('invocation_time', startDate.toISOString())
        .order('invocation_time', { ascending: false });

      if (agentId) {
        query = query.eq('agent_id', agentId);
      }
      if (agentType) {
        query = query.eq('agent_type', agentType);
      }

      const { data, error } = await query;
      if (error) throw error;
      return data || [];
    }
  });

  // Aggregate by agent
  const agentMetrics: AgentUsageMetrics[] = rawLogs
    ? Object.values(
        rawLogs.reduce((acc: Record<string, AgentUsageMetrics>, log: any) => {
          const key = log.agent_id;
          if (!acc[key]) {
            acc[key] = {
              agentId: log.agent_id,
              agentType: log.agent_type,
              totalInvocations: 0,
              totalTokensIn: 0,
              totalTokensOut: 0,
              totalExecTimeMs: 0,
              avgExecTimeMs: 0,
              errorCount: 0,
              successRate: 100,
              modelsUsed: []
            };
          }
          acc[key].totalInvocations++;
          acc[key].totalTokensIn += log.tokens_input || 0;
          acc[key].totalTokensOut += log.tokens_output || 0;
          acc[key].totalExecTimeMs += log.execution_time_ms || 0;
          if (!log.success) acc[key].errorCount++;
          if (log.ai_model && !acc[key].modelsUsed.includes(log.ai_model)) {
            acc[key].modelsUsed.push(log.ai_model);
          }
          return acc;
        }, {})
      ).map((m: AgentUsageMetrics) => ({
        ...m,
        avgExecTimeMs: m.totalInvocations > 0 ? Math.round(m.totalExecTimeMs / m.totalInvocations) : 0,
        successRate: m.totalInvocations > 0 
          ? Math.round(((m.totalInvocations - m.errorCount) / m.totalInvocations) * 100) 
          : 100
      }))
    : [];

  // Aggregate by day for charts
  const dailyUsage: DailyUsageData[] = rawLogs
    ? Object.values(
        rawLogs.reduce((acc: Record<string, DailyUsageData>, log: any) => {
          const date = format(new Date(log.invocation_time), 'yyyy-MM-dd');
          if (!acc[date]) {
            acc[date] = { date, invocations: 0, tokensIn: 0, tokensOut: 0, errors: 0 };
          }
          acc[date].invocations++;
          acc[date].tokensIn += log.tokens_input || 0;
          acc[date].tokensOut += log.tokens_output || 0;
          if (!log.success) acc[date].errors++;
          return acc;
        }, {})
      ).sort((a: DailyUsageData, b: DailyUsageData) => a.date.localeCompare(b.date))
    : [];

  // Summary stats
  const summary: UsageSummary = {
    totalInvocations: rawLogs?.length || 0,
    totalTokens: rawLogs?.reduce((sum: number, log: any) => 
      sum + (log.tokens_input || 0) + (log.tokens_output || 0), 0) || 0,
    totalExecTimeMs: rawLogs?.reduce((sum: number, log: any) => 
      sum + (log.execution_time_ms || 0), 0) || 0,
    errorRate: rawLogs && rawLogs.length > 0
      ? Math.round((rawLogs.filter((l: any) => !l.success).length / rawLogs.length) * 100)
      : 0,
    activeAgents: new Set(rawLogs?.map((l: any) => l.agent_id)).size
  };

  return {
    rawLogs,
    agentMetrics,
    dailyUsage,
    summary,
    isLoading,
    error,
    refetch,
    dateRange,
    setDateRange
  };
}
