import { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { 
  Sparkles, 
  CheckCircle2, 
  AlertTriangle, 
  Lightbulb, 
  X, 
  ChevronDown,
  Clock,
  Shield,
  Zap
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { cn } from '@/lib/utils';
import type { WelcomeContext, GrokObservation } from '@/hooks/useGrokPresence';

interface GrokWelcomeProps {
  context: WelcomeContext;
  onDismiss: () => void;
  onAcknowledgeObservation: (id: string) => void;
  onContinueToChat: () => void;
  className?: string;
}

function ObservationCard({ 
  observation, 
  onAcknowledge 
}: { 
  observation: GrokObservation; 
  onAcknowledge: () => void;
}) {
  const typeConfig = {
    issue: { icon: AlertTriangle, color: 'text-amber-500', bg: 'bg-amber-500/10', label: 'Needs Attention' },
    completion: { icon: CheckCircle2, color: 'text-green-500', bg: 'bg-green-500/10', label: 'Completed' },
    suggestion: { icon: Lightbulb, color: 'text-primary', bg: 'bg-primary/10', label: 'Suggestion' },
    security: { icon: Shield, color: 'text-red-500', bg: 'bg-red-500/10', label: 'Security' },
    performance: { icon: Zap, color: 'text-blue-500', bg: 'bg-blue-500/10', label: 'Performance' },
    change: { icon: Sparkles, color: 'text-purple-500', bg: 'bg-purple-500/10', label: 'Change' },
  };

  const config = typeConfig[observation.observation_type] || typeConfig.change;
  const Icon = config.icon;

  return (
    <motion.div
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: -10 }}
      className={cn(
        "p-3 rounded-lg border border-border",
        config.bg
      )}
    >
      <div className="flex items-start gap-3">
        <div className={cn("p-1.5 rounded-md bg-background/50", config.color)}>
          <Icon className="h-4 w-4" />
        </div>
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2 mb-1">
            <Badge variant="outline" className="text-[10px] px-1.5 py-0">
              {config.label}
            </Badge>
            {observation.priority >= 8 && (
              <Badge variant="destructive" className="text-[10px] px-1.5 py-0">
                Urgent
              </Badge>
            )}
          </div>
          <p className="text-sm font-medium">{observation.title}</p>
          {observation.description && (
            <p className="text-xs text-muted-foreground mt-1">
              {observation.description}
            </p>
          )}
        </div>
        <Button
          variant="ghost"
          size="icon"
          className="h-6 w-6 shrink-0"
          onClick={onAcknowledge}
        >
          <X className="h-3 w-3" />
        </Button>
      </div>
    </motion.div>
  );
}

export function GrokWelcome({
  context,
  onDismiss,
  onAcknowledgeObservation,
  onContinueToChat,
  className,
}: GrokWelcomeProps) {
  const [isExpanded, setIsExpanded] = useState(true);
  const [showAll, setShowAll] = useState(false);

  const hasObservations = context.pendingObservations.length > 0;
  const hasCompletedTasks = context.completedTasks.length > 0;
  const displayedObservations = showAll 
    ? context.pendingObservations 
    : context.pendingObservations.slice(0, 3);

  // Auto-minimize after 10 seconds if no urgent items
  useEffect(() => {
    const hasUrgent = context.pendingObservations.some(o => o.priority >= 8);
    if (!hasUrgent && !hasObservations) {
      const timer = setTimeout(() => {
        setIsExpanded(false);
      }, 10000);
      return () => clearTimeout(timer);
    }
  }, [hasObservations, context.pendingObservations]);

  return (
    <motion.div
      initial={{ opacity: 0, y: -20 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: -20 }}
      className={cn(
        "bg-card border border-border rounded-xl overflow-hidden shadow-lg",
        className
      )}
    >
      {/* Header */}
      <div 
        className="p-4 cursor-pointer flex items-center justify-between bg-gradient-to-r from-primary/5 to-transparent"
        onClick={() => setIsExpanded(!isExpanded)}
      >
        <div className="flex items-center gap-3">
          <motion.div
            animate={{ 
              scale: [1, 1.1, 1],
              rotate: [0, 5, -5, 0]
            }}
            transition={{ 
              duration: 2,
              repeat: Infinity,
              repeatDelay: 3
            }}
            className="p-2 rounded-full bg-primary/10"
          >
            <Sparkles className="h-5 w-5 text-primary" />
          </motion.div>
          <div>
            <h3 className="font-semibold text-sm">Grok</h3>
            <p className="text-xs text-muted-foreground flex items-center gap-1">
              <Clock className="h-3 w-3" />
              Last seen {context.timeSinceLastVisit}
            </p>
          </div>
        </div>
        <div className="flex items-center gap-2">
          {hasObservations && (
            <Badge variant="secondary" className="text-xs">
              {context.pendingObservations.length} update{context.pendingObservations.length > 1 ? 's' : ''}
            </Badge>
          )}
          <Button variant="ghost" size="icon" className="h-7 w-7" onClick={onDismiss}>
            <X className="h-4 w-4" />
          </Button>
          <motion.div
            animate={{ rotate: isExpanded ? 180 : 0 }}
            transition={{ duration: 0.2 }}
          >
            <ChevronDown className="h-4 w-4 text-muted-foreground" />
          </motion.div>
        </div>
      </div>

      <AnimatePresence>
        {isExpanded && (
          <motion.div
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: 'auto', opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            transition={{ duration: 0.2 }}
          >
            {/* Greeting Message */}
            <div className="px-4 pb-3">
              <p className="text-sm leading-relaxed">
                {context.greetingMessage}
              </p>
            </div>

            {/* Observations */}
            {hasObservations && (
              <div className="px-4 pb-3 space-y-2">
                <AnimatePresence mode="popLayout">
                  {displayedObservations.map(observation => (
                    <ObservationCard
                      key={observation.id}
                      observation={observation}
                      onAcknowledge={() => onAcknowledgeObservation(observation.id)}
                    />
                  ))}
                </AnimatePresence>
                
                {context.pendingObservations.length > 3 && !showAll && (
                  <Button
                    variant="ghost"
                    size="sm"
                    className="w-full text-xs"
                    onClick={() => setShowAll(true)}
                  >
                    Show {context.pendingObservations.length - 3} more
                  </Button>
                )}
              </div>
            )}

            {/* Completed Tasks */}
            {hasCompletedTasks && (
              <div className="px-4 pb-3">
                <div className="p-3 rounded-lg bg-green-500/10 border border-green-500/20">
                  <div className="flex items-center gap-2 mb-2">
                    <CheckCircle2 className="h-4 w-4 text-green-500" />
                    <span className="text-sm font-medium text-green-600 dark:text-green-400">
                      Completed while you were away
                    </span>
                  </div>
                  <ul className="space-y-1">
                    {context.completedTasks.slice(0, 3).map((task, i) => (
                      <li key={i} className="text-xs text-muted-foreground flex items-center gap-2">
                        <span className="w-1 h-1 rounded-full bg-green-500" />
                        {task}
                      </li>
                    ))}
                  </ul>
                </div>
              </div>
            )}

            {/* Actions */}
            <div className="px-4 pb-4 flex gap-2">
              <Button
                variant="default"
                size="sm"
                className="flex-1"
                onClick={onContinueToChat}
              >
                Continue to Chat
              </Button>
              <Button
                variant="outline"
                size="sm"
                onClick={onDismiss}
              >
                Minimize
              </Button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </motion.div>
  );
}
