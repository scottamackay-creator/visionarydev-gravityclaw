-- Create known_devices table for persistent device tracking
CREATE TABLE public.known_devices (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL,
  device_fingerprint TEXT UNIQUE NOT NULL,
  device_name TEXT,
  device_type TEXT DEFAULT 'desktop',
  custom_name TEXT,
  last_seen TIMESTAMPTZ DEFAULT now(),
  first_seen TIMESTAMPTZ DEFAULT now(),
  is_trusted BOOLEAN DEFAULT false,
  is_hidden BOOLEAN DEFAULT false,
  created_at TIMESTAMPTZ DEFAULT now()
);

-- Create index for faster queries
CREATE INDEX idx_known_devices_user_id ON public.known_devices(user_id);
CREATE INDEX idx_known_devices_fingerprint ON public.known_devices(device_fingerprint);

-- Enable RLS
ALTER TABLE public.known_devices ENABLE ROW LEVEL SECURITY;

-- RLS Policies
CREATE POLICY "Users can view own devices"
  ON public.known_devices FOR SELECT
  USING (user_id = auth.uid());

CREATE POLICY "Users can insert own devices"
  ON public.known_devices FOR INSERT
  WITH CHECK (user_id = auth.uid());

CREATE POLICY "Users can update own devices"
  ON public.known_devices FOR UPDATE
  USING (user_id = auth.uid());

CREATE POLICY "Users can delete own devices"
  ON public.known_devices FOR DELETE
  USING (user_id = auth.uid());

CREATE POLICY "Admins can view all devices"
  ON public.known_devices FOR SELECT
  USING (public.has_role(auth.uid(), 'admin'::app_role));