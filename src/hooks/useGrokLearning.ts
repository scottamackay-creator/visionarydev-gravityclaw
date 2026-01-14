import { useCallback, useRef } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/contexts/AuthContext';

interface LearningSignal {
  signalType: 'acceptance' | 'rejection' | 'modification' | 'iteration_count' | 'time_to_accept';
  promptCategory?: string;
  promptComplexity?: 'simple' | 'medium' | 'complex';
  outcomePositive: boolean;
  iterationsNeeded?: number;
  timeToSatisfaction?: number;
  modificationType?: string;
  codeGenerated?: string;
  patternTags?: string[];
}

export function useGrokLearning() {
  const { user } = useAuth();
  const sessionStartTime = useRef<number>(Date.now());
  const iterationCount = useRef<number>(0);

  // Track when a new generation session starts
  const startSession = useCallback(() => {
    sessionStartTime.current = Date.now();
    iterationCount.current = 0;
  }, []);

  // Increment iteration count
  const incrementIteration = useCallback(() => {
    iterationCount.current += 1;
  }, []);

  // Send a learning signal to the backend
  const sendLearningSignal = useCallback(async (
    signal: LearningSignal,
    projectId?: string
  ) => {
    if (!user) return;

    try {
      const timeToSatisfaction = Math.round((Date.now() - sessionStartTime.current) / 1000);

      await supabase.functions.invoke('grok-learn', {
        body: {
          userId: user.id,
          projectId,
          signalType: signal.signalType,
          promptCategory: signal.promptCategory,
          promptComplexity: signal.promptComplexity,
          outcomePositive: signal.outcomePositive,
          iterationsNeeded: signal.iterationsNeeded || iterationCount.current,
          timeToSatisfaction: signal.timeToSatisfaction || timeToSatisfaction,
          modificationType: signal.modificationType,
          codeGenerated: signal.codeGenerated,
          patternTags: signal.patternTags,
        },
      });
    } catch (error) {
      console.error('Error sending learning signal:', error);
    }
  }, [user]);

  // Track when user accepts a generation
  const trackAcceptance = useCallback((
    codeGenerated: string,
    promptCategory?: string,
    projectId?: string
  ) => {
    sendLearningSignal({
      signalType: 'acceptance',
      promptCategory,
      outcomePositive: true,
      codeGenerated,
    }, projectId);
    
    // Reset for next session
    startSession();
  }, [sendLearningSignal, startSession]);

  // Track when user rejects a generation
  const trackRejection = useCallback((
    promptCategory?: string,
    projectId?: string
  ) => {
    incrementIteration();
    sendLearningSignal({
      signalType: 'rejection',
      promptCategory,
      outcomePositive: false,
    }, projectId);
  }, [sendLearningSignal, incrementIteration]);

  // Track when user modifies a generation
  const trackModification = useCallback((
    modificationType: string,
    codeGenerated: string,
    promptCategory?: string,
    projectId?: string
  ) => {
    incrementIteration();
    sendLearningSignal({
      signalType: 'modification',
      promptCategory,
      outcomePositive: true,
      modificationType,
      codeGenerated,
    }, projectId);
  }, [sendLearningSignal, incrementIteration]);

  // Detect prompt category from user message
  const detectPromptCategory = useCallback((message: string): string => {
    const lowerMessage = message.toLowerCase();
    
    const categories: Record<string, string[]> = {
      'hero': ['hero', 'banner', 'header section', 'landing'],
      'navigation': ['nav', 'navbar', 'menu', 'navigation'],
      'form': ['form', 'input', 'contact', 'signup', 'login'],
      'card': ['card', 'tile', 'item', 'product card'],
      'pricing': ['pricing', 'plans', 'subscription'],
      'testimonials': ['testimonial', 'review', 'feedback', 'quote'],
      'features': ['feature', 'benefit', 'capability'],
      'footer': ['footer', 'bottom section'],
      'cta': ['cta', 'call to action', 'button section'],
      'gallery': ['gallery', 'portfolio', 'showcase', 'images'],
      'team': ['team', 'about us', 'staff'],
      'faq': ['faq', 'questions', 'accordion'],
    };
    
    for (const [category, keywords] of Object.entries(categories)) {
      if (keywords.some(kw => lowerMessage.includes(kw))) {
        return category;
      }
    }
    
    return 'general';
  }, []);

  // Detect prompt complexity
  const detectComplexity = useCallback((message: string): 'simple' | 'medium' | 'complex' => {
    const words = message.split(/\s+/).length;
    const hasMultipleRequests = /and|also|plus|with|including/i.test(message);
    const hasDetailedSpecs = /specific|exactly|must have|requires|custom/i.test(message);
    
    if (words > 50 || (hasMultipleRequests && hasDetailedSpecs)) {
      return 'complex';
    }
    if (words > 20 || hasMultipleRequests || hasDetailedSpecs) {
      return 'medium';
    }
    return 'simple';
  }, []);

  // Getter function instead of ref.current in return (refs don't trigger re-renders)
  const getCurrentIterations = useCallback(() => iterationCount.current, []);

  return {
    startSession,
    incrementIteration,
    trackAcceptance,
    trackRejection,
    trackModification,
    detectPromptCategory,
    detectComplexity,
    getCurrentIterations,
  };
}
