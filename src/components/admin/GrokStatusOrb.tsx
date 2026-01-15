import { motion } from 'framer-motion';
import { Sparkles, Brain, Wrench, HelpCircle, BookOpen, Palette, Zap, FileCode, CheckCircle2 } from 'lucide-react';
import { cn } from '@/lib/utils';
import type { ThinkingPhase } from '@/hooks/useGrokThinking';
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from '@/components/ui/tooltip';

interface GrokStatusOrbProps {
  phase: ThinkingPhase;
  healthStatus?: 'healthy' | 'warning' | 'critical';
  onClick?: () => void;
  className?: string;
  size?: 'sm' | 'md' | 'lg';
}

const phaseConfig: Record<ThinkingPhase, {
  icon: typeof Sparkles;
  color: string;
  glow: string;
  label: string;
  animation: 'pulse' | 'spin' | 'bounce';
}> = {
  idle: {
    icon: Sparkles,
    color: 'text-primary',
    glow: 'shadow-primary/30',
    label: 'Ready to help',
    animation: 'pulse',
  },
  reading: {
    icon: BookOpen,
    color: 'text-blue-500',
    glow: 'shadow-blue-500/30',
    label: 'Reading code...',
    animation: 'pulse',
  },
  analyzing: {
    icon: Brain,
    color: 'text-amber-500',
    glow: 'shadow-amber-500/30',
    label: 'Analyzing...',
    animation: 'pulse',
  },
  planning: {
    icon: HelpCircle,
    color: 'text-blue-500',
    glow: 'shadow-blue-500/30',
    label: 'Planning...',
    animation: 'bounce',
  },
  writing_html: {
    icon: FileCode,
    color: 'text-orange-500',
    glow: 'shadow-orange-500/30',
    label: 'Writing HTML...',
    animation: 'spin',
  },
  writing_css: {
    icon: Palette,
    color: 'text-pink-500',
    glow: 'shadow-pink-500/30',
    label: 'Writing CSS...',
    animation: 'spin',
  },
  writing_js: {
    icon: Zap,
    color: 'text-yellow-500',
    glow: 'shadow-yellow-500/30',
    label: 'Writing JS...',
    animation: 'spin',
  },
  building: {
    icon: Wrench,
    color: 'text-green-500',
    glow: 'shadow-green-500/30',
    label: 'Building...',
    animation: 'spin',
  },
  reviewing: {
    icon: CheckCircle2,
    color: 'text-green-500',
    glow: 'shadow-green-500/30',
    label: 'Reviewing...',
    animation: 'pulse',
  },
  finalizing: {
    icon: Sparkles,
    color: 'text-primary',
    glow: 'shadow-primary/30',
    label: 'Finalizing...',
    animation: 'pulse',
  },
  options: {
    icon: Sparkles,
    color: 'text-purple-500',
    glow: 'shadow-purple-500/30',
    label: 'Preparing options...',
    animation: 'bounce',
  },
};

const healthColors = {
  healthy: 'bg-green-500',
  warning: 'bg-amber-500',
  critical: 'bg-red-500',
};

const sizeClasses = {
  sm: 'h-6 w-6',
  md: 'h-8 w-8',
  lg: 'h-10 w-10',
};

const iconSizes = {
  sm: 'h-3 w-3',
  md: 'h-4 w-4',
  lg: 'h-5 w-5',
};

export function GrokStatusOrb({
  phase,
  healthStatus = 'healthy',
  onClick,
  className,
  size = 'md',
}: GrokStatusOrbProps) {
  const config = phaseConfig[phase];
  const Icon = config.icon;

  const getAnimation = () => {
    switch (config.animation) {
      case 'pulse':
        return {
          scale: [1, 1.1, 1],
          opacity: [1, 0.8, 1],
        };
      case 'spin':
        return {
          rotate: 360,
        };
      case 'bounce':
        return {
          y: [0, -3, 0],
        };
    }
  };

  return (
    <TooltipProvider>
      <Tooltip>
        <TooltipTrigger asChild>
          <motion.button
            onClick={onClick}
            className={cn(
              "relative rounded-full flex items-center justify-center",
              "bg-card border border-border shadow-lg",
              config.glow,
              sizeClasses[size],
              onClick && "cursor-pointer hover:scale-105 transition-transform",
              className
            )}
            whileHover={onClick ? { scale: 1.1 } : undefined}
            whileTap={onClick ? { scale: 0.95 } : undefined}
          >
            {/* Inner glow effect */}
            <motion.div
              className={cn(
                "absolute inset-0 rounded-full opacity-20",
                phase !== 'idle' && 'bg-current'
              )}
              animate={phase !== 'idle' ? { opacity: [0.1, 0.3, 0.1] } : undefined}
              transition={{ duration: 2, repeat: Infinity }}
            />
            
            {/* Icon */}
            <motion.div
              animate={phase !== 'idle' ? getAnimation() : undefined}
              transition={{
                duration: config.animation === 'spin' ? 1.5 : 1,
                repeat: phase !== 'idle' ? Infinity : 0,
                ease: config.animation === 'spin' ? 'linear' : 'easeInOut',
              }}
              className={config.color}
            >
              <Icon className={iconSizes[size]} />
            </motion.div>

            {/* Health status dot */}
            <span
              className={cn(
                "absolute -bottom-0.5 -right-0.5 rounded-full border-2 border-card",
                healthColors[healthStatus],
                size === 'sm' ? 'h-2 w-2' : 'h-2.5 w-2.5'
              )}
            />
          </motion.button>
        </TooltipTrigger>
        <TooltipContent side="bottom" className="text-xs">
          <p>{config.label}</p>
        </TooltipContent>
      </Tooltip>
    </TooltipProvider>
  );
}
