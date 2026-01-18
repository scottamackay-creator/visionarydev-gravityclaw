-- Monthly cloud usage tracking
CREATE TABLE public.cloud_usage (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE NOT NULL,
  period_start DATE NOT NULL,
  period_end DATE NOT NULL,
  bandwidth_bytes BIGINT DEFAULT 0,
  edge_function_calls INTEGER DEFAULT 0,
  build_minutes INTEGER DEFAULT 0,
  storage_bytes BIGINT DEFAULT 0,
  created_at TIMESTAMPTZ DEFAULT now(),
  updated_at TIMESTAMPTZ DEFAULT now(),
  UNIQUE(user_id, period_start)
);

-- Edge function invocation logs
CREATE TABLE public.edge_function_logs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE,
  function_name TEXT NOT NULL,
  execution_time_ms INTEGER,
  status_code INTEGER,
  created_at TIMESTAMPTZ DEFAULT now()
);

-- Create indexes for fast lookups
CREATE INDEX idx_cloud_usage_user_period ON public.cloud_usage(user_id, period_start);
CREATE INDEX idx_edge_logs_user_date ON public.edge_function_logs(user_id, created_at);

-- Enable RLS
ALTER TABLE public.cloud_usage ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.edge_function_logs ENABLE ROW LEVEL SECURITY;

-- Policies: Users can only see their own usage
CREATE POLICY "Users can view own cloud usage" ON public.cloud_usage
  FOR SELECT USING (auth.uid() = user_id);

CREATE POLICY "System can manage cloud usage" ON public.cloud_usage
  FOR ALL USING (true);

CREATE POLICY "Users can view own edge logs" ON public.edge_function_logs
  FOR SELECT USING (auth.uid() = user_id);

CREATE POLICY "System can insert edge logs" ON public.edge_function_logs
  FOR INSERT WITH CHECK (true);

-- Create function to update timestamps
CREATE OR REPLACE FUNCTION public.update_cloud_usage_timestamp()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SET search_path = public;

-- Create trigger for automatic timestamp updates
CREATE TRIGGER update_cloud_usage_updated_at
  BEFORE UPDATE ON public.cloud_usage
  FOR EACH ROW
  EXECUTE FUNCTION public.update_cloud_usage_timestamp();