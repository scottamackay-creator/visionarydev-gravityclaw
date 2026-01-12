-- Phase 1: Behavioral Analysis for Neo 2.0
CREATE TABLE IF NOT EXISTS public.user_behavior_patterns (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE,
  ip_address TEXT,
  pattern_type TEXT NOT NULL, -- login, velocity, location, device
  pattern_data JSONB DEFAULT '{}',
  anomaly_score FLOAT DEFAULT 0,
  flagged BOOLEAN DEFAULT false,
  created_at TIMESTAMPTZ DEFAULT now()
);

-- Enable RLS
ALTER TABLE public.user_behavior_patterns ENABLE ROW LEVEL SECURITY;

-- Admin-only access
CREATE POLICY "Admins can manage behavior patterns"
ON public.user_behavior_patterns
FOR ALL
USING (
  EXISTS (
    SELECT 1 FROM public.user_roles 
    WHERE user_roles.user_id = auth.uid() 
    AND user_roles.role = 'admin'
  )
);

-- Phase 3: Quick Confirmations (Solo Commander)
CREATE TABLE IF NOT EXISTS public.quick_confirmations (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  change_id UUID REFERENCES public.control_room_changes(id) ON DELETE CASCADE,
  confirmed BOOLEAN DEFAULT false,
  confirmed_at TIMESTAMPTZ,
  auto_cancelled BOOLEAN DEFAULT false,
  undo_available_until TIMESTAMPTZ,
  created_at TIMESTAMPTZ DEFAULT now()
);

ALTER TABLE public.quick_confirmations ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Admins can manage confirmations"
ON public.quick_confirmations
FOR ALL
USING (
  EXISTS (
    SELECT 1 FROM public.user_roles 
    WHERE user_roles.user_id = auth.uid() 
    AND user_roles.role = 'admin'
  )
);

-- Phase 4: Health Predictions
CREATE TABLE IF NOT EXISTS public.health_predictions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  prediction_type TEXT NOT NULL, -- failure, traffic, performance, security
  severity TEXT DEFAULT 'medium',
  title TEXT NOT NULL,
  description TEXT,
  predicted_at TIMESTAMPTZ NOT NULL,
  confidence_score FLOAT DEFAULT 0.5,
  resolved BOOLEAN DEFAULT false,
  resolved_at TIMESTAMPTZ,
  ai_recommendation TEXT,
  created_at TIMESTAMPTZ DEFAULT now()
);

ALTER TABLE public.health_predictions ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Admins can manage predictions"
ON public.health_predictions
FOR ALL
USING (
  EXISTS (
    SELECT 1 FROM public.user_roles 
    WHERE user_roles.user_id = auth.uid() 
    AND user_roles.role = 'admin'
  )
);

-- Phase 5: Auto Backups
CREATE TABLE IF NOT EXISTS public.auto_backups (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  backup_type TEXT NOT NULL, -- hourly, daily, manual
  file_count INTEGER DEFAULT 0,
  component_count INTEGER DEFAULT 0,
  version_count INTEGER DEFAULT 0,
  size_bytes BIGINT DEFAULT 0,
  storage_path TEXT,
  checksum TEXT,
  status TEXT DEFAULT 'pending', -- pending, completed, failed
  error_message TEXT,
  created_at TIMESTAMPTZ DEFAULT now(),
  completed_at TIMESTAMPTZ
);

ALTER TABLE public.auto_backups ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Admins can manage backups"
ON public.auto_backups
FOR ALL
USING (
  EXISTS (
    SELECT 1 FROM public.user_roles 
    WHERE user_roles.user_id = auth.uid() 
    AND user_roles.role = 'admin'
  )
);

-- Phase 5: Living Documentation
CREATE TABLE IF NOT EXISTS public.living_docs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  doc_type TEXT NOT NULL, -- component, function, page, architecture
  title TEXT NOT NULL,
  description TEXT,
  content TEXT,
  related_path TEXT,
  auto_generated BOOLEAN DEFAULT true,
  last_analyzed_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ DEFAULT now(),
  updated_at TIMESTAMPTZ DEFAULT now()
);

ALTER TABLE public.living_docs ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Admins can manage docs"
ON public.living_docs
FOR ALL
USING (
  EXISTS (
    SELECT 1 FROM public.user_roles 
    WHERE user_roles.user_id = auth.uid() 
    AND user_roles.role = 'admin'
  )
);

-- Phase 6: Webhook Configurations
CREATE TABLE IF NOT EXISTS public.webhook_configs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name TEXT NOT NULL,
  url TEXT NOT NULL,
  events TEXT[] DEFAULT '{}', -- security, deployment, backup, health
  secret_hash TEXT,
  is_active BOOLEAN DEFAULT true,
  last_triggered_at TIMESTAMPTZ,
  failure_count INTEGER DEFAULT 0,
  created_at TIMESTAMPTZ DEFAULT now(),
  updated_at TIMESTAMPTZ DEFAULT now()
);

ALTER TABLE public.webhook_configs ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Admins can manage webhooks"
ON public.webhook_configs
FOR ALL
USING (
  EXISTS (
    SELECT 1 FROM public.user_roles 
    WHERE user_roles.user_id = auth.uid() 
    AND user_roles.role = 'admin'
  )
);

-- Add learning columns to solution_knowledge if they don't exist
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns 
    WHERE table_name = 'solution_knowledge' AND column_name = 'accepted'
  ) THEN
    ALTER TABLE public.solution_knowledge ADD COLUMN accepted BOOLEAN;
    ALTER TABLE public.solution_knowledge ADD COLUMN rejected_reason TEXT;
    ALTER TABLE public.solution_knowledge ADD COLUMN learned_at TIMESTAMPTZ;
  END IF;
END $$;

-- Create indexes for performance
CREATE INDEX IF NOT EXISTS idx_behavior_patterns_user ON public.user_behavior_patterns(user_id);
CREATE INDEX IF NOT EXISTS idx_behavior_patterns_flagged ON public.user_behavior_patterns(flagged) WHERE flagged = true;
CREATE INDEX IF NOT EXISTS idx_health_predictions_resolved ON public.health_predictions(resolved) WHERE resolved = false;
CREATE INDEX IF NOT EXISTS idx_auto_backups_status ON public.auto_backups(status);
CREATE INDEX IF NOT EXISTS idx_living_docs_type ON public.living_docs(doc_type);
CREATE INDEX IF NOT EXISTS idx_webhook_configs_active ON public.webhook_configs(is_active) WHERE is_active = true;