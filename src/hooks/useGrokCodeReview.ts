import { useState, useCallback } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { toast } from 'sonner';

interface ReviewIssue {
  line?: number;
  severity: 'error' | 'warning' | 'info' | 'suggestion';
  category: string;
  message: string;
  suggestion?: string;
}

interface ReviewResult {
  overallScore: number;
  issues: ReviewIssue[];
  summary: string;
  refactoredCode?: string;
}

type ReviewType = 'full' | 'security' | 'performance' | 'style';

export function useGrokCodeReview() {
  const [isReviewing, setIsReviewing] = useState(false);
  const [review, setReview] = useState<ReviewResult | null>(null);

  const reviewCode = useCallback(async (
    code: string,
    options: {
      language?: string;
      context?: string;
      reviewType?: ReviewType;
    } = {}
  ): Promise<ReviewResult | null> => {
    setIsReviewing(true);
    try {
      const { data, error } = await supabase.functions.invoke('grok-code-review', {
        body: {
          code,
          language: options.language || 'typescript',
          context: options.context || '',
          reviewType: options.reviewType || 'full',
        },
      });

      if (error) throw error;

      setReview(data.review);
      
      const issueCount = data.review.issues?.length || 0;
      const score = data.review.overallScore || 0;
      
      toast.success(`Code review complete: ${score}/100`, {
        description: `Found ${issueCount} issues`,
      });

      return data.review;
    } catch (error) {
      console.error('Code review failed:', error);
      toast.error('Code review failed');
      return null;
    } finally {
      setIsReviewing(false);
    }
  }, []);

  const reviewSecurity = useCallback(async (code: string, language?: string) => {
    return reviewCode(code, { language, reviewType: 'security' });
  }, [reviewCode]);

  const reviewPerformance = useCallback(async (code: string, language?: string) => {
    return reviewCode(code, { language, reviewType: 'performance' });
  }, [reviewCode]);

  const reviewStyle = useCallback(async (code: string, language?: string) => {
    return reviewCode(code, { language, reviewType: 'style' });
  }, [reviewCode]);

  const getIssuesByPriority = useCallback((issues: ReviewIssue[]) => {
    const priority = { error: 0, warning: 1, info: 2, suggestion: 3 };
    return [...issues].sort((a, b) => priority[a.severity] - priority[b.severity]);
  }, []);

  return {
    isReviewing,
    review,
    reviewCode,
    reviewSecurity,
    reviewPerformance,
    reviewStyle,
    getIssuesByPriority,
  };
}
