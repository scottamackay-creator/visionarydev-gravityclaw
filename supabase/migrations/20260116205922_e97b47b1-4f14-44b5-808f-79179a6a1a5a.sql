-- Create legal_audits table for storing compliance audit results
CREATE TABLE public.legal_audits (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  project_id UUID REFERENCES public.projects(id) ON DELETE CASCADE,
  user_id UUID NOT NULL,
  region TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'running', 'completed', 'failed')),
  findings JSONB DEFAULT '[]'::jsonb,
  score INTEGER CHECK (score >= 0 AND score <= 100),
  recommendations JSONB DEFAULT '[]'::jsonb,
  regulations_checked TEXT[] DEFAULT '{}',
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  completed_at TIMESTAMP WITH TIME ZONE
);

-- Create legal_regulations table for storing regulation requirements
CREATE TABLE public.legal_regulations (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  region TEXT NOT NULL,
  regulation_name TEXT NOT NULL,
  regulation_code TEXT NOT NULL,
  requirements JSONB NOT NULL DEFAULT '[]'::jsonb,
  description TEXT,
  official_url TEXT,
  last_updated TIMESTAMP WITH TIME ZONE DEFAULT now(),
  is_active BOOLEAN DEFAULT true,
  UNIQUE(region, regulation_code)
);

-- Create scraping_rate_limits table for tracking scraping activity
CREATE TABLE public.scraping_rate_limits (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID NOT NULL,
  domain TEXT NOT NULL,
  request_count INTEGER NOT NULL DEFAULT 1,
  window_start TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  UNIQUE(user_id, domain, window_start)
);

-- Enable RLS
ALTER TABLE public.legal_audits ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.legal_regulations ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.scraping_rate_limits ENABLE ROW LEVEL SECURITY;

-- RLS for legal_audits - users can see their own audits
CREATE POLICY "Users can view their own audits" ON public.legal_audits
  FOR SELECT USING (auth.uid() = user_id);

CREATE POLICY "Users can create their own audits" ON public.legal_audits
  FOR INSERT WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update their own audits" ON public.legal_audits
  FOR UPDATE USING (auth.uid() = user_id);

-- RLS for legal_regulations - everyone can view active regulations
CREATE POLICY "Anyone can view active regulations" ON public.legal_regulations
  FOR SELECT USING (is_active = true);

-- RLS for scraping_rate_limits - users can manage their own limits
CREATE POLICY "Users can view their own rate limits" ON public.scraping_rate_limits
  FOR SELECT USING (auth.uid() = user_id);

CREATE POLICY "Users can insert their own rate limits" ON public.scraping_rate_limits
  FOR INSERT WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update their own rate limits" ON public.scraping_rate_limits
  FOR UPDATE USING (auth.uid() = user_id);

-- Create function to check and update scraping rate limit
CREATE OR REPLACE FUNCTION public.check_scraping_rate_limit(
  p_user_id UUID,
  p_domain TEXT,
  p_max_per_hour INTEGER DEFAULT 10,
  p_max_per_day INTEGER DEFAULT 50
) RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_hour_ago TIMESTAMP WITH TIME ZONE := now() - INTERVAL '1 hour';
  v_day_ago TIMESTAMP WITH TIME ZONE := now() - INTERVAL '1 day';
  v_domain_count INTEGER;
  v_daily_count INTEGER;
  v_result JSONB;
BEGIN
  -- Count requests for this domain in the last hour
  SELECT COALESCE(SUM(request_count), 0) INTO v_domain_count
  FROM scraping_rate_limits
  WHERE user_id = p_user_id
    AND domain = p_domain
    AND window_start >= v_hour_ago;

  -- Count all requests in the last day
  SELECT COALESCE(SUM(request_count), 0) INTO v_daily_count
  FROM scraping_rate_limits
  WHERE user_id = p_user_id
    AND window_start >= v_day_ago;

  -- Check limits
  IF v_domain_count >= p_max_per_hour THEN
    RETURN jsonb_build_object(
      'allowed', false,
      'reason', 'hourly_domain_limit',
      'current_count', v_domain_count,
      'limit', p_max_per_hour,
      'reset_at', (SELECT MAX(window_start) + INTERVAL '1 hour' FROM scraping_rate_limits WHERE user_id = p_user_id AND domain = p_domain AND window_start >= v_hour_ago)
    );
  END IF;

  IF v_daily_count >= p_max_per_day THEN
    RETURN jsonb_build_object(
      'allowed', false,
      'reason', 'daily_limit',
      'current_count', v_daily_count,
      'limit', p_max_per_day,
      'reset_at', (SELECT MIN(window_start) + INTERVAL '1 day' FROM scraping_rate_limits WHERE user_id = p_user_id AND window_start >= v_day_ago)
    );
  END IF;

  -- Record the request
  INSERT INTO scraping_rate_limits (user_id, domain, request_count, window_start)
  VALUES (p_user_id, p_domain, 1, date_trunc('minute', now()))
  ON CONFLICT (user_id, domain, window_start) 
  DO UPDATE SET request_count = scraping_rate_limits.request_count + 1;

  RETURN jsonb_build_object(
    'allowed', true,
    'domain_remaining', p_max_per_hour - v_domain_count - 1,
    'daily_remaining', p_max_per_day - v_daily_count - 1
  );
END;
$$;

-- Insert default regulations
INSERT INTO public.legal_regulations (region, regulation_name, regulation_code, requirements, description, official_url) VALUES
('EU', 'General Data Protection Regulation', 'GDPR', 
  '[{"id": "consent", "name": "Cookie Consent", "required": true, "description": "Must obtain explicit consent for non-essential cookies"},
    {"id": "privacy_policy", "name": "Privacy Policy", "required": true, "description": "Clear privacy policy explaining data collection and use"},
    {"id": "data_rights", "name": "Data Subject Rights", "required": true, "description": "Provide access, rectification, erasure, portability rights"},
    {"id": "dpo", "name": "Data Protection Officer", "required": false, "description": "Required for large-scale processing"},
    {"id": "breach_notification", "name": "Breach Notification", "required": true, "description": "72-hour notification requirement"}]'::jsonb,
  'EU regulation on data protection and privacy', 'https://gdpr-info.eu/'),

('US-CA', 'California Consumer Privacy Act', 'CCPA',
  '[{"id": "do_not_sell", "name": "Do Not Sell My Info", "required": true, "description": "Opt-out mechanism for data sales"},
    {"id": "privacy_notice", "name": "Privacy Notice", "required": true, "description": "Describe data collection practices"},
    {"id": "deletion_rights", "name": "Deletion Rights", "required": true, "description": "Allow consumers to request deletion"},
    {"id": "non_discrimination", "name": "Non-Discrimination", "required": true, "description": "Cannot discriminate against users exercising rights"}]'::jsonb,
  'California privacy law', 'https://oag.ca.gov/privacy/ccpa'),

('US', 'Americans with Disabilities Act', 'ADA',
  '[{"id": "wcag_aa", "name": "WCAG 2.1 AA", "required": true, "description": "Web content accessibility guidelines"},
    {"id": "alt_text", "name": "Alt Text for Images", "required": true, "description": "All images must have descriptive alt text"},
    {"id": "keyboard_nav", "name": "Keyboard Navigation", "required": true, "description": "Full keyboard accessibility"},
    {"id": "color_contrast", "name": "Color Contrast", "required": true, "description": "Sufficient color contrast ratios"}]'::jsonb,
  'Accessibility requirements for websites', 'https://www.ada.gov/'),

('CA', 'Personal Information Protection and Electronic Documents Act', 'PIPEDA',
  '[{"id": "consent", "name": "Meaningful Consent", "required": true, "description": "Consent for collection and use of personal info"},
    {"id": "accountability", "name": "Accountability", "required": true, "description": "Designate privacy officer"},
    {"id": "access", "name": "Access Rights", "required": true, "description": "Individuals can access their personal info"}]'::jsonb,
  'Canadian federal privacy law', 'https://www.priv.gc.ca/en/privacy-topics/privacy-laws-in-canada/the-personal-information-protection-and-electronic-documents-act-pipeda/'),

('AU', 'Privacy Act', 'PRIVACY_ACT_AU',
  '[{"id": "app", "name": "Australian Privacy Principles", "required": true, "description": "13 principles governing personal info handling"},
    {"id": "collection_notice", "name": "Collection Notice", "required": true, "description": "Notify individuals when collecting info"},
    {"id": "data_quality", "name": "Data Quality", "required": true, "description": "Keep personal info accurate and up-to-date"}]'::jsonb,
  'Australian privacy legislation', 'https://www.oaic.gov.au/privacy/the-privacy-act'),

('BR', 'Lei Geral de Proteção de Dados', 'LGPD',
  '[{"id": "legal_basis", "name": "Legal Basis", "required": true, "description": "Must have legal basis for processing"},
    {"id": "data_subject_rights", "name": "Data Subject Rights", "required": true, "description": "Similar to GDPR rights"},
    {"id": "dpo", "name": "Data Protection Officer", "required": true, "description": "Mandatory DPO appointment"}]'::jsonb,
  'Brazilian data protection law', 'https://www.gov.br/cidadania/pt-br/acesso-a-informacao/lgpd'),

('GLOBAL', 'CAN-SPAM Act', 'CAN_SPAM',
  '[{"id": "unsubscribe", "name": "Unsubscribe Mechanism", "required": true, "description": "Easy opt-out in all commercial emails"},
    {"id": "sender_info", "name": "Sender Information", "required": true, "description": "Accurate from/reply-to headers"},
    {"id": "subject_line", "name": "Honest Subject Lines", "required": true, "description": "No deceptive subject lines"}]'::jsonb,
  'US email marketing regulation', 'https://www.ftc.gov/business-guidance/resources/can-spam-act-compliance-guide-business'),

('GLOBAL', 'Children''s Online Privacy Protection Act', 'COPPA',
  '[{"id": "parental_consent", "name": "Parental Consent", "required": true, "description": "Verifiable parental consent for under-13"},
    {"id": "privacy_policy", "name": "Child-Focused Privacy Policy", "required": true, "description": "Clear policy about data from children"},
    {"id": "data_minimization", "name": "Data Minimization", "required": true, "description": "Collect only necessary data from children"}]'::jsonb,
  'US law protecting children online', 'https://www.ftc.gov/legal-library/browse/rules/childrens-online-privacy-protection-rule-coppa');

-- Create index for faster lookups
CREATE INDEX idx_legal_audits_user ON public.legal_audits(user_id);
CREATE INDEX idx_legal_audits_project ON public.legal_audits(project_id);
CREATE INDEX idx_legal_regulations_region ON public.legal_regulations(region);
CREATE INDEX idx_scraping_rate_limits_lookup ON public.scraping_rate_limits(user_id, domain, window_start);