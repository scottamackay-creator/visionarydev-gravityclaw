-- Create cloudflare_usage_history table for tracking Cloudflare usage over time
CREATE TABLE public.cloudflare_usage_history (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  recorded_at timestamptz DEFAULT now(),
  period_start date NOT NULL,
  period_end date NOT NULL,
  r2_storage_bytes bigint DEFAULT 0,
  r2_object_count integer DEFAULT 0,
  r2_bandwidth_bytes bigint DEFAULT 0,
  r2_operations_read integer DEFAULT 0,
  r2_operations_write integer DEFAULT 0,
  images_stored integer DEFAULT 0,
  images_delivered integer DEFAULT 0,
  images_transforms integer DEFAULT 0,
  estimated_cost_usd decimal(10,4) DEFAULT 0
);

-- Create index for efficient querying by period
CREATE INDEX idx_cf_usage_period ON public.cloudflare_usage_history(period_start DESC);

-- Enable Row Level Security
ALTER TABLE public.cloudflare_usage_history ENABLE ROW LEVEL SECURITY;

-- Create policy for admin access only (using user_roles table)
CREATE POLICY "Admins can view cloudflare usage"
  ON public.cloudflare_usage_history FOR SELECT
  USING (EXISTS (
    SELECT 1 FROM user_roles
    WHERE user_roles.user_id = auth.uid()
    AND user_roles.role = 'admin'
  ));

-- Allow service role to insert (for edge functions)
CREATE POLICY "Service role can insert cloudflare usage"
  ON public.cloudflare_usage_history FOR INSERT
  WITH CHECK (true);