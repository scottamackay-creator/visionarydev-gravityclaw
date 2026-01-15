-- Scheduled synthetic tests
CREATE TABLE public.synthetic_schedules (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  project_id uuid REFERENCES public.projects(id) ON DELETE CASCADE,
  enabled boolean DEFAULT true,
  schedule_type text DEFAULT 'manual', -- manual, on_publish, daily, weekly
  cron_expression text,
  agents text[] DEFAULT '{}',
  focus_areas text[] DEFAULT '{}',
  alert_threshold integer DEFAULT 70,
  last_run_at timestamptz,
  next_run_at timestamptz,
  created_by uuid REFERENCES auth.users(id),
  created_at timestamptz DEFAULT now()
);

-- Test account credentials (for authenticated testing)
CREATE TABLE public.synthetic_test_accounts (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  project_id uuid REFERENCES public.projects(id) ON DELETE CASCADE,
  agent_id text,
  email text NOT NULL,
  password_encrypted text NOT NULL,
  access_level text DEFAULT 'user',
  profile_data jsonb DEFAULT '{}',
  is_active boolean DEFAULT true,
  last_used_at timestamptz,
  created_at timestamptz DEFAULT now(),
  UNIQUE(project_id, agent_id)
);

-- Admin test cases (manual injection)
CREATE TABLE public.synthetic_test_cases (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  project_id uuid,
  name text NOT NULL,
  description text,
  steps jsonb NOT NULL DEFAULT '[]',
  expected_results jsonb DEFAULT '{}',
  is_global boolean DEFAULT false,
  created_by uuid REFERENCES auth.users(id),
  created_at timestamptz DEFAULT now()
);

-- Agent performance metrics
CREATE TABLE public.synthetic_agent_metrics (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  agent_id text NOT NULL,
  period_start date NOT NULL,
  tests_run integer DEFAULT 0,
  bugs_found integer DEFAULT 0,
  false_positives integer DEFAULT 0,
  avg_test_duration_ms integer,
  created_at timestamptz DEFAULT now(),
  UNIQUE(agent_id, period_start)
);

-- Enable RLS on all new tables
ALTER TABLE public.synthetic_schedules ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.synthetic_test_accounts ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.synthetic_test_cases ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.synthetic_agent_metrics ENABLE ROW LEVEL SECURITY;

-- RLS policies for synthetic_schedules
CREATE POLICY "Admins can manage all schedules"
ON public.synthetic_schedules
FOR ALL
TO authenticated
USING (public.has_role(auth.uid(), 'admin'))
WITH CHECK (public.has_role(auth.uid(), 'admin'));

CREATE POLICY "Users can view their own schedules"
ON public.synthetic_schedules
FOR SELECT
TO authenticated
USING (
  project_id IN (SELECT id FROM public.projects WHERE user_id = auth.uid())
  OR public.has_role(auth.uid(), 'admin')
);

CREATE POLICY "Users can create schedules for their projects"
ON public.synthetic_schedules
FOR INSERT
TO authenticated
WITH CHECK (
  project_id IN (SELECT id FROM public.projects WHERE user_id = auth.uid())
);

-- RLS policies for synthetic_test_accounts
CREATE POLICY "Admins can manage all test accounts"
ON public.synthetic_test_accounts
FOR ALL
TO authenticated
USING (public.has_role(auth.uid(), 'admin'))
WITH CHECK (public.has_role(auth.uid(), 'admin'));

CREATE POLICY "Users can view their project test accounts"
ON public.synthetic_test_accounts
FOR SELECT
TO authenticated
USING (
  project_id IN (SELECT id FROM public.projects WHERE user_id = auth.uid())
);

-- RLS policies for synthetic_test_cases
CREATE POLICY "Admins can manage all test cases"
ON public.synthetic_test_cases
FOR ALL
TO authenticated
USING (public.has_role(auth.uid(), 'admin'))
WITH CHECK (public.has_role(auth.uid(), 'admin'));

CREATE POLICY "Users can view global and own test cases"
ON public.synthetic_test_cases
FOR SELECT
TO authenticated
USING (
  is_global = true 
  OR created_by = auth.uid()
  OR public.has_role(auth.uid(), 'admin')
);

CREATE POLICY "Users can create own test cases"
ON public.synthetic_test_cases
FOR INSERT
TO authenticated
WITH CHECK (created_by = auth.uid());

-- RLS policies for synthetic_agent_metrics (read-only for users)
CREATE POLICY "Anyone can view agent metrics"
ON public.synthetic_agent_metrics
FOR SELECT
TO authenticated
USING (true);

CREATE POLICY "Admins can manage agent metrics"
ON public.synthetic_agent_metrics
FOR ALL
TO authenticated
USING (public.has_role(auth.uid(), 'admin'))
WITH CHECK (public.has_role(auth.uid(), 'admin'));

-- Function to get admin synthetic stats
CREATE OR REPLACE FUNCTION public.get_admin_synthetic_stats()
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  result jsonb;
BEGIN
  SELECT jsonb_build_object(
    'total_runs', (SELECT COUNT(*) FROM synthetic_test_runs),
    'runs_today', (SELECT COUNT(*) FROM synthetic_test_runs WHERE created_at >= CURRENT_DATE),
    'avg_score', (SELECT COALESCE(AVG(final_score), 0) FROM synthetic_test_runs WHERE status = 'completed'),
    'total_findings', (SELECT COUNT(*) FROM synthetic_findings),
    'critical_findings', (SELECT COUNT(*) FROM synthetic_findings WHERE severity = 'critical'),
    'certified_projects', (SELECT COUNT(*) FROM synthetic_certifications WHERE is_valid = true),
    'scheduled_tests', (SELECT COUNT(*) FROM synthetic_schedules WHERE enabled = true)
  ) INTO result;
  
  RETURN result;
END;
$$;

-- Function to get cross-project test results for admins
CREATE OR REPLACE FUNCTION public.get_all_project_tests(
  limit_count integer DEFAULT 50,
  offset_count integer DEFAULT 0
)
RETURNS TABLE(
  run_id uuid,
  project_id uuid,
  project_title text,
  project_owner_id uuid,
  status text,
  final_score integer,
  findings_count bigint,
  created_at timestamptz,
  completed_at timestamptz
)
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  -- Only allow admins
  IF NOT public.has_role(auth.uid(), 'admin') THEN
    RAISE EXCEPTION 'Access denied: Admin role required';
  END IF;
  
  RETURN QUERY
  SELECT 
    r.id as run_id,
    r.project_id,
    p.title as project_title,
    p.user_id as project_owner_id,
    r.status,
    r.final_score,
    (SELECT COUNT(*) FROM synthetic_findings f WHERE f.run_id = r.id) as findings_count,
    r.created_at,
    r.completed_at
  FROM synthetic_test_runs r
  LEFT JOIN projects p ON r.project_id = p.id
  ORDER BY r.created_at DESC
  LIMIT limit_count
  OFFSET offset_count;
END;
$$;