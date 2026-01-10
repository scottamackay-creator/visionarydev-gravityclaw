-- Create subscription tier enum
CREATE TYPE public.subscription_tier AS ENUM ('free', 'pro', 'enterprise');

-- Add subscription columns to profiles
ALTER TABLE public.profiles 
ADD COLUMN subscription_tier subscription_tier DEFAULT 'free',
ADD COLUMN subscription_expires_at timestamptz DEFAULT NULL,
ADD COLUMN is_lifetime_subscription boolean DEFAULT false;

-- Add comments for clarity
COMMENT ON COLUMN public.profiles.subscription_expires_at IS 'NULL means no expiration (lifetime or free tier)';
COMMENT ON COLUMN public.profiles.is_lifetime_subscription IS 'True for lifetime subscribers who never expire';

-- Add admin RLS policies for profiles (admins can view/update all profiles)
CREATE POLICY "Admins can view all profiles" ON public.profiles
FOR SELECT TO authenticated
USING (public.has_role(auth.uid(), 'admin'));

CREATE POLICY "Admins can update all profiles" ON public.profiles
FOR UPDATE TO authenticated
USING (public.has_role(auth.uid(), 'admin'));

-- Add admin RLS policies for user_roles (admins can view/update all roles)
CREATE POLICY "Admins can view all user roles" ON public.user_roles
FOR SELECT TO authenticated
USING (public.has_role(auth.uid(), 'admin'));

CREATE POLICY "Admins can update all user roles" ON public.user_roles
FOR UPDATE TO authenticated
USING (public.has_role(auth.uid(), 'admin'));

-- Add admin RLS policies for templates (admins can manage templates)
CREATE POLICY "Admins can insert templates" ON public.templates
FOR INSERT TO authenticated
WITH CHECK (public.has_role(auth.uid(), 'admin'));

CREATE POLICY "Admins can update templates" ON public.templates
FOR UPDATE TO authenticated
USING (public.has_role(auth.uid(), 'admin'));

CREATE POLICY "Admins can delete templates" ON public.templates
FOR DELETE TO authenticated
USING (public.has_role(auth.uid(), 'admin'));

-- Promote Scott to admin role
UPDATE public.user_roles 
SET role = 'admin' 
WHERE user_id = 'bb0e9185-099a-4804-9882-95809fe195d6';

-- Grant Scott enterprise lifetime subscription
UPDATE public.profiles 
SET subscription_tier = 'enterprise',
    subscription_expires_at = NULL,
    is_lifetime_subscription = true
WHERE user_id = 'bb0e9185-099a-4804-9882-95809fe195d6';