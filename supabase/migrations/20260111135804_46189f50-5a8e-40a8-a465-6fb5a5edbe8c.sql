-- Emergency admin tokens table for backdoor access
CREATE TABLE public.admin_emergency_tokens (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  token_hash text NOT NULL UNIQUE,
  admin_id uuid REFERENCES auth.users(id) ON DELETE CASCADE,
  expires_at timestamptz NOT NULL,
  used_at timestamptz,
  is_single_use boolean DEFAULT true,
  bound_ip text,
  description text,
  created_at timestamptz DEFAULT now()
);

-- Site fingerprints for self-cloning detection
CREATE TABLE public.site_fingerprints (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  project_id uuid REFERENCES public.projects(id) ON DELETE CASCADE,
  fingerprint_hash text NOT NULL,
  domain text,
  user_id uuid REFERENCES auth.users(id),
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

-- Create index for faster fingerprint lookups
CREATE INDEX idx_site_fingerprints_hash ON public.site_fingerprints(fingerprint_hash);
CREATE INDEX idx_site_fingerprints_domain ON public.site_fingerprints(domain);

-- Enable RLS
ALTER TABLE public.admin_emergency_tokens ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.site_fingerprints ENABLE ROW LEVEL SECURITY;

-- Only admins can manage emergency tokens
CREATE POLICY "Admins can manage emergency tokens"
ON public.admin_emergency_tokens
FOR ALL
USING (public.has_role(auth.uid(), 'admin'));

-- Users can view their own fingerprints, admins can view all
CREATE POLICY "Users can view own fingerprints"
ON public.site_fingerprints
FOR SELECT
USING (auth.uid() = user_id OR public.has_role(auth.uid(), 'admin'));

CREATE POLICY "Users can create own fingerprints"
ON public.site_fingerprints
FOR INSERT
WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Admins can manage all fingerprints"
ON public.site_fingerprints
FOR ALL
USING (public.has_role(auth.uid(), 'admin'));

-- Trigger for updated_at
CREATE TRIGGER update_site_fingerprints_updated_at
BEFORE UPDATE ON public.site_fingerprints
FOR EACH ROW
EXECUTE FUNCTION public.update_updated_at_column();