import { cn } from "@/lib/utils";
import { Crown, Star, Trophy, Award } from "lucide-react";
import { motion } from "framer-motion";

interface ShowcaseBadgeProps {
  tier: 'elite' | 'exceptional' | 'excellent' | 'quality';
  size?: 'sm' | 'md' | 'lg';
  showLabel?: boolean;
  animate?: boolean;
  className?: string;
}

const tierConfig = {
  elite: {
    icon: Crown,
    label: 'Elite',
    colors: 'from-yellow-400 via-amber-500 to-yellow-600',
    bgColors: 'bg-gradient-to-r from-yellow-400/20 to-amber-500/20',
    borderColors: 'border-yellow-500/50',
    textColor: 'text-yellow-500',
    glow: 'shadow-yellow-500/30',
  },
  exceptional: {
    icon: Star,
    label: 'Exceptional',
    colors: 'from-purple-400 via-violet-500 to-purple-600',
    bgColors: 'bg-gradient-to-r from-purple-400/20 to-violet-500/20',
    borderColors: 'border-purple-500/50',
    textColor: 'text-purple-500',
    glow: 'shadow-purple-500/30',
  },
  excellent: {
    icon: Trophy,
    label: 'Excellent',
    colors: 'from-blue-400 via-cyan-500 to-blue-600',
    bgColors: 'bg-gradient-to-r from-blue-400/20 to-cyan-500/20',
    borderColors: 'border-blue-500/50',
    textColor: 'text-blue-500',
    glow: 'shadow-blue-500/30',
  },
  quality: {
    icon: Award,
    label: 'Quality',
    colors: 'from-emerald-400 via-green-500 to-emerald-600',
    bgColors: 'bg-gradient-to-r from-emerald-400/20 to-green-500/20',
    borderColors: 'border-emerald-500/50',
    textColor: 'text-emerald-500',
    glow: 'shadow-emerald-500/30',
  },
};

const sizeConfig = {
  sm: {
    badge: 'px-2 py-0.5 text-xs gap-1',
    icon: 'w-3 h-3',
  },
  md: {
    badge: 'px-3 py-1 text-sm gap-1.5',
    icon: 'w-4 h-4',
  },
  lg: {
    badge: 'px-4 py-2 text-base gap-2',
    icon: 'w-5 h-5',
  },
};

export const ShowcaseBadge = ({
  tier,
  size = 'md',
  showLabel = true,
  animate = true,
  className,
}: ShowcaseBadgeProps) => {
  const config = tierConfig[tier];
  const sizeStyles = sizeConfig[size];
  const Icon = config.icon;

  const badge = (
    <div
      className={cn(
        'inline-flex items-center rounded-full font-medium border',
        config.bgColors,
        config.borderColors,
        config.textColor,
        sizeStyles.badge,
        animate && 'shadow-lg',
        animate && config.glow,
        className
      )}
    >
      <Icon className={cn(sizeStyles.icon, 'shrink-0')} />
      {showLabel && <span>{config.label}</span>}
    </div>
  );

  if (animate) {
    return (
      <motion.div
        initial={{ scale: 0.8, opacity: 0 }}
        animate={{ scale: 1, opacity: 1 }}
        transition={{ type: 'spring', stiffness: 300, damping: 20 }}
      >
        {badge}
      </motion.div>
    );
  }

  return badge;
};

export const ShowcaseBadgeIcon = ({
  tier,
  size = 'md',
  className,
}: {
  tier: 'elite' | 'exceptional' | 'excellent' | 'quality';
  size?: 'sm' | 'md' | 'lg';
  className?: string;
}) => {
  const config = tierConfig[tier];
  const sizeStyles = sizeConfig[size];
  const Icon = config.icon;

  return (
    <div
      className={cn(
        'inline-flex items-center justify-center rounded-full',
        config.bgColors,
        config.borderColors,
        'border p-1.5',
        className
      )}
    >
      <Icon className={cn(sizeStyles.icon, config.textColor)} />
    </div>
  );
};
