-- Create site_components table - Registry of all modifiable site elements
CREATE TABLE public.site_components (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  component_path TEXT NOT NULL UNIQUE,
  component_name TEXT NOT NULL,
  component_type TEXT NOT NULL CHECK (component_type IN ('page', 'component', 'hook', 'style', 'utility', 'context')),
  current_hash TEXT,
  dependencies TEXT[] DEFAULT '{}',
  last_modified TIMESTAMP WITH TIME ZONE DEFAULT now(),
  is_critical BOOLEAN DEFAULT false,
  description TEXT,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Create control_room_changes table - Audit log of all changes
CREATE TABLE public.control_room_changes (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  admin_id UUID NOT NULL REFERENCES auth.users(id),
  component_id UUID REFERENCES public.site_components(id),
  component_path TEXT NOT NULL,
  change_type TEXT NOT NULL CHECK (change_type IN ('modify', 'create', 'delete')),
  before_content TEXT,
  after_content TEXT,
  grok_prompt TEXT,
  grok_reasoning TEXT,
  status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'validating', 'staged', 'deployed', 'rolled_back', 'failed')),
  validation_results JSONB DEFAULT '{}',
  error_message TEXT,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  deployed_at TIMESTAMP WITH TIME ZONE,
  rolled_back_at TIMESTAMP WITH TIME ZONE
);

-- Enable RLS
ALTER TABLE public.site_components ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.control_room_changes ENABLE ROW LEVEL SECURITY;

-- RLS Policies - Admin only
CREATE POLICY "Admins can view site components"
  ON public.site_components FOR SELECT
  USING (public.has_role(auth.uid(), 'admin'));

CREATE POLICY "Admins can manage site components"
  ON public.site_components FOR ALL
  USING (public.has_role(auth.uid(), 'admin'));

CREATE POLICY "Admins can view control room changes"
  ON public.control_room_changes FOR SELECT
  USING (public.has_role(auth.uid(), 'admin'));

CREATE POLICY "Admins can manage control room changes"
  ON public.control_room_changes FOR ALL
  USING (public.has_role(auth.uid(), 'admin'));

-- Indexes for performance
CREATE INDEX idx_site_components_type ON public.site_components(component_type);
CREATE INDEX idx_site_components_path ON public.site_components(component_path);
CREATE INDEX idx_control_room_changes_status ON public.control_room_changes(status);
CREATE INDEX idx_control_room_changes_admin ON public.control_room_changes(admin_id);
CREATE INDEX idx_control_room_changes_component ON public.control_room_changes(component_id);

-- Triggers for updated_at
CREATE TRIGGER update_site_components_updated_at
  BEFORE UPDATE ON public.site_components
  FOR EACH ROW
  EXECUTE FUNCTION public.update_updated_at_column();

CREATE TRIGGER update_control_room_changes_updated_at
  BEFORE UPDATE ON public.control_room_changes
  FOR EACH ROW
  EXECUTE FUNCTION public.update_updated_at_column();

-- Seed initial site components registry
INSERT INTO public.site_components (component_path, component_name, component_type, is_critical, description) VALUES
  ('src/pages/Dashboard.tsx', 'Dashboard', 'page', true, 'Main user dashboard'),
  ('src/pages/ChatBuilder.tsx', 'Chat Builder', 'page', true, 'Project chat interface'),
  ('src/pages/Auth.tsx', 'Authentication', 'page', true, 'Login and signup page'),
  ('src/pages/admin/AdminDashboard.tsx', 'Admin Dashboard', 'page', true, 'Admin overview page'),
  ('src/pages/admin/SecurityDashboard.tsx', 'Security Dashboard', 'page', false, 'Security monitoring'),
  ('src/pages/admin/UserManagement.tsx', 'User Management', 'page', false, 'User administration'),
  ('src/components/dashboard/SkillBasedDashboard.tsx', 'Skill Dashboard', 'component', false, 'Skill-based UI'),
  ('src/components/chat/GrokChatInput.tsx', 'Grok Chat Input', 'component', false, 'Chat input component'),
  ('src/components/chat/GrokChatMessage.tsx', 'Grok Chat Message', 'component', false, 'Chat message display'),
  ('src/index.css', 'Global Styles', 'style', true, 'Main CSS file'),
  ('tailwind.config.ts', 'Tailwind Config', 'style', true, 'Tailwind configuration'),
  ('src/contexts/AuthContext.tsx', 'Auth Context', 'context', true, 'Authentication provider'),
  ('src/contexts/ThemeContext.tsx', 'Theme Context', 'context', false, 'Theme provider');