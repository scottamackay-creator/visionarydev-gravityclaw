import { useState, useCallback } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { useToast } from '@/hooks/use-toast';

export const LUMEN_STAGES = {
  1: { label: 'A11y Novice', icon: '💡', color: 'bg-gray-500' },
  2: { label: 'Accessibility Advocate', icon: '👁️', color: 'bg-yellow-500' },
  3: { label: 'WCAG Expert', icon: '✨', color: 'bg-amber-500' },
  4: { label: 'Inclusion Master', icon: '🌟', color: 'bg-yellow-400' },
  5: { label: 'Accessibility Guardian', icon: '☀️', color: 'bg-gradient-to-r from-yellow-400 to-amber-500' }
};

export const LUMEN_PERSONALITY = {
  name: 'Lumen',
  title: 'Accessibility Champion',
  catchphrase: 'The web should work for everyone. No exceptions.',
  traits: ['Inclusive advocate', 'Detail perfectionist', 'User-first defender', 'Barrier destroyer', 'Light bringer']
};

interface LumenEvolution {
  id: string;
  stage: number;
  stage_name: string;
  total_actions: number;
  successful_actions: number;
  success_rate: number;
  pages_audited?: number;
  issues_fixed?: number;
  wcag_compliance_rate?: number;
  accessibility_score_improvement?: number;
}

interface Audit {
  id: string;
  page_url: string;
  overall_score: number;
  wcag_level: string;
  issues_found: number;
  issues_fixed: number;
  created_at: string;
}

interface Issue {
  id: string;
  audit_id: string;
  issue_type: string;
  severity: string;
  element_selector: string;
  description: string;
  wcag_criterion: string;
  fix_suggestion: string;
  is_fixed: boolean;
  status?: string;
}

export function useLumen() {
  const [loading, setLoading] = useState(false);
  const [evolution, setEvolution] = useState<LumenEvolution | null>(null);
  const [audits, setAudits] = useState<Audit[]>([]);
  const [issues, setIssues] = useState<Issue[]>([]);
  const { toast } = useToast();

  const invokeLumen = useCallback(async (action: string, payload: Record<string, unknown> = {}) => {
    setLoading(true);
    try {
      const { data, error } = await supabase.functions.invoke('lumen-accessibility', {
        body: { action, ...payload }
      });
      
      if (error) throw error;
      return data;
    } catch (error) {
      console.error('Lumen error:', error);
      toast({
        title: 'Lumen Error',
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
      .from('lumen_evolution')
      .select('*')
      .order('created_at', { ascending: false })
      .limit(1)
      .single();
    
    if (data) setEvolution(data);
  }, []);

  const fetchAudits = useCallback(async () => {
    const { data } = await (supabase as any)
      .from('lumen_audits')
      .select('*')
      .order('created_at', { ascending: false });
    
    if (data) setAudits(data);
  }, []);

  const fetchIssues = useCallback(async (auditId?: string) => {
    let query = (supabase as any)
      .from('lumen_issues')
      .select('*')
      .order('severity', { ascending: true });
    
    if (auditId) {
      query = query.eq('audit_id', auditId);
    }
    
    const { data } = await query;
    if (data) setIssues(data);
  }, []);

  const auditPage = useCallback(async (pageUrl: string) => {
    return invokeLumen('audit_page', { page_url: pageUrl });
  }, [invokeLumen]);

  const checkContrast = useCallback(async (foreground: string, background: string) => {
    return invokeLumen('check_contrast', { foreground, background });
  }, [invokeLumen]);

  const checkKeyboard = useCallback(async (pageUrl: string) => {
    return invokeLumen('check_keyboard', { page_url: pageUrl });
  }, [invokeLumen]);

  const generateReport = useCallback(async (auditId: string) => {
    return invokeLumen('generate_report', { audit_id: auditId });
  }, [invokeLumen]);

  return {
    loading,
    evolution,
    audits,
    issues,
    fetchEvolution,
    fetchAudits,
    fetchIssues,
    auditPage,
    checkContrast,
    checkKeyboard,
    generateReport,
    invokeLumen
  };
}
