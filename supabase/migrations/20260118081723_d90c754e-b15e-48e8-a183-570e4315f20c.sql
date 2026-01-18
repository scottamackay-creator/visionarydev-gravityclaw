-- Create alexander_error_logs table for comprehensive error tracking
CREATE TABLE public.alexander_error_logs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  subscription_id UUID REFERENCES public.alexander_subscriptions(id) ON DELETE SET NULL,
  user_id UUID NOT NULL,
  
  -- Error details
  error_code TEXT,
  error_message TEXT NOT NULL,
  error_stack TEXT,
  error_type TEXT DEFAULT 'runtime', -- runtime, network, validation, auth, database
  severity TEXT DEFAULT 'error', -- info, warning, error, critical
  
  -- Context
  source TEXT NOT NULL, -- 'edge_function', 'client_hook', 'client_component'
  action TEXT, -- the alexander action that failed
  endpoint TEXT,
  request_payload JSONB,
  
  -- Resolution tracking
  status TEXT DEFAULT 'open', -- open, acknowledged, resolved, ignored
  resolved_at TIMESTAMPTZ,
  resolution_notes TEXT,
  auto_resolved BOOLEAN DEFAULT FALSE,
  
  -- Metadata
  browser_info JSONB,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Indexes for fast queries
CREATE INDEX idx_alexander_errors_subscription ON public.alexander_error_logs(subscription_id);
CREATE INDEX idx_alexander_errors_user ON public.alexander_error_logs(user_id);
CREATE INDEX idx_alexander_errors_status ON public.alexander_error_logs(status);
CREATE INDEX idx_alexander_errors_severity ON public.alexander_error_logs(severity);
CREATE INDEX idx_alexander_errors_created ON public.alexander_error_logs(created_at DESC);
CREATE INDEX idx_alexander_errors_source ON public.alexander_error_logs(source);

-- Enable RLS
ALTER TABLE public.alexander_error_logs ENABLE ROW LEVEL SECURITY;

-- Users can view their own errors
CREATE POLICY "Users can view own errors"
  ON public.alexander_error_logs FOR SELECT
  USING (auth.uid() = user_id);

-- Users can insert their own errors (for client-side reporting)
CREATE POLICY "Users can insert own errors"
  ON public.alexander_error_logs FOR INSERT
  WITH CHECK (auth.uid() = user_id);

-- Users can update their own errors (for resolution tracking)
CREATE POLICY "Users can update own errors"
  ON public.alexander_error_logs FOR UPDATE
  USING (auth.uid() = user_id);