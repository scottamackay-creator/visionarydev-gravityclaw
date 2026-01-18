import { useState, useCallback } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { useToast } from '@/hooks/use-toast';

interface HermesEvolution {
  id: string;
  stage: number;
  stage_name: string;
  total_actions: number;
  successful_actions: number;
  success_rate: number;
}

interface Campaign {
  id: string;
  name: string;
  campaign_type: string;
  status: string;
  subject: string;
  content: string;
  scheduled_at: string | null;
  sent_at: string | null;
  created_at: string;
}

interface Template {
  id: string;
  name: string;
  template_type: string;
  subject: string;
  content: string;
  is_active: boolean;
}

export function useHermes() {
  const [loading, setLoading] = useState(false);
  const [evolution, setEvolution] = useState<HermesEvolution | null>(null);
  const [campaigns, setCampaigns] = useState<Campaign[]>([]);
  const [templates, setTemplates] = useState<Template[]>([]);
  const { toast } = useToast();

  const invokeHermes = useCallback(async (action: string, payload: Record<string, unknown> = {}) => {
    setLoading(true);
    try {
      const { data, error } = await supabase.functions.invoke('hermes-communicator', {
        body: { action, ...payload }
      });
      
      if (error) throw error;
      return data;
    } catch (error) {
      console.error('Hermes error:', error);
      toast({
        title: 'Hermes Error',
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
      .from('hermes_evolution')
      .select('*')
      .order('created_at', { ascending: false })
      .limit(1)
      .single();
    
    if (data) setEvolution(data);
  }, []);

  const fetchCampaigns = useCallback(async () => {
    const { data } = await (supabase as any)
      .from('hermes_campaigns')
      .select('*')
      .order('created_at', { ascending: false });
    
    if (data) setCampaigns(data);
  }, []);

  const fetchTemplates = useCallback(async () => {
    const { data } = await (supabase as any)
      .from('hermes_templates')
      .select('*')
      .eq('is_active', true)
      .order('name');
    
    if (data) setTemplates(data);
  }, []);

  const sendCampaign = useCallback(async (campaignId: string) => {
    return invokeHermes('send_campaign', { campaign_id: campaignId });
  }, [invokeHermes]);

  const createCampaign = useCallback(async (campaign: Partial<Campaign>) => {
    return invokeHermes('create_campaign', { campaign });
  }, [invokeHermes]);

  const getEngagementMetrics = useCallback(async (campaignId?: string) => {
    return invokeHermes('get_engagement', { campaign_id: campaignId });
  }, [invokeHermes]);

  const personalizeMessage = useCallback(async (userId: string, templateId: string) => {
    return invokeHermes('personalize_message', { user_id: userId, template_id: templateId });
  }, [invokeHermes]);

  return {
    loading,
    evolution,
    campaigns,
    templates,
    fetchEvolution,
    fetchCampaigns,
    fetchTemplates,
    sendCampaign,
    createCampaign,
    getEngagementMetrics,
    personalizeMessage,
    invokeHermes
  };
}
