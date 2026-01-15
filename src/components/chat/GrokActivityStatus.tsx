import { motion } from 'framer-motion';
import { 
  BookOpen, 
  Search, 
  Lightbulb, 
  Code, 
  Palette, 
  Zap, 
  CheckCircle2,
  FileCode,
  Loader2,
  Sparkles
} from 'lucide-react';
import { cn } from '@/lib/utils';
import type { ThinkingPhase } from '@/hooks/useGrokThinking';

export type DetailedPhase = 
  | 'reading' 
  | 'analyzing' 
  | 'planning' 
  | 'writing_html' 
  | 'writing_css' 
  | 'writing_js' 
  | 'reviewing' 
  | 'finalizing'
  | 'idle';

interface GrokActivityStatusProps {
  phase: ThinkingPhase | DetailedPhase;
  currentFile?: string;
  linesWritten?: number;
  progress?: number;
  className?: string;
}

const PHASE_CONFIG: Record<Exclude<DetailedPhase, 'idle'>, {
  icon: typeof BookOpen;
  label: string;
  description: string;
  color: string;
  bgColor: string;
}> = {
  reading: {
    icon: BookOpen,
    label: 'Reading Code',
    description: 'Reviewing your current code...',
    color: 'text-blue-500',
    bgColor: 'bg-blue-500/10',
  },
  analyzing: {
    icon: Search,
    label: 'Analyzing',
    description: 'Understanding the structure...',
    color: 'text-amber-500',
    bgColor: 'bg-amber-500/10',
  },
  planning: {
    icon: Lightbulb,
    label: 'Planning',
    description: 'Thinking about the best approach...',
    color: 'text-purple-500',
    bgColor: 'bg-purple-500/10',
  },
  writing_html: {
    icon: FileCode,
    label: 'Writing HTML',
    description: 'Building the structure...',
    color: 'text-orange-500',
    bgColor: 'bg-orange-500/10',
  },
  writing_css: {
    icon: Palette,
    label: 'Styling',
    description: 'Adding beautiful styles...',
    color: 'text-pink-500',
    bgColor: 'bg-pink-500/10',
  },
  writing_js: {
    icon: Zap,
    label: 'Adding Logic',
    description: 'Making it interactive...',
    color: 'text-yellow-500',
    bgColor: 'bg-yellow-500/10',
  },
  reviewing: {
    icon: CheckCircle2,
    label: 'Reviewing',
    description: 'Checking for improvements...',
    color: 'text-green-500',
    bgColor: 'bg-green-500/10',
  },
  finalizing: {
    icon: Sparkles,
    label: 'Finalizing',
    description: 'Putting it all together...',
    color: 'text-primary',
    bgColor: 'bg-primary/10',
  },
};

// Map basic phases to detailed phases
const mapPhase = (phase: ThinkingPhase | DetailedPhase): DetailedPhase => {
  if (phase === 'building') return 'writing_js';
  if (phase === 'options') return 'planning';
  return phase as DetailedPhase;
};

export function GrokActivityStatus({
  phase,
  currentFile,
  linesWritten = 0,
  progress = 0,
  className,
}: GrokActivityStatusProps) {
  const mappedPhase = mapPhase(phase);
  
  if (mappedPhase === 'idle') return null;

  const config = PHASE_CONFIG[mappedPhase];
  const Icon = config.icon;

  return (
    <motion.div
      initial={{ opacity: 0, scale: 0.95 }}
      animate={{ opacity: 1, scale: 1 }}
      exit={{ opacity: 0, scale: 0.95 }}
      className={cn(
        "rounded-lg border border-border overflow-hidden",
        config.bgColor,
        className
      )}
    >
      <div className="p-3">
        {/* Main status */}
        <div className="flex items-center gap-3">
          <motion.div
            animate={{ 
              scale: [1, 1.1, 1],
              rotate: phase === 'building' || phase === 'writing_js' ? [0, 10, -10, 0] : 0
            }}
            transition={{ 
              duration: 1.5, 
              repeat: Infinity,
              ease: 'easeInOut'
            }}
            className={cn("p-2 rounded-lg", config.bgColor)}
          >
            <Icon className={cn("h-5 w-5", config.color)} />
          </motion.div>
          
          <div className="flex-1 min-w-0">
            <div className="flex items-center gap-2">
              <span className={cn("text-sm font-semibold", config.color)}>
                {config.label}
              </span>
              <Loader2 className="h-3 w-3 animate-spin text-muted-foreground" />
            </div>
            <p className="text-xs text-muted-foreground truncate">
              {currentFile || config.description}
            </p>
          </div>

          {/* Stats */}
          {linesWritten > 0 && (
            <div className="text-right">
              <div className="text-sm font-mono text-foreground">{linesWritten}</div>
              <div className="text-[10px] text-muted-foreground">lines</div>
            </div>
          )}
        </div>

        {/* Progress bar */}
        {progress > 0 && (
          <div className="mt-3">
            <div className="h-1.5 bg-muted rounded-full overflow-hidden">
              <motion.div 
                className={cn(
                  "h-full rounded-full",
                  config.color.replace('text-', 'bg-')
                )}
                initial={{ width: 0 }}
                animate={{ width: `${progress}%` }}
                transition={{ duration: 0.3 }}
              />
            </div>
            <div className="flex justify-between mt-1">
              <span className="text-[10px] text-muted-foreground">
                {progress < 100 ? 'Working...' : 'Complete'}
              </span>
              <span className="text-[10px] text-muted-foreground">{progress}%</span>
            </div>
          </div>
        )}

        {/* Phase steps indicator */}
        <div className="flex items-center gap-1 mt-3">
          {['reading', 'planning', 'writing_js', 'reviewing'].map((step, index) => {
            const stepPhases = ['reading', 'analyzing', 'planning', 'writing_html', 'writing_css', 'writing_js', 'reviewing', 'finalizing'];
            const currentIndex = stepPhases.indexOf(mappedPhase);
            const stepIndex = stepPhases.indexOf(step);
            const isPast = currentIndex > stepIndex;
            const isActive = step === mappedPhase || 
              (step === 'writing_js' && ['writing_html', 'writing_css', 'writing_js'].includes(mappedPhase));
            
            return (
              <div key={step} className="flex items-center gap-1">
                <motion.div
                  animate={isActive ? { scale: [1, 1.2, 1] } : {}}
                  transition={{ duration: 1, repeat: Infinity }}
                  className={cn(
                    "h-1.5 w-1.5 rounded-full transition-colors",
                    isActive && "bg-primary",
                    isPast && !isActive && "bg-primary/60",
                    !isActive && !isPast && "bg-muted"
                  )}
                />
                {index < 3 && (
                  <div className={cn(
                    "h-px w-6",
                    isPast ? "bg-primary/60" : "bg-muted"
                  )} />
                )}
              </div>
            );
          })}
        </div>
      </div>
    </motion.div>
  );
}
