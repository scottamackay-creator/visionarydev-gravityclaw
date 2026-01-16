import { useCallback, useRef } from 'react';
import { supabase } from '@/integrations/supabase/client';

interface StyleSignals {
  colors?: string[];
  mood?: string;
  style?: string;
  composition?: string;
  tempo?: string;
  energy?: string;
  voiceTone?: string;
  [key: string]: unknown;
}

interface LearningSignal {
  signalType: 'kept' | 'rejected' | 'modified' | 'regenerated';
  assetType: 'image' | 'video' | 'voice' | 'music' | 'sfx';
  outcomePositive: boolean;
  styleFingerprint?: string;
  promptCategory?: string;
  brandId?: string;
  iterationsNeeded?: number;
  timeToSatisfaction?: number;
  modificationDetails?: Record<string, unknown>;
  styleSignals?: StyleSignals;
}

export function useAuraLearning() {
  const sessionStart = useRef<number>(Date.now());
  const iterationCount = useRef<number>(0);

  const generateStyleFingerprint = useCallback((styleSignals: StyleSignals): string => {
    const sortedKeys = Object.keys(styleSignals).sort();
    const fingerprint = sortedKeys
      .map(key => `${key}:${JSON.stringify(styleSignals[key])}`)
      .join('|');
    
    let hash = 0;
    for (let i = 0; i < fingerprint.length; i++) {
      const char = fingerprint.charCodeAt(i);
      hash = ((hash << 5) - hash) + char;
      hash = hash & hash;
    }
    return `aura_${Math.abs(hash).toString(16)}`;
  }, []);

  const sendLearningSignal = useCallback(async (signal: LearningSignal, userId?: string) => {
    try {
      const fingerprint = signal.styleSignals 
        ? generateStyleFingerprint(signal.styleSignals) 
        : signal.styleFingerprint;

      // Use edge function instead of direct table access
      await supabase.functions.invoke('aura-evolve', {
        body: {
          action: 'log_signal',
          signal: {
            source_user_id: userId || null,
            signal_type: signal.signalType,
            asset_type: signal.assetType,
            outcome_positive: signal.outcomePositive,
            style_fingerprint: fingerprint,
            prompt_category: signal.promptCategory,
            brand_id: signal.brandId,
            iterations_needed: signal.iterationsNeeded || iterationCount.current,
            time_to_satisfaction: signal.timeToSatisfaction || Math.floor((Date.now() - sessionStart.current) / 1000),
            modification_details: signal.modificationDetails,
            style_signals: signal.styleSignals,
            learning_weight: signal.outcomePositive ? 1.5 : 1.0,
          }
        }
      });

      console.log(`🎨 Aura learned: ${signal.signalType} ${signal.assetType}`);
    } catch (error) {
      console.error('Error sending learning signal:', error);
    }
  }, [generateStyleFingerprint]);

  const trackKept = useCallback(async (
    assetType: LearningSignal['assetType'],
    styleSignals: StyleSignals,
    promptCategory?: string,
    userId?: string
  ) => {
    await sendLearningSignal({
      signalType: 'kept',
      assetType,
      outcomePositive: true,
      styleSignals,
      promptCategory,
    }, userId);
  }, [sendLearningSignal]);

  const trackRejected = useCallback(async (
    assetType: LearningSignal['assetType'],
    reason?: string,
    styleSignals?: StyleSignals,
    userId?: string
  ) => {
    await sendLearningSignal({
      signalType: 'rejected',
      assetType,
      outcomePositive: false,
      styleSignals,
      modificationDetails: reason ? { reason } : undefined,
    }, userId);
  }, [sendLearningSignal]);

  const trackModified = useCallback(async (
    assetType: LearningSignal['assetType'],
    originalStyle: StyleSignals,
    newStyle: StyleSignals,
    userId?: string
  ) => {
    await sendLearningSignal({
      signalType: 'modified',
      assetType,
      outcomePositive: true,
      styleSignals: newStyle,
      modificationDetails: {
        original: originalStyle,
        modified: newStyle,
        changes: Object.keys(newStyle).filter(key => 
          JSON.stringify(newStyle[key]) !== JSON.stringify(originalStyle[key])
        ),
      },
    }, userId);
  }, [sendLearningSignal]);

  const trackRegenerated = useCallback(async (
    assetType: LearningSignal['assetType'],
    promptCategory?: string,
    styleSignals?: StyleSignals,
    userId?: string
  ) => {
    iterationCount.current++;
    await sendLearningSignal({
      signalType: 'regenerated',
      assetType,
      outcomePositive: false,
      styleSignals,
      promptCategory,
      iterationsNeeded: iterationCount.current,
    }, userId);
  }, [sendLearningSignal]);

  const startSession = useCallback(() => {
    sessionStart.current = Date.now();
    iterationCount.current = 0;
  }, []);

  const detectAssetCategory = useCallback((prompt: string): string => {
    const lowerPrompt = prompt.toLowerCase();
    
    if (lowerPrompt.includes('hero') || lowerPrompt.includes('banner')) return 'hero';
    if (lowerPrompt.includes('icon') || lowerPrompt.includes('logo')) return 'icon';
    if (lowerPrompt.includes('background') || lowerPrompt.includes('backdrop')) return 'background';
    if (lowerPrompt.includes('product') || lowerPrompt.includes('item')) return 'product';
    if (lowerPrompt.includes('portrait') || lowerPrompt.includes('avatar')) return 'portrait';
    if (lowerPrompt.includes('thumbnail')) return 'thumbnail';
    if (lowerPrompt.includes('social') || lowerPrompt.includes('post')) return 'social';
    
    return 'general';
  }, []);

  const getPromotedPatterns = useCallback(async (assetType?: string) => {
    try {
      const { data } = await supabase.functions.invoke('aura-evolve', {
        body: { action: 'get_promoted_patterns', assetType }
      });
      return data?.patterns || [];
    } catch {
      return [];
    }
  }, []);

  return {
    trackKept,
    trackRejected,
    trackModified,
    trackRegenerated,
    startSession,
    detectAssetCategory,
    generateStyleFingerprint,
    getPromotedPatterns,
  };
}
