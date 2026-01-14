import { useState, useCallback, useEffect, useRef } from 'react';
import type { CapturedError } from '@/components/chat/ErrorOverlay';

interface UseErrorCaptureOptions {
  maxErrors?: number;
  autoCleanupMs?: number;
}

export function useErrorCapture(options: UseErrorCaptureOptions = {}) {
  const { maxErrors = 10, autoCleanupMs = 60000 } = options;
  
  const [errors, setErrors] = useState<CapturedError[]>([]);
  const errorCountRef = useRef(0);

  // Add an error to the list
  const captureError = useCallback((
    message: string,
    type: CapturedError['type'] = 'error',
    details?: Partial<CapturedError>
  ) => {
    const newError: CapturedError = {
      id: `error-${Date.now()}-${errorCountRef.current++}`,
      message,
      type,
      timestamp: new Date(),
      ...details,
    };

    setErrors(prev => {
      // Avoid duplicates within 1 second
      const isDuplicate = prev.some(
        e => e.message === message && 
        Date.now() - e.timestamp.getTime() < 1000
      );
      
      if (isDuplicate) return prev;
      
      // Keep only the most recent errors
      const updated = [newError, ...prev].slice(0, maxErrors);
      return updated;
    });

    return newError.id;
  }, [maxErrors]);

  // Parse error from iframe postMessage
  const captureFromIframe = useCallback((data: {
    type: string;
    message?: string;
    error?: string;
    line?: number;
    column?: number;
    stack?: string;
    source?: string;
  }) => {
    if (data.type === 'error' || data.type === 'preview-error') {
      captureError(
        data.message || data.error || 'Unknown error',
        'error',
        {
          line: data.line,
          column: data.column,
          stack: data.stack,
          source: data.source,
        }
      );
    } else if (data.type === 'console-error') {
      captureError(data.message || 'Console error', 'error');
    } else if (data.type === 'console-warn') {
      captureError(data.message || 'Console warning', 'warning');
    }
  }, [captureError]);

  // Dismiss a single error
  const dismissError = useCallback((errorId: string) => {
    setErrors(prev => prev.filter(e => e.id !== errorId));
  }, []);

  // Dismiss all errors
  const dismissAllErrors = useCallback(() => {
    setErrors([]);
  }, []);

  // Auto-cleanup old errors
  useEffect(() => {
    if (autoCleanupMs <= 0) return;

    const interval = setInterval(() => {
      const now = Date.now();
      setErrors(prev => 
        prev.filter(e => now - e.timestamp.getTime() < autoCleanupMs)
      );
    }, 10000);

    return () => clearInterval(interval);
  }, [autoCleanupMs]);

  // Get error count by type
  const errorCount = errors.filter(e => e.type === 'error').length;
  const warningCount = errors.filter(e => e.type === 'warning').length;

  return {
    errors,
    errorCount,
    warningCount,
    hasErrors: errors.length > 0,
    captureError,
    captureFromIframe,
    dismissError,
    dismissAllErrors,
  };
}
