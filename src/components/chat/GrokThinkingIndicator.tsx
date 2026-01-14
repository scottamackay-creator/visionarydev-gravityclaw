import { motion, AnimatePresence } from 'framer-motion';
import { Brain, Lightbulb, Wrench, LayoutGrid, Loader2 } from 'lucide-react';
import { cn } from '@/lib/utils';
import type { ThinkingPhase } from '@/hooks/useGrokThinking';

interface GrokThinkingIndicatorProps {
  phase: ThinkingPhase;
  thoughts: string[];
  progress: number;
  showThinking?: boolean;
  className?: string;
}

const phaseConfig: Record<Exclude<ThinkingPhase, 'idle'>, {
  icon: typeof Brain;
  label: string;
  color: string;
  bg: string;
}> = {
  analyzing: {
    icon: Brain,
    label: 'Analyzing',
    color: 'text-amber-500',
    bg: 'bg-amber-500/10',
  },
  planning: {
    icon: Lightbulb,
    label: 'Planning',
    color: 'text-blue-500',
    bg: 'bg-blue-500/10',
  },
  building: {
    icon: Wrench,
    label: 'Building',
    color: 'text-green-500',
    bg: 'bg-green-500/10',
  },
  options: {
    icon: LayoutGrid,
    label: 'Preparing Options',
    color: 'text-purple-500',
    bg: 'bg-purple-500/10',
  },
};

export function GrokThinkingIndicator({
  phase,
  thoughts,
  progress,
  showThinking = false,
  className,
}: GrokThinkingIndicatorProps) {
  if (phase === 'idle') return null;

  const config = phaseConfig[phase];
  const Icon = config.icon;

  return (
    <motion.div
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: -10 }}
      className={cn(
        "rounded-lg border border-border overflow-hidden",
        config.bg,
        className
      )}
    >
      {/* Progress bar */}
      <div className="h-0.5 bg-muted">
        <motion.div
          className={cn("h-full", config.color.replace('text-', 'bg-'))}
          initial={{ width: 0 }}
          animate={{ width: `${progress}%` }}
          transition={{ duration: 0.3 }}
        />
      </div>

      <div className="p-3">
        {/* Header */}
        <div className="flex items-center gap-2 mb-2">
          <motion.div
            animate={{ 
              rotate: phase === 'building' ? 360 : 0,
              scale: [1, 1.1, 1]
            }}
            transition={{
              rotate: { duration: 1.5, repeat: Infinity, ease: 'linear' },
              scale: { duration: 1, repeat: Infinity }
            }}
            className={config.color}
          >
            <Icon className="h-4 w-4" />
          </motion.div>
          <span className={cn("text-sm font-medium", config.color)}>
            {config.label}
          </span>
          <Loader2 className="h-3 w-3 animate-spin text-muted-foreground ml-auto" />
        </div>

        {/* Thinking process (optional) */}
        <AnimatePresence mode="wait">
          {showThinking && thoughts.length > 0 && (
            <motion.div
              initial={{ opacity: 0, height: 0 }}
              animate={{ opacity: 1, height: 'auto' }}
              exit={{ opacity: 0, height: 0 }}
              className="space-y-1"
            >
              {thoughts.slice(-3).map((thought, index) => (
                <motion.p
                  key={thought}
                  initial={{ opacity: 0, x: -10 }}
                  animate={{ opacity: 1 - (2 - index) * 0.25, x: 0 }}
                  className="text-xs text-muted-foreground flex items-center gap-2"
                >
                  <span className="text-primary">💭</span>
                  {thought}
                </motion.p>
              ))}
            </motion.div>
          )}
        </AnimatePresence>

        {/* Status steps */}
        <div className="flex items-center gap-2 mt-2">
          {(['analyzing', 'planning', 'building'] as const).map((step, index) => {
            const isActive = phase === step;
            const isPast = 
              (phase === 'planning' && step === 'analyzing') ||
              (phase === 'building' && (step === 'analyzing' || step === 'planning'));
            
            return (
              <div key={step} className="flex items-center gap-2">
                <div
                  className={cn(
                    "h-2 w-2 rounded-full transition-colors",
                    isActive && "bg-primary animate-pulse",
                    isPast && "bg-primary",
                    !isActive && !isPast && "bg-muted"
                  )}
                />
                {index < 2 && (
                  <div className={cn(
                    "h-px w-4",
                    isPast ? "bg-primary" : "bg-muted"
                  )} />
                )}
              </div>
            );
          })}
          <span className="text-[10px] text-muted-foreground ml-1">
            {phase === 'analyzing' && 'Understanding...'}
            {phase === 'planning' && 'Planning...'}
            {phase === 'building' && 'Building...'}
            {phase === 'options' && 'Creating options...'}
          </span>
        </div>
      </div>
    </motion.div>
  );
}
