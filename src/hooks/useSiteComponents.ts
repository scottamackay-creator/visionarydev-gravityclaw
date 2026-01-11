import { useState, useEffect } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { useToast } from '@/hooks/use-toast';

export interface SiteComponent {
  id: string;
  component_path: string;
  component_name: string;
  component_type: 'page' | 'component' | 'hook' | 'style' | 'utility' | 'context';
  current_hash: string | null;
  dependencies: string[];
  last_modified: string;
  is_critical: boolean;
  description: string | null;
  created_at: string;
  updated_at: string;
}

export interface GroupedComponents {
  pages: SiteComponent[];
  components: SiteComponent[];
  hooks: SiteComponent[];
  styles: SiteComponent[];
  utilities: SiteComponent[];
  contexts: SiteComponent[];
}

export function useSiteComponents() {
  const [components, setComponents] = useState<SiteComponent[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const { toast } = useToast();

  const fetchComponents = async () => {
    try {
      setLoading(true);
      const { data, error: fetchError } = await supabase
        .from('site_components')
        .select('*')
        .order('component_type')
        .order('component_name');

      if (fetchError) throw fetchError;
      setComponents(data as SiteComponent[]);
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Failed to fetch components';
      setError(message);
      toast({
        title: 'Error',
        description: message,
        variant: 'destructive',
      });
    } finally {
      setLoading(false);
    }
  };

  const addComponent = async (component: Omit<SiteComponent, 'id' | 'created_at' | 'updated_at' | 'current_hash'>) => {
    try {
      const { data, error: insertError } = await supabase
        .from('site_components')
        .insert(component)
        .select()
        .single();

      if (insertError) throw insertError;
      setComponents(prev => [...prev, data as SiteComponent]);
      toast({ title: 'Component added', description: component.component_name });
      return data as SiteComponent;
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Failed to add component';
      toast({ title: 'Error', description: message, variant: 'destructive' });
      throw err;
    }
  };

  const updateComponent = async (id: string, updates: Partial<SiteComponent>) => {
    try {
      const { data, error: updateError } = await supabase
        .from('site_components')
        .update(updates)
        .eq('id', id)
        .select()
        .single();

      if (updateError) throw updateError;
      setComponents(prev => prev.map(c => c.id === id ? data as SiteComponent : c));
      return data as SiteComponent;
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Failed to update component';
      toast({ title: 'Error', description: message, variant: 'destructive' });
      throw err;
    }
  };

  const groupedComponents: GroupedComponents = {
    pages: components.filter(c => c.component_type === 'page'),
    components: components.filter(c => c.component_type === 'component'),
    hooks: components.filter(c => c.component_type === 'hook'),
    styles: components.filter(c => c.component_type === 'style'),
    utilities: components.filter(c => c.component_type === 'utility'),
    contexts: components.filter(c => c.component_type === 'context'),
  };

  useEffect(() => {
    fetchComponents();
  }, []);

  return {
    components,
    groupedComponents,
    loading,
    error,
    fetchComponents,
    addComponent,
    updateComponent,
  };
}
