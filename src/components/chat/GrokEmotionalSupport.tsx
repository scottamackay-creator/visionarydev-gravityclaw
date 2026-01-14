import { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { 
  Heart, 
  Coffee, 
  Sparkles, 
  Sun, 
  Moon,
  MessageCircle,
  X
} from 'lucide-react';

interface GrokEmotionalSupportProps {
  mood: 'excited' | 'frustrated' | 'confused' | 'neutral' | 'happy' | 'tired';
  onDismiss: () => void;
  userName?: string;
}

const moodResponses: Record<string, { message: string; icon: React.ReactNode; color: string }> = {
  excited: {
    message: "I can feel your energy! Let's channel that excitement into something amazing. What incredible thing shall we create?",
    icon: <Sparkles className="h-5 w-5" />,
    color: 'text-yellow-500',
  },
  frustrated: {
    message: "Hey, I notice things might be getting tricky. That's totally normal in building! How about we take a step back and approach this differently?",
    icon: <Heart className="h-5 w-5" />,
    color: 'text-red-400',
  },
  confused: {
    message: "No worries at all! Let me break this down into simpler steps. We'll figure this out together – that's what partners do!",
    icon: <MessageCircle className="h-5 w-5" />,
    color: 'text-blue-400',
  },
  neutral: {
    message: "Ready when you are! What would you like to work on today?",
    icon: <Sun className="h-5 w-5" />,
    color: 'text-amber-400',
  },
  happy: {
    message: "Your positive energy is contagious! Let's keep this momentum going and build something wonderful!",
    icon: <Sun className="h-5 w-5" />,
    color: 'text-green-400',
  },
  tired: {
    message: "You've been working hard! Remember, great things take time. Maybe take a short break? I'll be here when you're ready. ☕",
    icon: <Coffee className="h-5 w-5" />,
    color: 'text-purple-400',
  },
};

const timeBasedGreetings: Record<string, string[]> = {
  morning: [
    "Good morning! Ready to build something amazing today?",
    "Rise and shine! Let's create something incredible!",
    "Morning! Fresh day, fresh ideas – let's go!",
  ],
  afternoon: [
    "Good afternoon! How's the building going?",
    "Afternoon check-in! You're doing great!",
    "Hey there! Ready to continue our creation journey?",
  ],
  evening: [
    "Good evening! Still going strong!",
    "Evening creativity session? I love it!",
    "Nice to see you this evening! Let's create!",
  ],
  night: [
    "Burning the midnight oil? I'm here with you!",
    "Late night coding session? Count me in!",
    "Night owl mode activated! Let's build!",
  ],
};

export function GrokEmotionalSupport({ mood, onDismiss, userName }: GrokEmotionalSupportProps) {
  const [isVisible, setIsVisible] = useState(true);
  const [greeting, setGreeting] = useState('');

  useEffect(() => {
    // Determine time-based greeting
    const hour = new Date().getHours();
    let timeOfDay = 'morning';
    if (hour >= 12 && hour < 17) timeOfDay = 'afternoon';
    else if (hour >= 17 && hour < 21) timeOfDay = 'evening';
    else if (hour >= 21 || hour < 5) timeOfDay = 'night';

    const greetings = timeBasedGreetings[timeOfDay];
    setGreeting(greetings[Math.floor(Math.random() * greetings.length)]);
  }, []);

  const handleDismiss = () => {
    setIsVisible(false);
    setTimeout(onDismiss, 300);
  };

  const response = moodResponses[mood] || moodResponses.neutral;
  const displayName = userName?.split(' ')[0] || 'friend';

  return (
    <AnimatePresence>
      {isVisible && (
        <motion.div
          initial={{ opacity: 0, y: 20, scale: 0.95 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          exit={{ opacity: 0, y: -20, scale: 0.95 }}
          transition={{ duration: 0.3 }}
          className="fixed bottom-4 right-4 z-50 max-w-sm"
        >
          <Card className="relative overflow-hidden border-border/50 bg-card/95 backdrop-blur-xl shadow-xl">
            {/* Gradient border effect */}
            <div className="absolute inset-0 bg-gradient-to-r from-primary/20 via-purple-500/20 to-pink-500/20 opacity-50" />
            
            <div className="relative p-4">
              {/* Close button */}
              <Button
                variant="ghost"
                size="icon"
                className="absolute top-2 right-2 h-6 w-6 opacity-60 hover:opacity-100"
                onClick={handleDismiss}
              >
                <X className="h-4 w-4" />
              </Button>

              {/* Header */}
              <div className="flex items-center gap-3 mb-3 pr-6">
                <motion.div
                  animate={{ 
                    scale: [1, 1.1, 1],
                  }}
                  transition={{ 
                    duration: 2,
                    repeat: Infinity,
                    ease: 'easeInOut'
                  }}
                  className={`p-2 rounded-full bg-muted ${response.color}`}
                >
                  {response.icon}
                </motion.div>
                <div>
                  <p className="font-medium text-sm">Hey {displayName}!</p>
                  <p className="text-xs text-muted-foreground">{greeting}</p>
                </div>
              </div>

              {/* Message */}
              <p className="text-sm text-muted-foreground leading-relaxed">
                {response.message}
              </p>

              {/* Suggestion buttons for frustrated users */}
              {mood === 'frustrated' && (
                <div className="flex gap-2 mt-3">
                  <Button variant="outline" size="sm" className="text-xs" onClick={handleDismiss}>
                    <Coffee className="h-3 w-3 mr-1" />
                    Take a break
                  </Button>
                  <Button variant="outline" size="sm" className="text-xs" onClick={handleDismiss}>
                    <MessageCircle className="h-3 w-3 mr-1" />
                    Let's try again
                  </Button>
                </div>
              )}

              {/* Grok signature */}
              <div className="mt-3 pt-3 border-t border-border/50 flex items-center justify-between">
                <span className="text-xs text-muted-foreground">— Grok, your building partner 💙</span>
                <motion.div
                  animate={{ rotate: [0, 10, -10, 0] }}
                  transition={{ duration: 2, repeat: Infinity }}
                >
                  <Moon className="h-3 w-3 text-muted-foreground/50" />
                </motion.div>
              </div>
            </div>
          </Card>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
