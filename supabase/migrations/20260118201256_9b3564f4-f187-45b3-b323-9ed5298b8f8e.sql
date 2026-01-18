-- Create agent usage log table for tracking cloud and AI service usage
CREATE TABLE public.agent_usage_log (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  agent_id TEXT NOT NULL,
  agent_type TEXT NOT NULL,
  function_name TEXT NOT NULL,
  invocation_time TIMESTAMPTZ DEFAULT now(),
  execution_time_ms INTEGER,
  tokens_input INTEGER DEFAULT 0,
  tokens_output INTEGER DEFAULT 0,
  ai_model TEXT,
  bandwidth_bytes BIGINT DEFAULT 0,
  storage_bytes_used BIGINT DEFAULT 0,
  success BOOLEAN DEFAULT true,
  error_message TEXT,
  user_id UUID,
  metadata JSONB,
  created_at TIMESTAMPTZ DEFAULT now()
);

-- Indexes for efficient querying
CREATE INDEX idx_agent_usage_log_time ON public.agent_usage_log(invocation_time DESC);
CREATE INDEX idx_agent_usage_log_agent ON public.agent_usage_log(agent_id, invocation_time DESC);
CREATE INDEX idx_agent_usage_log_type ON public.agent_usage_log(agent_type, invocation_time DESC);

-- Enable RLS
ALTER TABLE public.agent_usage_log ENABLE ROW LEVEL SECURITY;

-- Admin-only access policy
CREATE POLICY "Admins can view all usage" ON public.agent_usage_log
  FOR SELECT TO authenticated 
  USING (public.has_role(auth.uid(), 'admin'));

CREATE POLICY "Service role can insert usage" ON public.agent_usage_log
  FOR INSERT TO service_role
  WITH CHECK (true);

-- Allow edge functions to insert (they use service role key)
CREATE POLICY "Authenticated can insert usage" ON public.agent_usage_log
  FOR INSERT TO authenticated
  WITH CHECK (true);

-- Daily aggregation view for efficient dashboard queries
CREATE OR REPLACE VIEW public.agent_usage_daily AS
SELECT 
  agent_id,
  agent_type,
  DATE(invocation_time) as usage_date,
  COUNT(*) as total_invocations,
  SUM(COALESCE(tokens_input, 0)) as total_tokens_in,
  SUM(COALESCE(tokens_output, 0)) as total_tokens_out,
  SUM(COALESCE(execution_time_ms, 0)) as total_exec_time_ms,
  AVG(COALESCE(execution_time_ms, 0))::INTEGER as avg_exec_time_ms,
  SUM(COALESCE(bandwidth_bytes, 0)) as total_bandwidth,
  COUNT(*) FILTER (WHERE NOT success) as error_count,
  array_agg(DISTINCT ai_model) FILTER (WHERE ai_model IS NOT NULL) as models_used
FROM public.agent_usage_log
GROUP BY agent_id, agent_type, DATE(invocation_time);