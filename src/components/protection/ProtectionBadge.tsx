import { motion } from 'framer-motion';
import { Shield, ShieldCheck, Crown, Gem } from 'lucide-react';
import { cn } from '@/lib/utils';

interface ProtectionBadgeProps {
  type: 'bronze' | 'silver' | 'gold' | 'platinum';
  size?: 'sm' | 'md' | 'lg';
  score?: number;
  showScore?: boolean;
  animated?: boolean;
  onClick?: () => void;
}

const BADGE_CONFIG = {
  bronze: {
    icon: Shield,
    label: 'Shield',
    gradient: 'from-amber-700 via-amber-600 to-amber-800',
    border: 'border-amber-600/50',
    glow: 'shadow-amber-500/20',
    textColor: 'text-amber-200',
  },
  silver: {
    icon: ShieldCheck,
    label: 'Guardian',
    gradient: 'from-slate-400 via-slate-300 to-slate-500',
    border: 'border-slate-400/50',
    glow: 'shadow-slate-400/30',
    textColor: 'text-slate-100',
  },
  gold: {
    icon: Crown,
    label: 'Sentinel',
    gradient: 'from-yellow-500 via-amber-400 to-yellow-600',
    border: 'border-yellow-400/50',
    glow: 'shadow-yellow-400/40',
    textColor: 'text-yellow-100',
  },
  platinum: {
    icon: Gem,
    label: 'Fortress',
    gradient: 'from-purple-500 via-violet-400 to-purple-600',
    border: 'border-purple-400/50',
    glow: 'shadow-purple-400/40',
    textColor: 'text-purple-100',
  },
};

const SIZE_CONFIG = {
  sm: { container: 'w-16 h-20', icon: 'w-6 h-6', text: 'text-[8px]', score: 'text-xs' },
  md: { container: 'w-24 h-28', icon: 'w-8 h-8', text: 'text-[10px]', score: 'text-sm' },
  lg: { container: 'w-32 h-40', icon: 'w-12 h-12', text: 'text-xs', score: 'text-lg' },
};

export function ProtectionBadge({ 
  type, 
  size = 'md', 
  score,
  showScore = true,
  animated = true,
  onClick 
}: ProtectionBadgeProps) {
  const badge = BADGE_CONFIG[type];
  const sizeConfig = SIZE_CONFIG[size];
  const Icon = badge.icon;

  return (
    <motion.div
      className={cn(
        'relative cursor-pointer select-none',
        sizeConfig.container
      )}
      onClick={onClick}
      whileHover={animated ? { scale: 1.05 } : undefined}
      whileTap={animated ? { scale: 0.98 } : undefined}
      initial={animated ? { opacity: 0, y: 20 } : undefined}
      animate={animated ? { opacity: 1, y: 0 } : undefined}
    >
      {/* Badge shape - shield outline */}
      <div className={cn(
        'absolute inset-0 rounded-t-xl rounded-b-[40%]',
        'bg-gradient-to-b',
        badge.gradient,
        'border-2',
        badge.border,
        'shadow-lg',
        badge.glow
      )}>
        {/* Inner highlight */}
        <div className="absolute inset-1 rounded-t-lg rounded-b-[38%] bg-gradient-to-b from-white/20 to-transparent" />
        
        {/* Content */}
        <div className="absolute inset-0 flex flex-col items-center justify-center gap-1">
          <motion.div
            animate={animated ? { 
              filter: ['drop-shadow(0 0 4px rgba(255,255,255,0.3))', 'drop-shadow(0 0 8px rgba(255,255,255,0.6))', 'drop-shadow(0 0 4px rgba(255,255,255,0.3))']
            } : undefined}
            transition={{ duration: 2, repeat: Infinity }}
          >
            <Icon className={cn(sizeConfig.icon, badge.textColor)} />
          </motion.div>
          
          {showScore && score !== undefined && (
            <span className={cn('font-bold', sizeConfig.score, badge.textColor)}>
              {score}
            </span>
          )}
          
          <span className={cn('font-semibold uppercase tracking-wider', sizeConfig.text, badge.textColor)}>
            {badge.label}
          </span>
        </div>
      </div>

      {/* Animated ring for premium tiers */}
      {(type === 'gold' || type === 'platinum') && animated && (
        <motion.div
          className={cn(
            'absolute -inset-1 rounded-t-2xl rounded-b-[42%]',
            'bg-gradient-to-r',
            badge.gradient,
            'opacity-50 blur-sm -z-10'
          )}
          animate={{
            opacity: [0.3, 0.6, 0.3],
            scale: [1, 1.02, 1],
          }}
          transition={{ duration: 2, repeat: Infinity }}
        />
      )}
    </motion.div>
  );
}
