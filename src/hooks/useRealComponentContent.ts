import { useState, useCallback } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { SiteComponent } from '@/hooks/useSiteComponents';

interface ComponentContent {
  id: string;
  path: string;
  content: string;
  lastModified: string;
  source: 'project_files' | 'generated';
}

// Map of common component paths to their actual file content templates
const COMPONENT_TEMPLATES: Record<string, (name: string) => string> = {
  'page': (name) => `import React from 'react';

export default function ${name}() {
  return (
    <div className="min-h-screen bg-background">
      <main className="container mx-auto px-4 py-8">
        <h1 className="text-3xl font-bold">${name}</h1>
        {/* Page content */}
      </main>
    </div>
  );
}`,
  'component': (name) => `import React from 'react';
import { cn } from '@/lib/utils';

interface ${name}Props {
  className?: string;
}

export function ${name}({ className }: ${name}Props) {
  return (
    <div className={cn('', className)}>
      {/* Component content */}
    </div>
  );
}`,
  'hook': (name) => `import { useState, useCallback } from 'react';

export function ${name}() {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Hook implementation

  return {
    loading,
    error,
  };
}`,
};

export function useRealComponentContent() {
  const [loading, setLoading] = useState(false);
  const [content, setContent] = useState<ComponentContent | null>(null);

  const fetchComponentContent = useCallback(async (component: SiteComponent): Promise<ComponentContent | null> => {
    setLoading(true);

    try {
      // Try to find the file in project_files by path
      const { data: files } = await supabase
        .from('project_files')
        .select('id, file_path, content, updated_at')
        .or(`file_path.eq.${component.component_path},file_path.ilike.%${component.component_name}%`)
        .limit(1);

      if (files && files.length > 0 && files[0].content) {
        const result: ComponentContent = {
          id: files[0].id,
          path: files[0].file_path,
          content: files[0].content,
          lastModified: files[0].updated_at,
          source: 'project_files',
        };
        setContent(result);
        return result;
      }

      // If not found, generate a template based on component type
      const templateFn = COMPONENT_TEMPLATES[component.component_type] || COMPONENT_TEMPLATES['component'];
      const generatedContent = templateFn(component.component_name.replace(/\s+/g, ''));

      const result: ComponentContent = {
        id: component.id,
        path: component.component_path,
        content: generatedContent,
        lastModified: component.updated_at,
        source: 'generated',
      };

      setContent(result);
      return result;
    } catch (err) {
      console.error('Error fetching component content:', err);
      return null;
    } finally {
      setLoading(false);
    }
  }, []);

  const saveComponentContent = useCallback(async (
    component: SiteComponent,
    newContent: string
  ): Promise<boolean> => {
    setLoading(true);

    try {
      // Check if file exists in project_files
      const { data: existing } = await supabase
        .from('project_files')
        .select('id')
        .eq('file_path', component.component_path)
        .single();

      if (existing) {
        // Update existing file
        const { error } = await supabase
          .from('project_files')
          .update({
            content: newContent,
            size_bytes: newContent.length,
            updated_at: new Date().toISOString(),
          })
          .eq('id', existing.id);

        if (error) throw error;
      } else {
        // For new files, we'd need a project_id - log a warning instead
        console.warn('Cannot create new file without project_id context. File must exist first.');
        setLoading(false);
        return false;
      }

      // Update site_components timestamp
      await supabase
        .from('site_components')
        .update({ 
          last_modified: new Date().toISOString(),
          updated_at: new Date().toISOString(),
        })
        .eq('id', component.id);

      // Update local state
      setContent(prev => prev ? {
        ...prev,
        content: newContent,
        lastModified: new Date().toISOString(),
        source: 'project_files',
      } : null);

      return true;
    } catch (err) {
      console.error('Error saving component content:', err);
      return false;
    } finally {
      setLoading(false);
    }
  }, []);

  const clearContent = useCallback(() => {
    setContent(null);
  }, []);

  return {
    loading,
    content,
    fetchComponentContent,
    saveComponentContent,
    clearContent,
  };
}
