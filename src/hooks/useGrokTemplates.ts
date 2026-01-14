import { useState, useCallback } from 'react';
import { supabase } from '@/integrations/supabase/client';

interface GrokTemplate {
  id: string;
  name: string;
  slug: string;
  category: string;
  subcategory?: string;
  description?: string;
  preview_image?: string;
  html_template: string;
  css_template?: string;
  js_template?: string;
  features?: string[];
  is_featured: boolean;
  is_premium: boolean;
  usage_count: number;
  rating: number;
}

interface ScaffoldResult {
  framework: string;
  structure: Record<string, string>;
  dependencies?: string[];
  description?: string;
}

interface MVPResult {
  html: string;
  idea: string;
}

export function useGrokTemplates() {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Get list of templates
  const getTemplates = useCallback(async (category?: string): Promise<GrokTemplate[]> => {
    setLoading(true);
    setError(null);

    try {
      let query = supabase
        .from('grok_templates')
        .select('*')
        .order('usage_count', { ascending: false });

      if (category) {
        query = query.eq('category', category);
      }

      const { data, error: queryError } = await query.limit(50);

      if (queryError) throw queryError;
      return (data || []) as GrokTemplate[];
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Failed to load templates';
      setError(message);
      return [];
    } finally {
      setLoading(false);
    }
  }, []);

  // Get a specific template with customizations
  const getTemplate = useCallback(async (
    slug: string,
    customizations?: Record<string, unknown>
  ): Promise<GrokTemplate | null> => {
    setLoading(true);
    setError(null);

    try {
      const { data, error: fnError } = await supabase.functions.invoke('grok-scaffold', {
        body: {
          action: 'template',
          templateSlug: slug,
          customizations,
        },
      });

      if (fnError) throw fnError;
      return data?.template || null;
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Failed to load template';
      setError(message);
      return null;
    } finally {
      setLoading(false);
    }
  }, []);

  // Generate project scaffold
  const generateScaffold = useCallback(async (
    framework: 'react' | 'nextjs' | 'html',
    projectType: string
  ): Promise<ScaffoldResult | null> => {
    setLoading(true);
    setError(null);

    try {
      const { data, error: fnError } = await supabase.functions.invoke('grok-scaffold', {
        body: {
          action: 'scaffold',
          framework,
          projectType,
        },
      });

      if (fnError) throw fnError;
      return data?.scaffold || null;
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Scaffold generation failed';
      setError(message);
      return null;
    } finally {
      setLoading(false);
    }
  }, []);

  // Generate complete MVP from idea
  const generateMVP = useCallback(async (idea: string): Promise<MVPResult | null> => {
    setLoading(true);
    setError(null);

    try {
      const { data, error: fnError } = await supabase.functions.invoke('grok-scaffold', {
        body: {
          action: 'mvp',
          idea,
        },
      });

      if (fnError) throw fnError;
      return {
        html: data?.html || '',
        idea: data?.idea || idea,
      };
    } catch (err) {
      const message = err instanceof Error ? err.message : 'MVP generation failed';
      setError(message);
      return null;
    } finally {
      setLoading(false);
    }
  }, []);

  // Generate VR/AR scene
  const generateXR = useCallback(async (
    description: string,
    type: 'vr' | 'ar' = 'vr',
    framework: 'aframe' | 'threejs' = 'aframe'
  ): Promise<{ html: string; type: string } | null> => {
    setLoading(true);
    setError(null);

    try {
      const { data, error: fnError } = await supabase.functions.invoke('grok-xr', {
        body: {
          action: type === 'ar' ? 'generate_ar' : 'generate_vr',
          description,
          framework,
        },
      });

      if (fnError) throw fnError;
      return {
        html: data?.html || '',
        type: data?.type || type,
      };
    } catch (err) {
      const message = err instanceof Error ? err.message : 'XR generation failed';
      setError(message);
      return null;
    } finally {
      setLoading(false);
    }
  }, []);

  // Get template categories
  const getCategories = useCallback(async (): Promise<string[]> => {
    try {
      const { data } = await supabase
        .from('grok_templates')
        .select('category')
        .order('category');

      const categories = [...new Set((data || []).map((t: { category: string }) => t.category))];
      return categories;
    } catch {
      return [];
    }
  }, []);

  return {
    loading,
    error,
    getTemplates,
    getTemplate,
    generateScaffold,
    generateMVP,
    generateXR,
    getCategories,
  };
}
