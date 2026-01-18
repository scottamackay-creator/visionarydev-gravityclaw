import { SupabaseClient } from "https://esm.sh/@supabase/supabase-js@2";

export interface UsageMetrics {
  agentId: string;
  agentType: 'review_board' | 'domain' | 'synthetic' | 'orchestrator';
  functionName: string;
  executionTimeMs?: number;
  tokensInput?: number;
  tokensOutput?: number;
  aiModel?: string;
  bandwidthBytes?: number;
  storageBytes?: number;
  success?: boolean;
  errorMessage?: string;
  userId?: string;
  metadata?: Record<string, unknown>;
}

export async function trackAgentUsage(
  supabase: SupabaseClient,
  metrics: UsageMetrics
): Promise<void> {
  try {
    const { error } = await supabase.from('agent_usage_log').insert({
      agent_id: metrics.agentId,
      agent_type: metrics.agentType,
      function_name: metrics.functionName,
      execution_time_ms: metrics.executionTimeMs,
      tokens_input: metrics.tokensInput || 0,
      tokens_output: metrics.tokensOutput || 0,
      ai_model: metrics.aiModel,
      bandwidth_bytes: metrics.bandwidthBytes || 0,
      storage_bytes_used: metrics.storageBytes || 0,
      success: metrics.success ?? true,
      error_message: metrics.errorMessage,
      user_id: metrics.userId,
      metadata: metrics.metadata
    });
    
    if (error) {
      console.error('[UsageTracker] Failed to log usage:', error);
    }
  } catch (err) {
    console.error('[UsageTracker] Error tracking usage:', err);
  }
}

export function createUsageTracker(supabase: SupabaseClient) {
  return {
    track: (metrics: UsageMetrics) => trackAgentUsage(supabase, metrics),
    
    trackAICall: async (
      agentId: string,
      agentType: UsageMetrics['agentType'],
      functionName: string,
      startTime: number,
      response: { usage?: { prompt_tokens?: number; completion_tokens?: number } },
      aiModel: string,
      userId?: string,
      success = true,
      errorMessage?: string
    ) => {
      await trackAgentUsage(supabase, {
        agentId,
        agentType,
        functionName,
        executionTimeMs: Date.now() - startTime,
        tokensInput: response.usage?.prompt_tokens,
        tokensOutput: response.usage?.completion_tokens,
        aiModel,
        success,
        errorMessage,
        userId
      });
    }
  };
}
