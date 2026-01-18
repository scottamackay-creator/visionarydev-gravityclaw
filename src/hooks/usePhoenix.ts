import { useState, useCallback } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { useToast } from '@/hooks/use-toast';

export const PHOENIX_STAGES = {
  1: { label: 'Content Novice', icon: '✏️', color: 'bg-gray-500' },
  2: { label: 'Content Creator', icon: '📝', color: 'bg-orange-500' },
  3: { label: 'Content Strategist', icon: '🔥', color: 'bg-red-500' },
  4: { label: 'SEO Master', icon: '📈', color: 'bg-amber-500' },
  5: { label: 'Content Guardian', icon: '🦅', color: 'bg-gradient-to-r from-orange-500 to-red-500' }
};

export const PHOENIX_PERSONALITY = {
  name: 'Phoenix',
  title: 'Content Strategist',
  catchphrase: 'From the ashes of blank pages, compelling content rises.',
  traits: ['Creative', 'SEO-intuitive', 'Story-driven', 'Trend-aware', 'Rebirth mindset']
};

interface PhoenixEvolution {
  id: string;
  stage: number;
  stage_name: string;
  total_actions: number;
  successful_actions: number;
  success_rate: number;
  content_published?: number;
  avg_seo_score?: number;
  total_views?: number;
  top_performing_keywords?: string;
}

interface Content {
  id: string;
  title: string;
  content_type: string;
  content: string;
  status: string;
  seo_score: number | null;
  published_at: string | null;
  created_at: string;
}

interface SEOAnalysis {
  id: string;
  content_id: string;
  overall_score: number;
  title_score: number;
  meta_score: number;
  content_score: number;
  recommendations: string[];
  created_at: string;
}

export function usePhoenix() {
  const [loading, setLoading] = useState(false);
  const [evolution, setEvolution] = useState<PhoenixEvolution | null>(null);
  const [content, setContent] = useState<Content[]>([]);
  const [seoAnalyses, setSeoAnalyses] = useState<SEOAnalysis[]>([]);
  const { toast } = useToast();

  const invokePhoenix = useCallback(async (action: string, payload: Record<string, unknown> = {}) => {
    setLoading(true);
    try {
      const { data, error } = await supabase.functions.invoke('phoenix-content', {
        body: { action, ...payload }
      });
      
      if (error) throw error;
      return data;
    } catch (error) {
      console.error('Phoenix error:', error);
      toast({
        title: 'Phoenix Error',
        description: error instanceof Error ? error.message : 'Unknown error',
        variant: 'destructive'
      });
      throw error;
    } finally {
      setLoading(false);
    }
  }, [toast]);

  const fetchEvolution = useCallback(async () => {
    const { data } = await (supabase as any)
      .from('phoenix_evolution')
      .select('*')
      .order('created_at', { ascending: false })
      .limit(1)
      .single();
    
    if (data) setEvolution(data);
  }, []);

  const fetchContent = useCallback(async () => {
    const { data } = await (supabase as any)
      .from('phoenix_content')
      .select('*')
      .order('created_at', { ascending: false });
    
    if (data) setContent(data);
  }, []);

  const fetchSEOAnalyses = useCallback(async () => {
    const { data } = await (supabase as any)
      .from('phoenix_seo_analysis')
      .select('*')
      .order('created_at', { ascending: false });
    
    if (data) setSeoAnalyses(data);
  }, []);

  const generateContent = useCallback(async (contentType: string, topic: string, keywords?: string[]) => {
    return invokePhoenix('generate_content', { content_type: contentType, topic, keywords });
  }, [invokePhoenix]);

  const analyzeSEO = useCallback(async (contentId: string) => {
    return invokePhoenix('analyze_seo', { content_id: contentId });
  }, [invokePhoenix]);

  const researchKeywords = useCallback(async (topic: string) => {
    return invokePhoenix('research_keywords', { topic });
  }, [invokePhoenix]);

  const optimizeContent = useCallback(async (contentId: string) => {
    return invokePhoenix('optimize_existing', { content_id: contentId });
  }, [invokePhoenix]);

  return {
    loading,
    evolution,
    content,
    seoAnalyses,
    fetchEvolution,
    fetchContent,
    fetchSEOAnalyses,
    generateContent,
    analyzeSEO,
    researchKeywords,
    optimizeContent,
    invokePhoenix
  };
}
