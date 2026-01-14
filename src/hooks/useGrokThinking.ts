import { useState, useCallback, useRef, useEffect } from 'react';

export type ThinkingPhase = 'idle' | 'analyzing' | 'planning' | 'building' | 'options';

export interface ThinkingState {
  phase: ThinkingPhase;
  thoughts: string[];
  progress: number;
  estimatedTime?: number;
  currentAction?: string;
  showThinking: boolean;
}

const THINKING_MESSAGES: Record<ThinkingPhase, string[]> = {
  idle: [],
  analyzing: [
    "Reading your request carefully...",
    "Understanding what you're looking for...",
    "Analyzing the context...",
    "Checking project patterns...",
    "Looking at your preferences...",
  ],
  planning: [
    "Thinking about the best approach...",
    "Considering different options...",
    "Planning the implementation...",
    "Organizing the changes...",
    "Preparing my response...",
  ],
  building: [
    "Writing the code...",
    "Crafting the solution...",
    "Building your request...",
    "Generating the output...",
    "Putting it all together...",
  ],
  options: [
    "Exploring different directions...",
    "Creating option variations...",
    "Comparing approaches...",
    "Preparing alternatives...",
    "Designing multiple paths...",
  ],
};

export function useGrokThinking(showThinkingProcess: boolean = false) {
  const [state, setState] = useState<ThinkingState>({
    phase: 'idle',
    thoughts: [],
    progress: 0,
    showThinking: showThinkingProcess,
  });
  
  const thoughtIndexRef = useRef(0);
  const intervalRef = useRef<NodeJS.Timeout | null>(null);

  // Clear interval on unmount
  useEffect(() => {
    return () => {
      if (intervalRef.current) {
        clearInterval(intervalRef.current);
      }
    };
  }, []);

  const startPhase = useCallback((phase: ThinkingPhase, action?: string) => {
    // Always clear existing interval first to prevent memory leaks
    if (intervalRef.current) {
      clearInterval(intervalRef.current);
      intervalRef.current = null;
    }

    if (phase === 'idle') {
      setState({
        phase: 'idle',
        thoughts: [],
        progress: 0,
        showThinking: showThinkingProcess,
      });
      return;
    }

    thoughtIndexRef.current = 0;
    const messages = THINKING_MESSAGES[phase];
    
    setState({
      phase,
      thoughts: messages.length > 0 ? [messages[0]] : [],
      progress: 10,
      currentAction: action,
      showThinking: showThinkingProcess,
    });

    // Cycle through thoughts - interval already cleared above
    if (showThinkingProcess && messages.length > 1) {
      intervalRef.current = setInterval(() => {
        thoughtIndexRef.current = (thoughtIndexRef.current + 1) % messages.length;
        setState(prev => ({
          ...prev,
          thoughts: [...prev.thoughts.slice(-2), messages[thoughtIndexRef.current]],
          progress: Math.min(prev.progress + 15, 90),
        }));
      }, 1500);
    }
  }, [showThinkingProcess]);

  const setProgress = useCallback((progress: number) => {
    setState(prev => ({ ...prev, progress: Math.min(progress, 100) }));
  }, []);

  const addThought = useCallback((thought: string) => {
    setState(prev => ({
      ...prev,
      thoughts: [...prev.thoughts.slice(-3), thought],
    }));
  }, []);

  const complete = useCallback(() => {
    if (intervalRef.current) {
      clearInterval(intervalRef.current);
      intervalRef.current = null;
    }
    
    setState({
      phase: 'idle',
      thoughts: [],
      progress: 100,
      showThinking: showThinkingProcess,
    });
  }, [showThinkingProcess]);

  const setShowThinking = useCallback((show: boolean) => {
    setState(prev => ({ ...prev, showThinking: show }));
  }, []);

  return {
    ...state,
    startPhase,
    setProgress,
    addThought,
    complete,
    setShowThinking,
    isThinking: state.phase !== 'idle',
  };
}
