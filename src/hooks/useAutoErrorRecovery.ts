import { useState, useCallback, useRef, useEffect } from 'react';
import { toast } from 'sonner';

interface ErrorInfo {
  type: 'syntax' | 'runtime' | 'render' | 'network' | 'unknown';
  message: string;
  location?: string;
  stack?: string;
}

interface AutoRecoveryState {
  isRecovering: boolean;
  recoveryAttempts: number;
  lastError: ErrorInfo | null;
  autoFixAvailable: boolean;
}

const MAX_RECOVERY_ATTEMPTS = 2;

// Patterns to detect different types of errors
const ERROR_PATTERNS = {
  syntax: [
    /SyntaxError/i,
    /Unexpected token/i,
    /Unexpected end of/i,
    /Invalid or unexpected/i,
  ],
  runtime: [
    /TypeError/i,
    /ReferenceError/i,
    /is not defined/i,
    /Cannot read propert/i,
    /undefined is not/i,
  ],
  render: [
    /Failed to render/i,
    /white screen/i,
    /blank page/i,
    /nothing shows/i,
  ],
  network: [
    /NetworkError/i,
    /Failed to fetch/i,
    /CORS/i,
    /net::ERR/i,
  ],
};

function detectErrorType(message: string): ErrorInfo['type'] {
  for (const [type, patterns] of Object.entries(ERROR_PATTERNS)) {
    if (patterns.some(p => p.test(message))) {
      return type as ErrorInfo['type'];
    }
  }
  return 'unknown';
}

function generateRecoveryPrompt(error: ErrorInfo, attemptNumber: number): string {
  const base = attemptNumber === 1 
    ? "There seems to be an issue with the code." 
    : "The previous fix didn't work completely.";

  switch (error.type) {
    case 'syntax':
      return `${base} I'm seeing a syntax error: "${error.message}". Please fix the syntax issue and output the corrected HTML.`;
    
    case 'runtime':
      return `${base} There's a JavaScript runtime error: "${error.message}". Please fix the JavaScript code and ensure all variables are defined.`;
    
    case 'render':
      return `${base} The preview isn't rendering correctly. Please ensure the HTML is complete and well-formed with proper structure.`;
    
    case 'network':
      return `${base} There's a network/loading issue. Please ensure all external resources are loaded correctly or use inline alternatives.`;
    
    default:
      return `${base} Error: "${error.message}". Please review and fix the code, then output the corrected HTML.`;
  }
}

interface UseAutoErrorRecoveryOptions {
  onRecoveryAttempt: (prompt: string) => void;
  enabled?: boolean;
}

export function useAutoErrorRecovery({ 
  onRecoveryAttempt, 
  enabled = true 
}: UseAutoErrorRecoveryOptions) {
  const [state, setState] = useState<AutoRecoveryState>({
    isRecovering: false,
    recoveryAttempts: 0,
    lastError: null,
    autoFixAvailable: false,
  });
  
  const recoveryTimeoutRef = useRef<NodeJS.Timeout>();
  const lastRecoveryPromptRef = useRef<string>('');

  // Reset recovery state
  const resetRecovery = useCallback(() => {
    setState({
      isRecovering: false,
      recoveryAttempts: 0,
      lastError: null,
      autoFixAvailable: false,
    });
    lastRecoveryPromptRef.current = '';
  }, []);

  // Detect errors from preview iframe
  const handlePreviewError = useCallback((errorMessage: string, errorStack?: string) => {
    if (!enabled) return;
    
    const errorType = detectErrorType(errorMessage);
    const error: ErrorInfo = {
      type: errorType,
      message: errorMessage,
      stack: errorStack,
    };

    setState(prev => ({
      ...prev,
      lastError: error,
      autoFixAvailable: prev.recoveryAttempts < MAX_RECOVERY_ATTEMPTS,
    }));
  }, [enabled]);

  // Attempt auto-recovery
  const attemptRecovery = useCallback(() => {
    if (!state.lastError || state.recoveryAttempts >= MAX_RECOVERY_ATTEMPTS) {
      return false;
    }

    const newAttemptNumber = state.recoveryAttempts + 1;
    const recoveryPrompt = generateRecoveryPrompt(state.lastError, newAttemptNumber);
    
    // Avoid sending duplicate recovery prompts
    if (recoveryPrompt === lastRecoveryPromptRef.current) {
      return false;
    }
    
    lastRecoveryPromptRef.current = recoveryPrompt;

    setState(prev => ({
      ...prev,
      isRecovering: true,
      recoveryAttempts: newAttemptNumber,
      autoFixAvailable: newAttemptNumber < MAX_RECOVERY_ATTEMPTS,
    }));

    toast.info('Auto-fixing detected issue...', {
      description: `Attempt ${newAttemptNumber} of ${MAX_RECOVERY_ATTEMPTS}`,
      duration: 3000,
    });

    onRecoveryAttempt(recoveryPrompt);
    return true;
  }, [state.lastError, state.recoveryAttempts, onRecoveryAttempt]);

  // Mark recovery as complete
  const recoveryComplete = useCallback((success: boolean) => {
    setState(prev => ({
      ...prev,
      isRecovering: false,
      lastError: success ? null : prev.lastError,
    }));

    if (success) {
      toast.success('Issue fixed successfully!');
      resetRecovery();
    } else if (state.recoveryAttempts >= MAX_RECOVERY_ATTEMPTS) {
      toast.error('Auto-fix unsuccessful', {
        description: 'Try describing the issue manually for a better fix.',
      });
    }
  }, [state.recoveryAttempts, resetRecovery]);

  // Listen for iframe errors
  const setupIframeErrorListener = useCallback((iframe: HTMLIFrameElement) => {
    if (!iframe.contentWindow) return;

    try {
      // Listen for errors in the iframe
      iframe.contentWindow.onerror = (message, source, lineno, colno, error) => {
        handlePreviewError(
          String(message),
          error?.stack
        );
        return false;
      };

      // Listen for unhandled promise rejections
      iframe.contentWindow.onunhandledrejection = (event) => {
        handlePreviewError(
          event.reason?.message || String(event.reason)
        );
      };
    } catch (e) {
      // Cross-origin restrictions may prevent this
      console.log('[AutoRecovery] Could not attach iframe error listeners');
    }
  }, [handlePreviewError]);

  // Cleanup
  useEffect(() => {
    return () => {
      if (recoveryTimeoutRef.current) {
        clearTimeout(recoveryTimeoutRef.current);
      }
    };
  }, []);

  return {
    ...state,
    handlePreviewError,
    attemptRecovery,
    recoveryComplete,
    resetRecovery,
    setupIframeErrorListener,
  };
}
