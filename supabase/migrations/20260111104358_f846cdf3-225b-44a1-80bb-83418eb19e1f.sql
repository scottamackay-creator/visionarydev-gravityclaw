-- ============================================================================
-- Solution Knowledge Base - Admin-curated global learning system
-- ============================================================================

-- Table: solution_knowledge (stores admin-curated solutions)
CREATE TABLE public.solution_knowledge (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  
  -- Problem identification
  problem_category text NOT NULL,            -- e.g., "css-layout", "auth", "database", "edge-functions"
  problem_signature text NOT NULL,           -- Searchable keywords/patterns for matching
  problem_description text NOT NULL,         -- Human-readable description
  
  -- Solution details
  solution_code text,                        -- Code snippets (if applicable)
  solution_explanation text NOT NULL,        -- Why this works + how to apply
  affected_files text[],                     -- Common files involved
  
  -- Effectiveness tracking
  success_count integer NOT NULL DEFAULT 0,
  failure_count integer NOT NULL DEFAULT 0,
  
  -- Metadata
  created_by uuid,                           -- Admin who created/curated
  created_at timestamp with time zone NOT NULL DEFAULT now(),
  updated_at timestamp with time zone NOT NULL DEFAULT now(),
  last_used_at timestamp with time zone,
  
  -- Status
  is_active boolean NOT NULL DEFAULT true,   -- Admins can deactivate poor solutions
  
  -- Full-text search vector for efficient matching
  search_vector tsvector GENERATED ALWAYS AS (
    to_tsvector('english', problem_category || ' ' || problem_signature || ' ' || problem_description || ' ' || COALESCE(solution_explanation, ''))
  ) STORED
);

-- Index for full-text search
CREATE INDEX idx_solution_knowledge_search ON public.solution_knowledge USING GIN (search_vector);

-- Index for category lookups
CREATE INDEX idx_solution_knowledge_category ON public.solution_knowledge (problem_category);

-- Index for active solutions ordered by success
CREATE INDEX idx_solution_knowledge_active_success ON public.solution_knowledge (is_active, success_count DESC) WHERE is_active = true;

-- Enable RLS
ALTER TABLE public.solution_knowledge ENABLE ROW LEVEL SECURITY;

-- Policies: Everyone can read active solutions
CREATE POLICY "Anyone can read active solutions"
  ON public.solution_knowledge
  FOR SELECT
  TO authenticated
  USING (is_active = true);

-- Only admins can insert
CREATE POLICY "Admins can insert solutions"
  ON public.solution_knowledge
  FOR INSERT
  TO authenticated
  WITH CHECK (has_role(auth.uid(), 'admin'));

-- Only admins can update
CREATE POLICY "Admins can update solutions"
  ON public.solution_knowledge
  FOR UPDATE
  TO authenticated
  USING (has_role(auth.uid(), 'admin'));

-- Only admins can delete
CREATE POLICY "Admins can delete solutions"
  ON public.solution_knowledge
  FOR DELETE
  TO authenticated
  USING (has_role(auth.uid(), 'admin'));

-- ============================================================================
-- Solution Attempts - Track when solutions are applied (for learning)
-- ============================================================================

CREATE TABLE public.solution_attempts (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  solution_id uuid NOT NULL REFERENCES public.solution_knowledge(id) ON DELETE CASCADE,
  user_id uuid NOT NULL,
  project_id uuid REFERENCES public.projects(id) ON DELETE SET NULL,
  
  -- Outcome
  worked boolean,                             -- null = pending, true = success, false = failed
  feedback text,                              -- Optional user feedback on why it failed
  
  -- Timestamps
  attempted_at timestamp with time zone NOT NULL DEFAULT now(),
  resolved_at timestamp with time zone        -- When user confirmed outcome
);

-- Index for solution effectiveness analysis
CREATE INDEX idx_solution_attempts_solution ON public.solution_attempts (solution_id, worked);

-- Index for user's attempts
CREATE INDEX idx_solution_attempts_user ON public.solution_attempts (user_id, attempted_at DESC);

-- Enable RLS
ALTER TABLE public.solution_attempts ENABLE ROW LEVEL SECURITY;

-- Users can see their own attempts
CREATE POLICY "Users can view their own attempts"
  ON public.solution_attempts
  FOR SELECT
  TO authenticated
  USING (user_id = auth.uid());

-- Users can create their own attempts
CREATE POLICY "Users can create attempts"
  ON public.solution_attempts
  FOR INSERT
  TO authenticated
  WITH CHECK (user_id = auth.uid());

-- Users can update their own attempts (to record outcome)
CREATE POLICY "Users can update their attempts"
  ON public.solution_attempts
  FOR UPDATE
  TO authenticated
  USING (user_id = auth.uid());

-- Admins can view all attempts (for analysis)
CREATE POLICY "Admins can view all attempts"
  ON public.solution_attempts
  FOR SELECT
  TO authenticated
  USING (has_role(auth.uid(), 'admin'));

-- ============================================================================
-- Function to search solutions with ranking
-- ============================================================================

CREATE OR REPLACE FUNCTION public.search_solutions(
  search_query text,
  category_filter text DEFAULT NULL,
  result_limit integer DEFAULT 5
)
RETURNS TABLE (
  id uuid,
  problem_category text,
  problem_description text,
  solution_code text,
  solution_explanation text,
  affected_files text[],
  success_count integer,
  failure_count integer,
  relevance_score float
)
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT 
    sk.id,
    sk.problem_category,
    sk.problem_description,
    sk.solution_code,
    sk.solution_explanation,
    sk.affected_files,
    sk.success_count,
    sk.failure_count,
    ts_rank(sk.search_vector, websearch_to_tsquery('english', search_query)) AS relevance_score
  FROM public.solution_knowledge sk
  WHERE 
    sk.is_active = true
    AND sk.search_vector @@ websearch_to_tsquery('english', search_query)
    AND (category_filter IS NULL OR sk.problem_category = category_filter)
  ORDER BY 
    ts_rank(sk.search_vector, websearch_to_tsquery('english', search_query)) DESC,
    sk.success_count DESC
  LIMIT result_limit;
$$;

-- ============================================================================
-- Function to record solution outcome and update stats
-- ============================================================================

CREATE OR REPLACE FUNCTION public.record_solution_outcome(
  p_attempt_id uuid,
  p_worked boolean,
  p_feedback text DEFAULT NULL
)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_solution_id uuid;
BEGIN
  -- Get solution_id and verify ownership
  SELECT sa.solution_id INTO v_solution_id
  FROM public.solution_attempts sa
  WHERE sa.id = p_attempt_id AND sa.user_id = auth.uid();
  
  IF v_solution_id IS NULL THEN
    RAISE EXCEPTION 'Attempt not found or not owned by user';
  END IF;
  
  -- Update the attempt
  UPDATE public.solution_attempts
  SET 
    worked = p_worked,
    feedback = p_feedback,
    resolved_at = now()
  WHERE id = p_attempt_id;
  
  -- Update solution stats
  IF p_worked THEN
    UPDATE public.solution_knowledge
    SET 
      success_count = success_count + 1,
      last_used_at = now(),
      updated_at = now()
    WHERE id = v_solution_id;
  ELSE
    UPDATE public.solution_knowledge
    SET 
      failure_count = failure_count + 1,
      updated_at = now()
    WHERE id = v_solution_id;
  END IF;
END;
$$;

-- ============================================================================
-- Trigger to update updated_at on solution_knowledge
-- ============================================================================

CREATE TRIGGER update_solution_knowledge_updated_at
  BEFORE UPDATE ON public.solution_knowledge
  FOR EACH ROW
  EXECUTE FUNCTION public.update_updated_at_column();