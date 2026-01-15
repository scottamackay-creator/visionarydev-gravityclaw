-- Fix function search_path security warnings
CREATE OR REPLACE FUNCTION public.can_run_synthetics(p_user_id UUID, p_project_id UUID)
RETURNS BOOLEAN
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.projects 
    WHERE id = p_project_id 
    AND user_id = p_user_id
  );
$$;

CREATE OR REPLACE FUNCTION public.get_synthetic_run_stats(p_project_id UUID)
RETURNS TABLE (
  total_runs BIGINT,
  completed_runs BIGINT,
  total_findings BIGINT,
  critical_findings BIGINT,
  avg_score NUMERIC
)
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT 
    COUNT(DISTINCT r.id) as total_runs,
    COUNT(DISTINCT r.id) FILTER (WHERE r.status = 'completed') as completed_runs,
    COUNT(DISTINCT f.id) as total_findings,
    COUNT(DISTINCT f.id) FILTER (WHERE f.severity = 'critical') as critical_findings,
    COALESCE(AVG((r.summary->>'score')::numeric), 0) as avg_score
  FROM public.synthetic_test_runs r
  LEFT JOIN public.synthetic_findings f ON f.run_id = r.id
  WHERE r.project_id = p_project_id;
$$;