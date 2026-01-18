import { useState, useEffect, useRef, useCallback } from 'react';

interface UseVoiceWakeWordOptions {
  wakeWord?: string;
  onWakeWordDetected?: () => void;
  onTranscript?: (transcript: string) => void;
  enabled?: boolean;
}

export function useVoiceWakeWord({
  wakeWord = 'hey gabriel',
  onWakeWordDetected,
  onTranscript,
  enabled = true,
}: UseVoiceWakeWordOptions = {}) {
  const [isListening, setIsListening] = useState(false);
  const [isWakeWordMode, setIsWakeWordMode] = useState(false);
  const [isActivated, setIsActivated] = useState(false);
  const [transcript, setTranscript] = useState('');
  const [error, setError] = useState<string | null>(null);
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const recognitionRef = useRef<any>(null);
  const wakeWordTimeoutRef = useRef<NodeJS.Timeout | null>(null);

  // Initialize speech recognition
  useEffect(() => {
    if (!enabled) return;
    
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const win = window as any;
    if (!('webkitSpeechRecognition' in window || 'SpeechRecognition' in window)) {
      setError('Speech recognition not supported');
      return;
    }

    const SpeechRecognitionClass = win.SpeechRecognition || win.webkitSpeechRecognition;
    recognitionRef.current = new SpeechRecognitionClass();
    recognitionRef.current.continuous = true;
    recognitionRef.current.interimResults = true;
    recognitionRef.current.lang = 'en-US';

    return () => {
      if (recognitionRef.current) {
        recognitionRef.current.stop();
      }
      if (wakeWordTimeoutRef.current) {
        clearTimeout(wakeWordTimeoutRef.current);
      }
    };
  }, [enabled]);

  // Handle recognition results
  useEffect(() => {
    if (!recognitionRef.current) return;

    recognitionRef.current.onresult = (event: { results: SpeechRecognitionResultList }) => {
      const results = Array.from(event.results);
      const currentTranscript = results
        .map((result) => result[0].transcript)
        .join('')
        .toLowerCase()
        .trim();

      setTranscript(currentTranscript);

      // Check for wake word in passive listening mode
      if (isWakeWordMode && !isActivated) {
        if (currentTranscript.includes(wakeWord.toLowerCase())) {
          setIsActivated(true);
          onWakeWordDetected?.();
          
          // Extract command after wake word
          const wakeWordIndex = currentTranscript.indexOf(wakeWord.toLowerCase());
          const commandAfterWakeWord = currentTranscript.slice(wakeWordIndex + wakeWord.length).trim();
          
          if (commandAfterWakeWord) {
            onTranscript?.(commandAfterWakeWord);
          }
          
          // Auto-deactivate after 30 seconds of no input
          wakeWordTimeoutRef.current = setTimeout(() => {
            setIsActivated(false);
          }, 30000);
        }
      } else if (isActivated) {
        // In active mode, send all transcripts
        onTranscript?.(currentTranscript);
        
        // Reset the timeout on each new transcript
        if (wakeWordTimeoutRef.current) {
          clearTimeout(wakeWordTimeoutRef.current);
        }
        wakeWordTimeoutRef.current = setTimeout(() => {
          setIsActivated(false);
        }, 30000);
      }
    };

    recognitionRef.current.onerror = (event: { error: string }) => {
      console.error('Wake word recognition error:', event.error);
      // Ignore no-speech errors in wake word mode
      if (event.error !== 'no-speech' && event.error !== 'aborted') {
        setError(event.error);
      }
    };

    recognitionRef.current.onend = () => {
      // Restart if we're in wake word mode (continuous listening)
      if (isWakeWordMode && recognitionRef.current) {
        try {
          recognitionRef.current.start();
        } catch (e) {
          // Ignore errors when restarting
        }
      } else {
        setIsListening(false);
      }
    };
  }, [isWakeWordMode, isActivated, wakeWord, onWakeWordDetected, onTranscript]);

  // Start wake word listening mode
  const startWakeWordMode = useCallback(() => {
    if (!recognitionRef.current || !enabled) return;
    
    try {
      setIsWakeWordMode(true);
      setIsActivated(false);
      recognitionRef.current.start();
      setIsListening(true);
      setError(null);
    } catch (e) {
      console.error('Failed to start wake word mode:', e);
    }
  }, [enabled]);

  // Stop wake word listening mode
  const stopWakeWordMode = useCallback(() => {
    if (!recognitionRef.current) return;
    
    setIsWakeWordMode(false);
    setIsActivated(false);
    setIsListening(false);
    
    try {
      recognitionRef.current.stop();
    } catch (e) {
      // Ignore stop errors
    }
    
    if (wakeWordTimeoutRef.current) {
      clearTimeout(wakeWordTimeoutRef.current);
    }
  }, []);

  // Toggle wake word mode
  const toggleWakeWordMode = useCallback(() => {
    if (isWakeWordMode) {
      stopWakeWordMode();
    } else {
      startWakeWordMode();
    }
  }, [isWakeWordMode, startWakeWordMode, stopWakeWordMode]);

  // Manual activation (bypass wake word)
  const activate = useCallback(() => {
    setIsActivated(true);
    onWakeWordDetected?.();
    
    if (!isListening && recognitionRef.current) {
      try {
        recognitionRef.current.start();
        setIsListening(true);
      } catch (e) {
        // Ignore errors
      }
    }
  }, [isListening, onWakeWordDetected]);

  // Deactivate
  const deactivate = useCallback(() => {
    setIsActivated(false);
    
    if (wakeWordTimeoutRef.current) {
      clearTimeout(wakeWordTimeoutRef.current);
    }
    
    if (!isWakeWordMode && recognitionRef.current) {
      try {
        recognitionRef.current.stop();
        setIsListening(false);
      } catch (e) {
        // Ignore errors
      }
    }
  }, [isWakeWordMode]);

  return {
    isListening,
    isWakeWordMode,
    isActivated,
    transcript,
    error,
    startWakeWordMode,
    stopWakeWordMode,
    toggleWakeWordMode,
    activate,
    deactivate,
  };
}
