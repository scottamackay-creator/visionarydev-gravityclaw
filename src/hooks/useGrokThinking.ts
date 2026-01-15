import { useState, useCallback, useRef, useEffect } from 'react';

export type ThinkingPhase = 'idle' | 'analyzing' | 'planning' | 'building' | 'options' | 'reading' | 'writing_html' | 'writing_css' | 'writing_js' | 'reviewing' | 'finalizing';

export interface ThinkingState {
  phase: ThinkingPhase;
  thoughts: string[];
  progress: number;
  estimatedTime?: number;
  currentAction?: string;
  showThinking: boolean;
  currentFile?: string;
  linesWritten: number;
}

const THINKING_MESSAGES: Record<ThinkingPhase, string[]> = {
  idle: [],
  reading: [
    "Reading your current code...",
    "Reviewing the file structure...",
    "Checking existing patterns...",
    "Understanding the context...",
  ],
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
  writing_html: [
    "Creating the HTML structure...",
    "Building semantic elements...",
    "Organizing the layout...",
    "Adding accessibility attributes...",
  ],
  writing_css: [
    "Styling your component...",
    "Adding responsive breakpoints...",
    "Fine-tuning the colors...",
    "Making it beautiful...",
  ],
  writing_js: [
    "Adding interactivity...",
    "Writing the logic...",
    "Handling events...",
    "Connecting the pieces...",
  ],
  reviewing: [
    "Reviewing the changes...",
    "Checking for improvements...",
    "Validating the code...",
    "Looking for edge cases...",
  ],
  finalizing: [
    "Putting it all together...",
    "Final touches...",
    "Almost there...",
    "Wrapping up...",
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
    linesWritten: 0,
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

  const startPhase = useCallback((phase: ThinkingPhase, action?: string, fileName?: string) => {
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
        linesWritten: 0,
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
      currentFile: fileName,
      linesWritten: 0,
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

  const updateLinesWritten = useCallback((lines: number) => {
    setState(prev => ({ ...prev, linesWritten: lines }));
  }, []);

  const setCurrentFile = useCallback((fileName: string) => {
    setState(prev => ({ ...prev, currentFile: fileName }));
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
      linesWritten: 0,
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
    updateLinesWritten,
    setCurrentFile,
    isThinking: state.phase !== 'idle',
  };
}
