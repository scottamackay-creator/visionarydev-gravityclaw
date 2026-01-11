import { useState, useCallback } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { toast } from 'sonner';

export interface CloneDesignAnalysis {
  layout: string;
  colors: string[];
  typography: string;
  components: string[];
}

export interface CloneResult {
  success: boolean;
  isOwnSite: boolean;
  originalUrl: string;
  designAnalysis: CloneDesignAnalysis;
  generatedCode: string;
  originalityScore: number;
  requiredChanges: string[];
  canPublish: boolean;
  message: string;
}

export interface CloneState {
  isCloning: boolean;
  result: CloneResult | null;
  currentOriginality: number;
  changesApplied: string[];
}

// Track changes to calculate originality
const CHANGE_WEIGHTS: Record<string, number> = {
  'colors': 5,      // Changing 3+ colors = 5%
  'text': 8,        // Updating text content = 8%
  'images': 5,      // Replacing images = 5%
  'typography': 4,  // Changing fonts = 4%
  'layout': 6,      // Modifying layout = 6%
  'components': 5,  // Adding/removing components = 5%
};

export function useCloneWebsite() {
  const [state, setState] = useState<CloneState>({
    isCloning: false,
    result: null,
    currentOriginality: 0,
    changesApplied: [],
  });

  const cloneWebsite = useCallback(async (url: string): Promise<CloneResult | null> => {
    setState(prev => ({ ...prev, isCloning: true }));
    
    try {
      // Get current user
      const { data: { user } } = await supabase.auth.getUser();
      
      const { data, error } = await supabase.functions.invoke('clone-website', {
        body: { url, userId: user?.id },
      });
      
      if (error) throw error;
      
      if (!data.success) {
        throw new Error(data.error || 'Clone failed');
      }
      
      const result = data as CloneResult;
      
      setState(prev => ({
        ...prev,
        result,
        currentOriginality: result.originalityScore,
        changesApplied: [],
      }));
      
      if (result.isOwnSite) {
        toast.success('Your own site detected! Clone without restrictions.');
      } else {
        toast.info('External site cloned. Apply changes to reach 25% originality.');
      }
      
      return result;
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Failed to clone website';
      toast.error(message);
      return null;
    } finally {
      setState(prev => ({ ...prev, isCloning: false }));
    }
  }, []);

  const recordChange = useCallback((changeType: keyof typeof CHANGE_WEIGHTS) => {
    setState(prev => {
      // Don't track if already applied or if own site
      if (prev.changesApplied.includes(changeType) || prev.result?.isOwnSite) {
        return prev;
      }
      
      const newChanges = [...prev.changesApplied, changeType];
      const newOriginality = Math.min(
        100,
        newChanges.reduce((sum, change) => sum + (CHANGE_WEIGHTS[change] || 0), 0)
      );
      
      const canNowPublish = newOriginality >= 25;
      
      if (canNowPublish && prev.currentOriginality < 25) {
        toast.success('🎉 You can now publish! Originality threshold reached.');
      }
      
      return {
        ...prev,
        changesApplied: newChanges,
        currentOriginality: newOriginality,
        result: prev.result ? {
          ...prev.result,
          originalityScore: newOriginality,
          canPublish: canNowPublish,
        } : null,
      };
    });
  }, []);

  const canPublish = useCallback((): boolean => {
    if (!state.result) return false;
    if (state.result.isOwnSite) return true;
    return state.currentOriginality >= 25;
  }, [state.result, state.currentOriginality]);

  const getRemainingChanges = useCallback((): string[] => {
    if (!state.result || state.result.isOwnSite) return [];
    
    return state.result.requiredChanges.filter((_, idx) => {
      const changeTypes = ['colors', 'text', 'images', 'typography', 'layout', 'components'];
      return !state.changesApplied.includes(changeTypes[idx]);
    });
  }, [state.result, state.changesApplied]);

  const reset = useCallback(() => {
    setState({
      isCloning: false,
      result: null,
      currentOriginality: 0,
      changesApplied: [],
    });
  }, []);

  return {
    ...state,
    cloneWebsite,
    recordChange,
    canPublish,
    getRemainingChanges,
    reset,
  };
}
