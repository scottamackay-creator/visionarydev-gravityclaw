import { useState, useCallback } from 'react';
import { supabase } from '@/integrations/supabase/client';

interface QualityScores {
  overall: number;
  accessibility: number;
  performance: number;
  seo: number;
  mobile: number;
  bestPractices: number;
}

interface Issue {
  type: 'error' | 'warning' | 'info';
  category: 'accessibility' | 'performance' | 'seo' | 'mobile' | 'best_practice';
  message: string;
  element?: string;
  autoFixable: boolean;
  fix?: string;
}

interface QualityCheckResult {
  scores: QualityScores;
  issues: Issue[];
  warnings: Issue[];
  suggestions: Issue[];
  autoFixableCount: number;
  totalIssues: number;
}

export function useGrokQuality() {
  const [isChecking, setIsChecking] = useState(false);
  const [lastResult, setLastResult] = useState<QualityCheckResult | null>(null);
  const [error, setError] = useState<string | null>(null);

  // Run a quality check on HTML/CSS/JS
  const checkQuality = useCallback(async (
    projectId: string,
    html: string,
    css?: string,
    js?: string
  ): Promise<QualityCheckResult | null> => {
    setIsChecking(true);
    setError(null);

    try {
      const { data, error: invokeError } = await supabase.functions.invoke('grok-quality-check', {
        body: {
          projectId,
          html,
          css,
          js,
        },
      });

      if (invokeError) throw invokeError;

      const result: QualityCheckResult = {
        scores: {
          overall: data.overallScore,
          accessibility: data.scores.accessibility,
          performance: data.scores.performance,
          seo: data.scores.seo,
          mobile: data.scores.mobile,
          bestPractices: data.scores.bestPractices,
        },
        issues: data.issues,
        warnings: data.warnings,
        suggestions: data.suggestions,
        autoFixableCount: data.autoFixableCount,
        totalIssues: data.totalIssues,
      };

      setLastResult(result);
      return result;

    } catch (err) {
      const message = err instanceof Error ? err.message : 'Quality check failed';
      setError(message);
      return null;
    } finally {
      setIsChecking(false);
    }
  }, []);

  // Get a letter grade from a score
  const getGrade = useCallback((score: number): string => {
    if (score >= 90) return 'A';
    if (score >= 80) return 'B';
    if (score >= 70) return 'C';
    if (score >= 60) return 'D';
    return 'F';
  }, []);

  // Get grade color
  const getGradeColor = useCallback((score: number): string => {
    if (score >= 90) return 'text-green-500';
    if (score >= 80) return 'text-emerald-500';
    if (score >= 70) return 'text-yellow-500';
    if (score >= 60) return 'text-orange-500';
    return 'text-red-500';
  }, []);

  // Get improvement priority
  const getImprovementPriority = useCallback((result: QualityCheckResult): string[] => {
    const priorities: Array<{ category: string; score: number }> = [
      { category: 'Accessibility', score: result.scores.accessibility },
      { category: 'Performance', score: result.scores.performance },
      { category: 'SEO', score: result.scores.seo },
      { category: 'Mobile', score: result.scores.mobile },
      { category: 'Best Practices', score: result.scores.bestPractices },
    ];

    return priorities
      .filter(p => p.score < 90)
      .sort((a, b) => a.score - b.score)
      .map(p => p.category);
  }, []);

  // Generate improvement suggestions
  const generateSuggestions = useCallback((result: QualityCheckResult): string[] => {
    const suggestions: string[] = [];
    const { scores, autoFixableCount } = result;

    if (autoFixableCount > 0) {
      suggestions.push(`${autoFixableCount} issues can be auto-fixed`);
    }

    if (scores.accessibility < 90) {
      suggestions.push('Add alt text to images and aria-labels to buttons');
    }

    if (scores.performance < 90) {
      suggestions.push('Add lazy loading to images and optimize animations');
    }

    if (scores.seo < 90) {
      suggestions.push('Add meta description and Open Graph tags');
    }

    if (scores.mobile < 90) {
      suggestions.push('Ensure touch targets are at least 44x44px');
    }

    return suggestions;
  }, []);

  // Get history of quality checks for a project
  const getHistory = useCallback(async (projectId: string) => {
    const { data } = await supabase
      .from('grok_quality_checks')
      .select('*')
      .eq('project_id', projectId)
      .order('checked_at', { ascending: false })
      .limit(10);

    return data?.map(check => ({
      checkedAt: check.checked_at,
      overallScore: check.overall_score,
      scores: {
        accessibility: check.accessibility_score,
        performance: check.performance_score,
        seo: check.seo_score,
        mobile: check.mobile_score,
        bestPractices: check.best_practices_score,
      },
    })) || [];
  }, []);

  return {
    isChecking,
    lastResult,
    error,
    checkQuality,
    getGrade,
    getGradeColor,
    getImprovementPriority,
    generateSuggestions,
    getHistory,
  };
}
