import { useState, useCallback } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { toast } from 'sonner';

export type AuraIntent = 'image' | 'video' | 'voice' | 'music' | 'sfx' | 'analyze' | 'chat';

export interface AuraCreativeResponse {
  success: boolean;
  intent: AuraIntent;
  originalPrompt: string;
  enhancedPrompt?: string;
  creativeDirection?: string;
  suggestions?: string[];
  creditCost: number;
  brandApplied: boolean;
  error?: string;
}

export interface VoiceGenerationOptions {
  text: string;
  voicePreset?: 'professional_male' | 'professional_female' | 'friendly_male' | 'friendly_female' | 'narrator_deep' | 'narrator_warm' | 'energetic' | 'calm' | 'authoritative';
  voiceId?: string;
  settings?: {
    stability?: number;
    similarity_boost?: number;
    style?: number;
    speed?: number;
  };
}

export interface MusicGenerationOptions {
  prompt: string;
  preset?: 'corporate' | 'cinematic' | 'upbeat' | 'ambient' | 'electronic' | 'acoustic' | 'jazz' | 'epic' | 'minimal' | 'playful';
  duration?: number;
}

export interface SfxGenerationOptions {
  prompt: string;
  preset?: 'click' | 'hover' | 'success' | 'error' | 'notification' | 'toggle' | 'whoosh' | 'slide' | 'pop' | 'reveal' | 'typing' | 'loading' | 'send' | 'receive' | 'complete' | 'delete' | 'water_drop' | 'wind' | 'birds';
  duration?: number;
  promptInfluence?: number;
}

export interface BrandExtractionOptions {
  url?: string;
  imageUrl?: string;
  css?: string;
  projectId?: string;
  saveToBrandProfile?: boolean;
}

export interface ExtractedBrand {
  colors: {
    primary: string;
    secondary: string;
    accent: string;
    background: string;
    foreground: string;
  };
  typography: {
    headingFont: string;
    bodyFont: string;
    headingWeight: string;
    bodyWeight: string;
  };
  voiceTone: string[];
  visualStyle: {
    borderRadius: string;
    density: string;
    shadows: string;
  };
  audioStyle: {
    voiceGender: string;
    voicePersona: string;
    musicMood: string;
    pacing: string;
  };
}

export interface AuraState {
  isLoading: boolean;
  isGeneratingVoice: boolean;
  isGeneratingMusic: boolean;
  isGeneratingSfx: boolean;
  isExtractingBrand: boolean;
  error: string | null;
  lastResponse: AuraCreativeResponse | null;
}

export function useAura() {
  const [state, setState] = useState<AuraState>({
    isLoading: false,
    isGeneratingVoice: false,
    isGeneratingMusic: false,
    isGeneratingSfx: false,
    isExtractingBrand: false,
    error: null,
    lastResponse: null,
  });

  // Get creative direction from Aura
  const getCreativeDirection = useCallback(async (
    prompt: string, 
    intent?: AuraIntent, 
    brandProfileId?: string,
    context?: Record<string, unknown>
  ): Promise<AuraCreativeResponse | null> => {
    setState(prev => ({ ...prev, isLoading: true, error: null }));

    try {
      const { data, error } = await supabase.functions.invoke('aura-creative-agent', {
        body: { prompt, intent, brandProfileId, context }
      });

      if (error) throw error;

      setState(prev => ({ ...prev, isLoading: false, lastResponse: data }));
      return data;
    } catch (error: unknown) {
      const message = error instanceof Error ? error.message : 'Failed to get creative direction';
      setState(prev => ({ ...prev, isLoading: false, error: message }));
      toast.error(message);
      return null;
    }
  }, []);

  // Generate voice audio
  const generateVoice = useCallback(async (options: VoiceGenerationOptions): Promise<string | null> => {
    setState(prev => ({ ...prev, isGeneratingVoice: true, error: null }));

    try {
      const response = await fetch(
        `${import.meta.env.VITE_SUPABASE_URL}/functions/v1/aura-voice`,
        {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            apikey: import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY,
            Authorization: `Bearer ${(await supabase.auth.getSession()).data.session?.access_token || import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY}`,
          },
          body: JSON.stringify({ ...options, returnBase64: true }),
        }
      );

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.error || 'Voice generation failed');
      }

      const data = await response.json();
      
      if (!data.success) {
        throw new Error(data.error);
      }

      setState(prev => ({ ...prev, isGeneratingVoice: false }));
      
      // Return audio URL for playback
      const audioUrl = `data:audio/mpeg;base64,${data.audioContent}`;
      return audioUrl;
    } catch (error: unknown) {
      const message = error instanceof Error ? error.message : 'Voice generation failed';
      setState(prev => ({ ...prev, isGeneratingVoice: false, error: message }));
      toast.error(message);
      return null;
    }
  }, []);

  // Generate music
  const generateMusic = useCallback(async (options: MusicGenerationOptions): Promise<string | null> => {
    setState(prev => ({ ...prev, isGeneratingMusic: true, error: null }));

    try {
      const response = await fetch(
        `${import.meta.env.VITE_SUPABASE_URL}/functions/v1/aura-music`,
        {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            apikey: import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY,
            Authorization: `Bearer ${(await supabase.auth.getSession()).data.session?.access_token || import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY}`,
          },
          body: JSON.stringify({ ...options, returnBase64: true }),
        }
      );

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.error || 'Music generation failed');
      }

      const data = await response.json();
      
      if (!data.success) {
        throw new Error(data.error);
      }

      setState(prev => ({ ...prev, isGeneratingMusic: false }));
      
      const audioUrl = `data:audio/mpeg;base64,${data.audioContent}`;
      toast.success(`Generated ${options.duration || 30}s music track!`);
      return audioUrl;
    } catch (error: unknown) {
      const message = error instanceof Error ? error.message : 'Music generation failed';
      setState(prev => ({ ...prev, isGeneratingMusic: false, error: message }));
      toast.error(message);
      return null;
    }
  }, []);

  // Generate sound effects
  const generateSfx = useCallback(async (options: SfxGenerationOptions): Promise<string | null> => {
    setState(prev => ({ ...prev, isGeneratingSfx: true, error: null }));

    try {
      const response = await fetch(
        `${import.meta.env.VITE_SUPABASE_URL}/functions/v1/aura-sfx`,
        {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            apikey: import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY,
            Authorization: `Bearer ${(await supabase.auth.getSession()).data.session?.access_token || import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY}`,
          },
          body: JSON.stringify({ ...options, returnBase64: true }),
        }
      );

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.error || 'Sound effect generation failed');
      }

      const data = await response.json();
      
      if (!data.success) {
        throw new Error(data.error);
      }

      setState(prev => ({ ...prev, isGeneratingSfx: false }));
      
      const audioUrl = `data:audio/mpeg;base64,${data.audioContent}`;
      return audioUrl;
    } catch (error: unknown) {
      const message = error instanceof Error ? error.message : 'Sound effect generation failed';
      setState(prev => ({ ...prev, isGeneratingSfx: false, error: message }));
      toast.error(message);
      return null;
    }
  }, []);

  // Extract brand DNA
  const extractBrand = useCallback(async (options: BrandExtractionOptions): Promise<{ brand: ExtractedBrand; cssVariables: string; savedProfileId?: string } | null> => {
    setState(prev => ({ ...prev, isExtractingBrand: true, error: null }));

    try {
      const { data, error } = await supabase.functions.invoke('aura-brand-extractor', {
        body: options
      });

      if (error) throw error;

      if (!data.success) {
        throw new Error(data.error);
      }

      setState(prev => ({ ...prev, isExtractingBrand: false }));
      toast.success('Brand DNA extracted successfully!');
      
      return {
        brand: data.brand,
        cssVariables: data.cssVariables,
        savedProfileId: data.savedProfileId,
      };
    } catch (error: unknown) {
      const message = error instanceof Error ? error.message : 'Brand extraction failed';
      setState(prev => ({ ...prev, isExtractingBrand: false, error: message }));
      toast.error(message);
      return null;
    }
  }, []);

  // Play audio helper
  const playAudio = useCallback((audioUrl: string): HTMLAudioElement => {
    const audio = new Audio(audioUrl);
    audio.play().catch(e => console.error('Playback failed:', e));
    return audio;
  }, []);

  // Reset state
  const reset = useCallback(() => {
    setState({
      isLoading: false,
      isGeneratingVoice: false,
      isGeneratingMusic: false,
      isGeneratingSfx: false,
      isExtractingBrand: false,
      error: null,
      lastResponse: null,
    });
  }, []);

  return {
    ...state,
    getCreativeDirection,
    generateVoice,
    generateMusic,
    generateSfx,
    extractBrand,
    playAudio,
    reset,
  };
}
