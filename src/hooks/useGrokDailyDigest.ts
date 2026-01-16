import { useState, useCallback } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { toast } from 'sonner';

interface DigestSummary {
  totalInteractions: number;
  patternsDiscovered: number;
  patternsPromoted: number;
  patternsDeprecated: number;
  topPatternsCount: number;
  trendingCategoriesCount: number;
  issuesIdentified: number;
}

interface DigestResult {
  success: boolean;
  date: string;
  summary: DigestSummary;
}

interface DailyInsight {
  id: string;
  insight_date: string;
  total_interactions: number;
  patterns_discovered: number;
  patterns_promoted: number;
  patterns_deprecated: number;
  top_patterns: Array<{
    pattern_name: string;
    pattern_category: string;
    success_rate: number;
    total_uses: number;
  }>;
  trending_categories: Array<{
    category: string;
    count: number;
  }>;
  common_issues: Array<{
    pattern_name: string;
    pattern_category: string;
    success_rate: number;
  }>;
  created_at: string;
}

export function useGrokDailyDigest() {
  const [isGenerating, setIsGenerating] = useState(false);
  const [latestDigest, setLatestDigest] = useState<DigestResult | null>(null);

  const generateDigest = useCallback(async (): Promise<DigestResult | null> => {
    setIsGenerating(true);
    try {
      const { data, error } = await supabase.functions.invoke('grok-daily-digest', {
        body: {},
      });

      if (error) throw error;

      setLatestDigest(data);
      toast.success('Daily digest generated', {
        description: `${data.summary.totalInteractions} interactions analyzed`,
      });

      return data;
    } catch (error) {
      console.error('Digest generation failed:', error);
      toast.error('Failed to generate digest');
      return null;
    } finally {
      setIsGenerating(false);
    }
  }, []);

  const getRecentDigests = useCallback(async (limit = 7): Promise<DailyInsight[]> => {
    try {
      const { data, error } = await supabase
        .from('grok_daily_insights')
        .select('*')
        .order('insight_date', { ascending: false })
        .limit(limit);

      if (error) throw error;
      return (data || []) as DailyInsight[];
    } catch (error) {
      console.error('Failed to get recent digests:', error);
      return [];
    }
  }, []);

  const getTodayDigest = useCallback(async (): Promise<DailyInsight | null> => {
    try {
      const today = new Date().toISOString().split('T')[0];
      const { data, error } = await supabase
        .from('grok_daily_insights')
        .select('*')
        .eq('insight_date', today)
        .maybeSingle();

      if (error) throw error;
      return data as DailyInsight | null;
    } catch (error) {
      console.error('Failed to get today digest:', error);
      return null;
    }
  }, []);

  const getTopPatterns = useCallback(async (limit = 10) => {
    try {
      const { data, error } = await supabase
        .from('grok_pattern_success')
        .select('pattern_name, pattern_category, success_rate, total_uses')
        .eq('is_promoted', true)
        .eq('is_deprecated', false)
        .order('success_rate', { ascending: false })
        .limit(limit);

      if (error) throw error;
      return data || [];
    } catch (error) {
      console.error('Failed to get top patterns:', error);
      return [];
    }
  }, []);

  const getTrendingCategories = useCallback(async (days = 7) => {
    try {
      const startDate = new Date(Date.now() - days * 24 * 60 * 60 * 1000).toISOString();
      
      const { data, error } = await supabase
        .from('grok_learning_signals')
        .select('prompt_category')
        .gte('created_at', startDate);

      if (error) throw error;

      // Aggregate categories
      const counts: Record<string, number> = {};
      (data || []).forEach(item => {
        if (item.prompt_category) {
          counts[item.prompt_category] = (counts[item.prompt_category] || 0) + 1;
        }
      });

      return Object.entries(counts)
        .sort((a, b) => b[1] - a[1])
        .slice(0, 10)
        .map(([category, count]) => ({ category, count }));
    } catch (error) {
      console.error('Failed to get trending categories:', error);
      return [];
    }
  }, []);

  return {
    isGenerating,
    latestDigest,
    generateDigest,
    getRecentDigests,
    getTodayDigest,
    getTopPatterns,
    getTrendingCategories,
  };
}
