import { useState, useRef, useCallback, useEffect } from 'react';

interface UseAdminVoiceInputOptions {
  onTranscript?: (transcript: string, isFinal: boolean) => void;
  onError?: (error: string) => void;
  language?: string;
}

export function useAdminVoiceInput({
  onTranscript,
  onError,
  language = 'en-US',
}: UseAdminVoiceInputOptions = {}) {
  const [isListening, setIsListening] = useState(false);
  const [transcript, setTranscript] = useState('');
  const [interimTranscript, setInterimTranscript] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [isSupported, setIsSupported] = useState(true);
  
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const recognitionRef = useRef<any>(null);
  const silenceTimeoutRef = useRef<NodeJS.Timeout | null>(null);

  // Initialize speech recognition
  useEffect(() => {
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const win = window as any;
    
    if (!('webkitSpeechRecognition' in window || 'SpeechRecognition' in window)) {
      setIsSupported(false);
      setError('Speech recognition not supported in this browser');
      return;
    }

    const SpeechRecognitionClass = win.SpeechRecognition || win.webkitSpeechRecognition;
    recognitionRef.current = new SpeechRecognitionClass();
    
    const recognition = recognitionRef.current;
    recognition.continuous = true;
    recognition.interimResults = true;
    recognition.lang = language;
    recognition.maxAlternatives = 1;

    recognition.onstart = () => {
      setIsListening(true);
      setError(null);
    };

    recognition.onresult = (event: { results: SpeechRecognitionResultList; resultIndex: number }) => {
      let interim = '';
      let final = '';

      for (let i = event.resultIndex; i < event.results.length; i++) {
        const result = event.results[i];
        const text = result[0].transcript;
        
        if (result.isFinal) {
          final += text;
        } else {
          interim += text;
        }
      }

      if (final) {
        setTranscript(prev => {
          const newTranscript = prev + (prev ? ' ' : '') + final.trim();
          onTranscript?.(newTranscript, true);
          return newTranscript;
        });
        setInterimTranscript('');
      } else if (interim) {
        setInterimTranscript(interim);
        onTranscript?.(transcript + (transcript ? ' ' : '') + interim, false);
      }

      // Reset silence timeout
      if (silenceTimeoutRef.current) {
        clearTimeout(silenceTimeoutRef.current);
      }
      
      // Auto-stop after 3 seconds of silence
      silenceTimeoutRef.current = setTimeout(() => {
        if (recognitionRef.current && isListening) {
          stop();
        }
      }, 3000);
    };

    recognition.onerror = (event: { error: string }) => {
      console.error('Speech recognition error:', event.error);
      
      // Ignore no-speech and aborted errors
      if (event.error === 'no-speech') {
        return;
      }
      
      if (event.error === 'aborted') {
        setIsListening(false);
        return;
      }
      
      const errorMessage = getErrorMessage(event.error);
      setError(errorMessage);
      onError?.(errorMessage);
      setIsListening(false);
    };

    recognition.onend = () => {
      setIsListening(false);
      setInterimTranscript('');
    };

    return () => {
      if (recognitionRef.current) {
        recognitionRef.current.stop();
      }
      if (silenceTimeoutRef.current) {
        clearTimeout(silenceTimeoutRef.current);
      }
    };
  }, [language, onTranscript, onError, isListening, transcript]);

  const getErrorMessage = (errorCode: string): string => {
    switch (errorCode) {
      case 'not-allowed':
        return 'Microphone access denied. Please allow microphone access in your browser settings.';
      case 'no-speech':
        return 'No speech detected. Please try again.';
      case 'audio-capture':
        return 'No microphone found. Please check your audio input device.';
      case 'network':
        return 'Network error occurred. Please check your connection.';
      case 'service-not-allowed':
        return 'Speech recognition service not available.';
      default:
        return `Speech recognition error: ${errorCode}`;
    }
  };

  const start = useCallback(() => {
    if (!recognitionRef.current || !isSupported) {
      setError('Speech recognition not available');
      return;
    }

    // Reset state
    setTranscript('');
    setInterimTranscript('');
    setError(null);

    try {
      recognitionRef.current.start();
    } catch (e) {
      console.error('Failed to start recognition:', e);
      // Might already be started, try stopping and restarting
      try {
        recognitionRef.current.stop();
        setTimeout(() => {
          recognitionRef.current.start();
        }, 100);
      } catch (e2) {
        setError('Failed to start voice input');
      }
    }
  }, [isSupported]);

  const stop = useCallback(() => {
    if (!recognitionRef.current) return;

    if (silenceTimeoutRef.current) {
      clearTimeout(silenceTimeoutRef.current);
    }

    try {
      recognitionRef.current.stop();
    } catch (e) {
      // Ignore stop errors
    }
    
    setIsListening(false);
    setInterimTranscript('');
  }, []);

  const toggle = useCallback(() => {
    if (isListening) {
      stop();
    } else {
      start();
    }
  }, [isListening, start, stop]);

  const clear = useCallback(() => {
    setTranscript('');
    setInterimTranscript('');
  }, []);

  // Get the full current transcript (final + interim)
  const fullTranscript = transcript + (interimTranscript ? (transcript ? ' ' : '') + interimTranscript : '');

  return {
    isListening,
    isSupported,
    transcript,
    interimTranscript,
    fullTranscript,
    error,
    start,
    stop,
    toggle,
    clear,
  };
}
