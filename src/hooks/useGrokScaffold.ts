import { useState, useCallback } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { toast } from 'sonner';

type Framework = 'react' | 'nextjs' | 'html';

interface ProjectScaffold {
  framework: string;
  description: string;
  structure: Record<string, string>;
  dependencies?: string[];
}

interface Template {
  id: string;
  name: string;
  slug: string;
  category: string;
  description: string;
  is_featured: boolean;
  usage_count: number;
  html_template?: string;
  css_template?: string;
  js_template?: string;
}

interface MVPResult {
  success: boolean;
  html: string;
  idea: string;
}

export function useGrokScaffold() {
  const [isGenerating, setIsGenerating] = useState(false);
  const [scaffold, setScaffold] = useState<ProjectScaffold | null>(null);
  const [mvp, setMVP] = useState<MVPResult | null>(null);

  const generateScaffold = useCallback(async (
    projectType: string,
    framework: Framework = 'react'
  ): Promise<ProjectScaffold | null> => {
    setIsGenerating(true);
    try {
      const { data, error } = await supabase.functions.invoke('grok-scaffold', {
        body: {
          action: 'scaffold',
          framework,
          projectType,
        },
      });

      if (error) throw error;

      setScaffold(data.scaffold);
      toast.success('Scaffold generated!', {
        description: `${Object.keys(data.scaffold.structure).length} files created`,
      });

      return data.scaffold;
    } catch (error) {
      console.error('Scaffold generation failed:', error);
      toast.error('Failed to generate scaffold');
      return null;
    } finally {
      setIsGenerating(false);
    }
  }, []);

  const generateMVP = useCallback(async (idea: string): Promise<MVPResult | null> => {
    setIsGenerating(true);
    try {
      const { data, error } = await supabase.functions.invoke('grok-scaffold', {
        body: {
          action: 'mvp',
          idea,
        },
      });

      if (error) throw error;

      setMVP(data);
      toast.success('MVP generated!', {
        description: 'Complete working app ready',
      });

      return data;
    } catch (error) {
      console.error('MVP generation failed:', error);
      toast.error('Failed to generate MVP');
      return null;
    } finally {
      setIsGenerating(false);
    }
  }, []);

  const getTemplates = useCallback(async (): Promise<Template[]> => {
    try {
      const { data, error } = await supabase.functions.invoke('grok-scaffold', {
        body: {
          action: 'template',
        },
      });

      if (error) throw error;
      return data.templates || [];
    } catch (error) {
      console.error('Failed to get templates:', error);
      return [];
    }
  }, []);

  const getTemplate = useCallback(async (
    slug: string,
    customizations?: Record<string, unknown>
  ): Promise<Template | null> => {
    try {
      const { data, error } = await supabase.functions.invoke('grok-scaffold', {
        body: {
          action: 'template',
          templateSlug: slug,
          customizations,
        },
      });

      if (error) throw error;
      return data.template || null;
    } catch (error) {
      console.error('Failed to get template:', error);
      return null;
    }
  }, []);

  const previewMVP = useCallback((html: string) => {
    const blob = new Blob([html], { type: 'text/html' });
    const url = URL.createObjectURL(blob);
    window.open(url, '_blank');
    setTimeout(() => URL.revokeObjectURL(url), 60000);
  }, []);

  const downloadScaffold = useCallback((scaffoldData: ProjectScaffold) => {
    // Create a zip-like structure as JSON for now
    const content = JSON.stringify(scaffoldData, null, 2);
    const blob = new Blob([content], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `scaffold-${scaffoldData.framework}.json`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
    toast.success('Scaffold downloaded!');
  }, []);

  return {
    isGenerating,
    scaffold,
    mvp,
    generateScaffold,
    generateMVP,
    getTemplates,
    getTemplate,
    previewMVP,
    downloadScaffold,
  };
}
