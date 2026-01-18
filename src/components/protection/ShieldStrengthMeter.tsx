import { motion } from 'framer-motion';
import { Shield, ShieldCheck, ShieldAlert, ShieldOff } from 'lucide-react';
import { cn } from '@/lib/utils';

interface ShieldStrengthMeterProps {
  score: number;
  size?: 'sm' | 'md' | 'lg';
  showLabel?: boolean;
  animated?: boolean;
}

export function ShieldStrengthMeter({ 
  score, 
  size = 'md', 
  showLabel = true,
  animated = true 
}: ShieldStrengthMeterProps) {
  const getShieldStatus = () => {
    if (score >= 90) return { icon: ShieldCheck, color: 'text-green-400', bg: 'bg-green-500/20', label: 'Excellent' };
    if (score >= 70) return { icon: Shield, color: 'text-blue-400', bg: 'bg-blue-500/20', label: 'Good' };
    if (score >= 50) return { icon: ShieldAlert, color: 'text-amber-400', bg: 'bg-amber-500/20', label: 'Fair' };
    return { icon: ShieldOff, color: 'text-red-400', bg: 'bg-red-500/20', label: 'Critical' };
  };

  const status = getShieldStatus();
  const Icon = status.icon;

  const sizeClasses = {
    sm: { container: 'w-16 h-16', icon: 'w-6 h-6', text: 'text-lg', label: 'text-xs' },
    md: { container: 'w-24 h-24', icon: 'w-8 h-8', text: 'text-2xl', label: 'text-sm' },
    lg: { container: 'w-32 h-32', icon: 'w-12 h-12', text: 'text-4xl', label: 'text-base' },
  };

  const classes = sizeClasses[size];

  return (
    <div className="flex flex-col items-center gap-2">
      <div className={cn('relative', classes.container)}>
        {/* Background ring */}
        <svg className="w-full h-full -rotate-90" viewBox="0 0 100 100">
          <circle
            cx="50"
            cy="50"
            r="45"
            fill="none"
            stroke="currentColor"
            strokeWidth="8"
            className="text-muted/30"
          />
          <motion.circle
            cx="50"
            cy="50"
            r="45"
            fill="none"
            stroke="currentColor"
            strokeWidth="8"
            strokeLinecap="round"
            className={status.color}
            strokeDasharray={`${score * 2.83} 283`}
            initial={animated ? { strokeDasharray: '0 283' } : undefined}
            animate={animated ? { strokeDasharray: `${score * 2.83} 283` } : undefined}
            transition={{ duration: 1.5, ease: 'easeOut' }}
          />
        </svg>
        
        {/* Center content */}
        <div className="absolute inset-0 flex flex-col items-center justify-center">
          <motion.div
            initial={animated ? { scale: 0 } : undefined}
            animate={animated ? { scale: 1 } : undefined}
            transition={{ delay: 0.3, type: 'spring' }}
          >
            <Icon className={cn(classes.icon, status.color)} />
          </motion.div>
          <motion.span
            className={cn('font-bold', classes.text, status.color)}
            initial={animated ? { opacity: 0 } : undefined}
            animate={animated ? { opacity: 1 } : undefined}
            transition={{ delay: 0.5 }}
          >
            {score}
          </motion.span>
        </div>
      </div>
      
      {showLabel && (
        <motion.div
          className={cn('px-3 py-1 rounded-full', status.bg)}
          initial={animated ? { opacity: 0, y: 10 } : undefined}
          animate={animated ? { opacity: 1, y: 0 } : undefined}
          transition={{ delay: 0.7 }}
        >
          <span className={cn('font-medium', classes.label, status.color)}>
            {status.label}
          </span>
        </motion.div>
      )}
    </div>
  );
}
