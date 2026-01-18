-- Create RPC function for upserting cloud usage (used by track-site-visit)
CREATE OR REPLACE FUNCTION public.upsert_cloud_usage(
  p_user_id UUID,
  p_period_start DATE,
  p_period_end DATE,
  p_bandwidth_bytes BIGINT DEFAULT 0,
  p_edge_function_calls INTEGER DEFAULT 0,
  p_build_minutes INTEGER DEFAULT 0,
  p_storage_bytes BIGINT DEFAULT 0
)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  INSERT INTO cloud_usage (user_id, period_start, period_end, bandwidth_bytes, edge_function_calls, build_minutes, storage_bytes)
  VALUES (p_user_id, p_period_start, p_period_end, p_bandwidth_bytes, p_edge_function_calls, p_build_minutes, p_storage_bytes)
  ON CONFLICT (user_id, period_start)
  DO UPDATE SET
    bandwidth_bytes = cloud_usage.bandwidth_bytes + EXCLUDED.bandwidth_bytes,
    edge_function_calls = cloud_usage.edge_function_calls + EXCLUDED.edge_function_calls,
    build_minutes = cloud_usage.build_minutes + EXCLUDED.build_minutes,
    storage_bytes = GREATEST(cloud_usage.storage_bytes, EXCLUDED.storage_bytes),
    updated_at = now();
END;
$$;