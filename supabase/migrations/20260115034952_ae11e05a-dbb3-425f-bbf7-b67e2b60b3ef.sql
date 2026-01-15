-- Add session limit for tester role
INSERT INTO public.session_limits (role, max_sessions, warn_on_exceed)
VALUES ('tester', 2, true)
ON CONFLICT (role) DO NOTHING;

-- Create role_assignments table for tracking role grants with metadata
CREATE TABLE public.role_assignments (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid REFERENCES auth.users(id) ON DELETE CASCADE NOT NULL,
  role public.app_role NOT NULL,
  assigned_by uuid REFERENCES auth.users(id) ON DELETE SET NULL,
  assigned_at timestamp with time zone NOT NULL DEFAULT now(),
  expires_at timestamp with time zone,
  cohort_id text,
  tier_level integer DEFAULT 1,
  status text DEFAULT 'active' CHECK (status IN ('active', 'suspended', 'graduated', 'expired')),
  notes text,
  created_at timestamp with time zone NOT NULL DEFAULT now(),
  updated_at timestamp with time zone NOT NULL DEFAULT now(),
  UNIQUE (user_id, role)
);

-- Create moderator_activity table for tracking moderation actions
CREATE TABLE public.moderator_activity (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid REFERENCES auth.users(id) ON DELETE CASCADE NOT NULL,
  action_type text NOT NULL CHECK (action_type IN ('review', 'approve', 'reject', 'mentor', 'kb_contribution', 'warning', 'escalation', 'community_post')),
  target_type text,
  target_id uuid,
  description text,
  metadata jsonb DEFAULT '{}',
  created_at timestamp with time zone NOT NULL DEFAULT now()
);

-- Create tester_cohorts table for managing testing cycles
CREATE TABLE public.tester_cohorts (
  id text PRIMARY KEY,
  name text NOT NULL,
  description text,
  starts_at timestamp with time zone NOT NULL,
  ends_at timestamp with time zone NOT NULL,
  max_testers integer DEFAULT 50,
  current_testers integer DEFAULT 0,
  status text DEFAULT 'draft' CHECK (status IN ('draft', 'recruiting', 'active', 'completed', 'cancelled')),
  focus_areas jsonb DEFAULT '[]',
  requirements jsonb DEFAULT '{}',
  rewards jsonb DEFAULT '{}',
  created_by uuid REFERENCES auth.users(id) ON DELETE SET NULL,
  created_at timestamp with time zone NOT NULL DEFAULT now(),
  updated_at timestamp with time zone NOT NULL DEFAULT now()
);

-- Create bug_reports table for tester bug submissions
CREATE TABLE public.bug_reports (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  reporter_id uuid REFERENCES auth.users(id) ON DELETE CASCADE NOT NULL,
  cohort_id text REFERENCES public.tester_cohorts(id) ON DELETE SET NULL,
  title text NOT NULL,
  description text NOT NULL,
  steps_to_reproduce text,
  expected_behavior text,
  actual_behavior text,
  severity text DEFAULT 'medium' CHECK (severity IN ('critical', 'high', 'medium', 'low')),
  status text DEFAULT 'pending' CHECK (status IN ('pending', 'confirmed', 'duplicate', 'wontfix', 'fixed', 'invalid')),
  affected_area text,
  browser_info text,
  screenshot_url text,
  credits_awarded integer DEFAULT 0,
  xp_awarded integer DEFAULT 0,
  reviewer_id uuid REFERENCES auth.users(id) ON DELETE SET NULL,
  reviewed_at timestamp with time zone,
  reviewer_notes text,
  duplicate_of uuid REFERENCES public.bug_reports(id) ON DELETE SET NULL,
  fixed_in_version text,
  created_at timestamp with time zone NOT NULL DEFAULT now(),
  updated_at timestamp with time zone NOT NULL DEFAULT now()
);

-- Create role_benefits table for configurable benefits per role
CREATE TABLE public.role_benefits (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  role public.app_role NOT NULL UNIQUE,
  subscription_tier text NOT NULL,
  monthly_credits integer DEFAULT 0,
  daily_bonus_credits integer DEFAULT 0,
  max_rollover integer DEFAULT 0,
  max_sessions integer DEFAULT 2,
  priority_support boolean DEFAULT false,
  premium_templates boolean DEFAULT false,
  custom_branding boolean DEFAULT false,
  api_access boolean DEFAULT false,
  referral_revenue_share numeric(4,2) DEFAULT 0,
  metadata jsonb DEFAULT '{}',
  created_at timestamp with time zone NOT NULL DEFAULT now(),
  updated_at timestamp with time zone NOT NULL DEFAULT now()
);

-- Create role_applications table for users applying for roles
CREATE TABLE public.role_applications (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid REFERENCES auth.users(id) ON DELETE CASCADE NOT NULL,
  role public.app_role NOT NULL,
  cohort_id text REFERENCES public.tester_cohorts(id) ON DELETE SET NULL,
  status text DEFAULT 'pending' CHECK (status IN ('pending', 'approved', 'rejected', 'waitlisted')),
  application_text text,
  motivation text,
  experience text,
  quiz_score integer,
  reviewed_by uuid REFERENCES auth.users(id) ON DELETE SET NULL,
  reviewed_at timestamp with time zone,
  reviewer_notes text,
  created_at timestamp with time zone NOT NULL DEFAULT now(),
  updated_at timestamp with time zone NOT NULL DEFAULT now(),
  UNIQUE (user_id, role, cohort_id)
);

-- Create moderator_mentorships table
CREATE TABLE public.moderator_mentorships (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  mentor_id uuid REFERENCES auth.users(id) ON DELETE CASCADE NOT NULL,
  mentee_id uuid REFERENCES auth.users(id) ON DELETE CASCADE NOT NULL,
  status text DEFAULT 'active' CHECK (status IN ('active', 'completed', 'cancelled')),
  started_at timestamp with time zone NOT NULL DEFAULT now(),
  completed_at timestamp with time zone,
  notes text,
  UNIQUE (mentor_id, mentee_id)
);

-- Enable RLS on all new tables
ALTER TABLE public.role_assignments ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.moderator_activity ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.tester_cohorts ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.bug_reports ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.role_benefits ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.role_applications ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.moderator_mentorships ENABLE ROW LEVEL SECURITY;

-- RLS Policies for role_assignments
CREATE POLICY "Admins can manage all role assignments"
ON public.role_assignments FOR ALL TO authenticated
USING (has_role(auth.uid(), 'admin'))
WITH CHECK (has_role(auth.uid(), 'admin'));

CREATE POLICY "Users can view own role assignments"
ON public.role_assignments FOR SELECT TO authenticated
USING (user_id = auth.uid());

-- RLS Policies for moderator_activity
CREATE POLICY "Admins can view all moderator activity"
ON public.moderator_activity FOR SELECT TO authenticated
USING (has_role(auth.uid(), 'admin'));

CREATE POLICY "Moderators can view own activity"
ON public.moderator_activity FOR SELECT TO authenticated
USING (user_id = auth.uid() AND has_role(auth.uid(), 'moderator'));

CREATE POLICY "Moderators can insert own activity"
ON public.moderator_activity FOR INSERT TO authenticated
WITH CHECK (user_id = auth.uid() AND has_role(auth.uid(), 'moderator'));

CREATE POLICY "Admins can insert activity for any moderator"
ON public.moderator_activity FOR INSERT TO authenticated
WITH CHECK (has_role(auth.uid(), 'admin'));

-- RLS Policies for tester_cohorts
CREATE POLICY "Anyone can view active cohorts"
ON public.tester_cohorts FOR SELECT TO authenticated
USING (status IN ('recruiting', 'active', 'completed'));

CREATE POLICY "Admins can manage all cohorts"
ON public.tester_cohorts FOR ALL TO authenticated
USING (has_role(auth.uid(), 'admin'))
WITH CHECK (has_role(auth.uid(), 'admin'));

-- RLS Policies for bug_reports
CREATE POLICY "Testers can create bug reports"
ON public.bug_reports FOR INSERT TO authenticated
WITH CHECK (reporter_id = auth.uid() AND has_role(auth.uid(), 'tester'));

CREATE POLICY "Testers can view own bug reports"
ON public.bug_reports FOR SELECT TO authenticated
USING (reporter_id = auth.uid());

CREATE POLICY "Testers can update own pending bug reports"
ON public.bug_reports FOR UPDATE TO authenticated
USING (reporter_id = auth.uid() AND status = 'pending')
WITH CHECK (reporter_id = auth.uid());

CREATE POLICY "Admins and moderators can view all bug reports"
ON public.bug_reports FOR SELECT TO authenticated
USING (has_role(auth.uid(), 'admin') OR has_role(auth.uid(), 'moderator'));

CREATE POLICY "Admins and moderators can update bug reports"
ON public.bug_reports FOR UPDATE TO authenticated
USING (has_role(auth.uid(), 'admin') OR has_role(auth.uid(), 'moderator'))
WITH CHECK (has_role(auth.uid(), 'admin') OR has_role(auth.uid(), 'moderator'));

-- RLS Policies for role_benefits
CREATE POLICY "Anyone can view role benefits"
ON public.role_benefits FOR SELECT TO authenticated
USING (true);

CREATE POLICY "Admins can manage role benefits"
ON public.role_benefits FOR ALL TO authenticated
USING (has_role(auth.uid(), 'admin'))
WITH CHECK (has_role(auth.uid(), 'admin'));

-- RLS Policies for role_applications
CREATE POLICY "Users can create own applications"
ON public.role_applications FOR INSERT TO authenticated
WITH CHECK (user_id = auth.uid());

CREATE POLICY "Users can view own applications"
ON public.role_applications FOR SELECT TO authenticated
USING (user_id = auth.uid());

CREATE POLICY "Admins can manage all applications"
ON public.role_applications FOR ALL TO authenticated
USING (has_role(auth.uid(), 'admin'))
WITH CHECK (has_role(auth.uid(), 'admin'));

-- RLS Policies for moderator_mentorships
CREATE POLICY "Mentors can view their mentorships"
ON public.moderator_mentorships FOR SELECT TO authenticated
USING (mentor_id = auth.uid() AND has_role(auth.uid(), 'moderator'));

CREATE POLICY "Mentees can view their mentorships"
ON public.moderator_mentorships FOR SELECT TO authenticated
USING (mentee_id = auth.uid());

CREATE POLICY "Admins can manage all mentorships"
ON public.moderator_mentorships FOR ALL TO authenticated
USING (has_role(auth.uid(), 'admin'))
WITH CHECK (has_role(auth.uid(), 'admin'));

-- Insert default role benefits
INSERT INTO public.role_benefits (role, subscription_tier, monthly_credits, daily_bonus_credits, max_rollover, max_sessions, priority_support, premium_templates, custom_branding, referral_revenue_share)
VALUES 
  ('moderator', 'pro', 750, 8, 300, 3, true, true, true, 5.00),
  ('tester', 'starter', 300, 5, 100, 2, true, true, false, 0);

-- Create helper function to get user's role assignment with details
CREATE OR REPLACE FUNCTION public.get_user_role_details(_user_id uuid)
RETURNS TABLE(
  role public.app_role,
  tier_level integer,
  status text,
  cohort_id text,
  expires_at timestamp with time zone,
  assigned_at timestamp with time zone
)
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT 
    ra.role,
    ra.tier_level,
    ra.status,
    ra.cohort_id,
    ra.expires_at,
    ra.assigned_at
  FROM public.role_assignments ra
  WHERE ra.user_id = _user_id
    AND ra.status = 'active'
    AND (ra.expires_at IS NULL OR ra.expires_at > now());
$$;

-- Create function to check if user has any elevated role
CREATE OR REPLACE FUNCTION public.has_elevated_role(_user_id uuid)
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.user_roles
    WHERE user_id = _user_id
      AND role IN ('admin', 'moderator', 'tester')
  )
$$;

-- Create function to get moderator tier
CREATE OR REPLACE FUNCTION public.get_moderator_tier(_user_id uuid)
RETURNS integer
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT COALESCE(
    (SELECT tier_level 
     FROM public.role_assignments 
     WHERE user_id = _user_id 
       AND role = 'moderator' 
       AND status = 'active'),
    0
  );
$$;

-- Create function to count monthly moderator actions
CREATE OR REPLACE FUNCTION public.count_monthly_mod_actions(_user_id uuid)
RETURNS integer
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT COUNT(*)::integer
  FROM public.moderator_activity
  WHERE user_id = _user_id
    AND created_at >= date_trunc('month', now());
$$;

-- Create function to get bug report stats for a tester
CREATE OR REPLACE FUNCTION public.get_tester_bug_stats(_user_id uuid, _cohort_id text DEFAULT NULL)
RETURNS TABLE(
  total_reports integer,
  confirmed_reports integer,
  pending_reports integer,
  acceptance_rate numeric,
  total_credits_earned integer,
  total_xp_earned integer
)
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT 
    COUNT(*)::integer as total_reports,
    COUNT(*) FILTER (WHERE status = 'confirmed')::integer as confirmed_reports,
    COUNT(*) FILTER (WHERE status = 'pending')::integer as pending_reports,
    CASE 
      WHEN COUNT(*) FILTER (WHERE status NOT IN ('pending')) > 0 
      THEN ROUND(
        COUNT(*) FILTER (WHERE status = 'confirmed')::numeric / 
        COUNT(*) FILTER (WHERE status NOT IN ('pending'))::numeric * 100, 
        1
      )
      ELSE 0
    END as acceptance_rate,
    COALESCE(SUM(credits_awarded), 0)::integer as total_credits_earned,
    COALESCE(SUM(xp_awarded), 0)::integer as total_xp_earned
  FROM public.bug_reports
  WHERE reporter_id = _user_id
    AND (_cohort_id IS NULL OR cohort_id = _cohort_id);
$$;

-- Create triggers for updated_at
CREATE TRIGGER update_role_assignments_updated_at
  BEFORE UPDATE ON public.role_assignments
  FOR EACH ROW
  EXECUTE FUNCTION public.update_updated_at_column();

CREATE TRIGGER update_tester_cohorts_updated_at
  BEFORE UPDATE ON public.tester_cohorts
  FOR EACH ROW
  EXECUTE FUNCTION public.update_updated_at_column();

CREATE TRIGGER update_bug_reports_updated_at
  BEFORE UPDATE ON public.bug_reports
  FOR EACH ROW
  EXECUTE FUNCTION public.update_updated_at_column();

CREATE TRIGGER update_role_benefits_updated_at
  BEFORE UPDATE ON public.role_benefits
  FOR EACH ROW
  EXECUTE FUNCTION public.update_updated_at_column();

CREATE TRIGGER update_role_applications_updated_at
  BEFORE UPDATE ON public.role_applications
  FOR EACH ROW
  EXECUTE FUNCTION public.update_updated_at_column();

-- Create indexes for performance
CREATE INDEX idx_role_assignments_user_id ON public.role_assignments(user_id);
CREATE INDEX idx_role_assignments_role ON public.role_assignments(role);
CREATE INDEX idx_role_assignments_status ON public.role_assignments(status);
CREATE INDEX idx_moderator_activity_user_id ON public.moderator_activity(user_id);
CREATE INDEX idx_moderator_activity_created_at ON public.moderator_activity(created_at);
CREATE INDEX idx_bug_reports_reporter_id ON public.bug_reports(reporter_id);
CREATE INDEX idx_bug_reports_status ON public.bug_reports(status);
CREATE INDEX idx_bug_reports_cohort_id ON public.bug_reports(cohort_id);
CREATE INDEX idx_role_applications_user_id ON public.role_applications(user_id);
CREATE INDEX idx_role_applications_status ON public.role_applications(status);