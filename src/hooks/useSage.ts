import { useState, useCallback } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { useToast } from '@/hooks/use-toast';

export const SAGE_STAGES = {
  1: { label: 'Knowledge Novice', icon: '📖', color: 'bg-gray-500' },
  2: { label: 'Curator', icon: '📚', color: 'bg-indigo-500' },
  3: { label: 'Knowledge Expert', icon: '🧠', color: 'bg-violet-500' },
  4: { label: 'Wisdom Master', icon: '🦉', color: 'bg-purple-500' },
  5: { label: 'Knowledge Guardian', icon: '📜', color: 'bg-gradient-to-r from-indigo-500 to-purple-500' }
};

export const SAGE_PERSONALITY = {
  name: 'Sage',
  title: 'Knowledge Curator',
  catchphrase: 'Every question is a gift - it shows us where knowledge is needed.',
  traits: ['Wise', 'Pattern-recognizer', 'Curious', 'Patient', 'Knowledge architect']
};

interface SageEvolution {
  id: string;
  stage: number;
  stage_name: string;
  total_actions: number;
  successful_actions: number;
  success_rate: number;
  articles_published?: number;
  avg_helpfulness_score?: number;
  knowledge_gaps_filled?: number;
  search_success_rate?: number;
}

interface Article {
  id: string;
  title: string;
  content: string;
  category: string;
  tags: string[];
  view_count: number;
  helpful_count: number;
  is_published: boolean;
  created_at: string;
}

interface UserQuery {
  id: string;
  query: string;
  was_answered: boolean;
  answer_source: string | null;
  created_at: string;
}

export function useSage() {
  const [loading, setLoading] = useState(false);
  const [evolution, setEvolution] = useState<SageEvolution | null>(null);
  const [articles, setArticles] = useState<Article[]>([]);
  const [queries, setQueries] = useState<UserQuery[]>([]);
  const { toast } = useToast();

  const invokeSage = useCallback(async (action: string, payload: Record<string, unknown> = {}) => {
    setLoading(true);
    try {
      const { data, error } = await supabase.functions.invoke('sage-knowledge', {
        body: { action, ...payload }
      });
      
      if (error) throw error;
      return data;
    } catch (error) {
      console.error('Sage error:', error);
      toast({
        title: 'Sage Error',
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
      .from('sage_evolution')
      .select('*')
      .order('created_at', { ascending: false })
      .limit(1)
      .single();
    
    if (data) setEvolution(data);
  }, []);

  const fetchArticles = useCallback(async () => {
    const { data } = await (supabase as any)
      .from('sage_articles')
      .select('*')
      .order('created_at', { ascending: false });
    
    if (data) setArticles(data);
  }, []);

  const fetchQueries = useCallback(async () => {
    const { data } = await (supabase as any)
      .from('sage_user_queries')
      .select('*')
      .order('created_at', { ascending: false })
      .limit(50);
    
    if (data) setQueries(data);
  }, []);

  const answerQuestion = useCallback(async (question: string, userId?: string) => {
    return invokeSage('answer_question', { question, user_id: userId });
  }, [invokeSage]);

  const createArticle = useCallback(async (article: Partial<Article>) => {
    return invokeSage('create_article', { article });
  }, [invokeSage]);

  const getKnowledgeGaps = useCallback(async () => {
    return invokeSage('get_knowledge_gaps');
  }, [invokeSage]);

  const findRelated = useCallback(async (articleId: string) => {
    return invokeSage('find_related', { article_id: articleId });
  }, [invokeSage]);

  return {
    loading,
    evolution,
    articles,
    queries,
    fetchEvolution,
    fetchArticles,
    fetchQueries,
    answerQuestion,
    createArticle,
    getKnowledgeGaps,
    findRelated,
    invokeSage
  };
}
