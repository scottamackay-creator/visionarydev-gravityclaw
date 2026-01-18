import { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Mic, MicOff, Volume2, X } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { useTranslation } from '@/contexts/LanguageContext';

interface VoiceCommandOverlayProps {
  isListening: boolean;
  isActivated: boolean;
  transcript: string;
  onClose: () => void;
  onCommand?: (command: string) => void;
}

export function VoiceCommandOverlay({
  isListening,
  isActivated,
  transcript,
  onClose,
  onCommand
}: VoiceCommandOverlayProps) {
  const { t } = useTranslation();
  const [waveform, setWaveform] = useState<number[]>([]);
  
  useEffect(() => {
    if (!isListening) {
      setWaveform([]);
      return;
    }
    
    const interval = setInterval(() => {
      setWaveform(Array.from({ length: 20 }, () => Math.random() * 100));
    }, 100);
    
    return () => clearInterval(interval);
  }, [isListening]);
  
  return (
    <AnimatePresence>
      {isListening && (
        <motion.div
          initial={{ opacity: 0, scale: 0.9 }}
          animate={{ opacity: 1, scale: 1 }}
          exit={{ opacity: 0, scale: 0.9 }}
          className="fixed inset-0 z-50 flex items-center justify-center bg-background/80 backdrop-blur-sm"
        >
          <motion.div
            initial={{ y: 20 }}
            animate={{ y: 0 }}
            className="relative bg-card border border-border rounded-2xl p-8 max-w-md w-full mx-4 shadow-2xl"
          >
            <Button
              variant="ghost"
              size="icon"
              className="absolute top-4 right-4"
              onClick={onClose}
            >
              <X className="h-4 w-4" />
            </Button>
            
            <div className="text-center space-y-6">
              {/* Animated Mic Icon */}
              <div className="relative mx-auto w-24 h-24">
                <motion.div
                  animate={{
                    scale: isActivated ? [1, 1.2, 1] : 1,
                  }}
                  transition={{ repeat: Infinity, duration: 1.5 }}
                  className={`w-24 h-24 rounded-full flex items-center justify-center ${
                    isActivated 
                      ? 'bg-primary/20 text-primary' 
                      : 'bg-muted text-muted-foreground'
                  }`}
                >
                  {isActivated ? (
                    <Mic className="h-10 w-10" />
                  ) : (
                    <MicOff className="h-10 w-10" />
                  )}
                </motion.div>
                
                {isActivated && (
                  <motion.div
                    initial={{ scale: 1, opacity: 0.5 }}
                    animate={{ scale: 2, opacity: 0 }}
                    transition={{ repeat: Infinity, duration: 1.5 }}
                    className="absolute inset-0 rounded-full bg-primary"
                  />
                )}
              </div>
              
              {/* Status Text */}
              <div>
                <h3 className="text-lg font-semibold">
                  {isActivated ? t('voice.listening') : t('voice.wakeWord')}
                </h3>
                <p className="text-muted-foreground text-sm mt-1">
                  {isActivated ? t('voice.command') : 'Say "Hey Gabriel" to start'}
                </p>
              </div>
              
              {/* Waveform Visualization */}
              {isActivated && (
                <div className="flex items-center justify-center gap-1 h-16">
                  {waveform.map((height, i) => (
                    <motion.div
                      key={i}
                      initial={{ height: 4 }}
                      animate={{ height: Math.max(4, height * 0.6) }}
                      transition={{ duration: 0.1 }}
                      className="w-1 bg-primary rounded-full"
                    />
                  ))}
                </div>
              )}
              
              {/* Transcript */}
              {transcript && (
                <motion.div
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  className="bg-muted rounded-lg p-4"
                >
                  <p className="text-sm flex items-center gap-2">
                    <Volume2 className="h-4 w-4 text-primary shrink-0" />
                    <span className="italic">"{transcript}"</span>
                  </p>
                </motion.div>
              )}
              
              {/* Quick Commands */}
              <div className="text-xs text-muted-foreground space-y-1">
                <p>Try saying:</p>
                <p>"Create a landing page"</p>
                <p>"Add a contact form"</p>
                <p>"Change theme to dark"</p>
              </div>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
