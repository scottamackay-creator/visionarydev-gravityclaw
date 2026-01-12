import React, { createContext, useContext, useState, useEffect, ReactNode } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/contexts/AuthContext';

interface WhiteLabelConfig {
  id: string;
  owner_id: string;
  brand_name: string;
  logo_url: string | null;
  favicon_url: string | null;
  primary_color: string;
  secondary_color: string;
  custom_domain: string | null;
  domain_verified: boolean;
  ssl_enabled: boolean;
  hide_powered_by: boolean;
  custom_footer: string | null;
  custom_support_email: string | null;
  custom_support_url: string | null;
  max_users: number;
  max_projects: number;
  enable_billing: boolean;
  stripe_account_id: string | null;
  is_active: boolean;
}

interface WhiteLabelContextType {
  config: WhiteLabelConfig | null;
  isWhiteLabeled: boolean;
  loading: boolean;
  updateConfig: (updates: Partial<WhiteLabelConfig>) => Promise<void>;
  createConfig: (brandName: string) => Promise<void>;
  brandName: string;
  logoUrl: string | null;
  primaryColor: string;
  hidePoweredBy: boolean;
}

const WhiteLabelContext = createContext<WhiteLabelContextType | undefined>(undefined);

export function WhiteLabelProvider({ children }: { children: ReactNode }) {
  const { user } = useAuth();
  const [config, setConfig] = useState<WhiteLabelConfig | null>(null);
  const [loading, setLoading] = useState(true);
  
  useEffect(() => {
    if (user) {
      fetchConfig();
    } else {
      setConfig(null);
      setLoading(false);
    }
  }, [user]);
  
  const fetchConfig = async () => {
    if (!user) return;
    
    try {
      const { data, error } = await supabase
        .from('whitelabel_configs')
        .select('*')
        .eq('owner_id', user.id)
        .maybeSingle();
      
      if (error && error.code !== 'PGRST116') {
        console.error('Error fetching white-label config:', error);
      }
      
      setConfig(data);
    } catch (error) {
      console.error('Error:', error);
    } finally {
      setLoading(false);
    }
  };
  
  const createConfig = async (brandName: string) => {
    if (!user) return;
    
    try {
      const { data, error } = await supabase
        .from('whitelabel_configs')
        .insert({
          owner_id: user.id,
          brand_name: brandName,
        })
        .select()
        .single();
      
      if (error) throw error;
      setConfig(data);
    } catch (error) {
      console.error('Error creating config:', error);
      throw error;
    }
  };
  
  const updateConfig = async (updates: Partial<WhiteLabelConfig>) => {
    if (!user || !config) return;
    
    try {
      const { data, error } = await supabase
        .from('whitelabel_configs')
        .update(updates)
        .eq('id', config.id)
        .select()
        .single();
      
      if (error) throw error;
      setConfig(data);
    } catch (error) {
      console.error('Error updating config:', error);
      throw error;
    }
  };
  
  const isWhiteLabeled = !!config?.is_active;
  const brandName = config?.brand_name || 'VisionaryDev';
  const logoUrl = config?.logo_url;
  const primaryColor = config?.primary_color || '#6366f1';
  const hidePoweredBy = config?.hide_powered_by || false;
  
  return (
    <WhiteLabelContext.Provider
      value={{
        config,
        isWhiteLabeled,
        loading,
        updateConfig,
        createConfig,
        brandName,
        logoUrl,
        primaryColor,
        hidePoweredBy,
      }}
    >
      {children}
    </WhiteLabelContext.Provider>
  );
}

export function useWhiteLabel() {
  const context = useContext(WhiteLabelContext);
  if (!context) {
    throw new Error('useWhiteLabel must be used within WhiteLabelProvider');
  }
  return context;
}
