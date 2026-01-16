import { useState, useCallback } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { toast } from 'sonner';

type XRFramework = 'aframe' | 'threejs';

interface XRResult {
  success: boolean;
  type: 'vr' | 'ar';
  framework: XRFramework;
  html: string;
  description: string;
}

export function useGrokXR() {
  const [isGenerating, setIsGenerating] = useState(false);
  const [lastResult, setLastResult] = useState<XRResult | null>(null);

  const generateVR = useCallback(async (
    description: string,
    framework: XRFramework = 'aframe',
    style = 'modern'
  ): Promise<XRResult | null> => {
    setIsGenerating(true);
    try {
      const { data, error } = await supabase.functions.invoke('grok-xr', {
        body: {
          action: 'generate_vr',
          description,
          framework,
          style,
        },
      });

      if (error) throw error;

      setLastResult(data);
      toast.success('VR scene generated!', {
        description: `Using ${framework.toUpperCase()}`,
      });

      return data;
    } catch (error) {
      console.error('VR generation failed:', error);
      toast.error('Failed to generate VR scene');
      return null;
    } finally {
      setIsGenerating(false);
    }
  }, []);

  const generateAR = useCallback(async (
    description: string,
    framework: XRFramework = 'aframe',
    style = 'modern'
  ): Promise<XRResult | null> => {
    setIsGenerating(true);
    try {
      const { data, error } = await supabase.functions.invoke('grok-xr', {
        body: {
          action: 'generate_ar',
          description,
          framework,
          style,
        },
      });

      if (error) throw error;

      setLastResult(data);
      toast.success('AR scene generated!', {
        description: `Using ${framework.toUpperCase()}`,
      });

      return data;
    } catch (error) {
      console.error('AR generation failed:', error);
      toast.error('Failed to generate AR scene');
      return null;
    } finally {
      setIsGenerating(false);
    }
  }, []);

  const previewInNewTab = useCallback((html: string) => {
    const blob = new Blob([html], { type: 'text/html' });
    const url = URL.createObjectURL(blob);
    window.open(url, '_blank');
    // Clean up after a delay
    setTimeout(() => URL.revokeObjectURL(url), 60000);
  }, []);

  const downloadHTML = useCallback((html: string, filename = 'xr-scene.html') => {
    const blob = new Blob([html], { type: 'text/html' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
    toast.success('Downloaded!');
  }, []);

  return {
    isGenerating,
    lastResult,
    generateVR,
    generateAR,
    previewInNewTab,
    downloadHTML,
  };
}
