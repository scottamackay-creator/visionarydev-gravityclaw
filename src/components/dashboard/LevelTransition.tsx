import { useState, useEffect } from 'react';
import { cn } from '@/lib/utils';
import type { SkillMode } from '@/components/chat/SkillModeSelector';
import { Sparkles, Rocket, Zap, FlaskConical, GraduationCap } from 'lucide-react';

interface LevelTransitionProps {
  currentLevel: SkillMode;
  previousLevel?: SkillMode;
  onTransitionComplete?: () => void;
  className?: string;
}

const levelConfig = {
  tutorial: {
    icon: GraduationCap,
    label: 'Tutorial Mode',
    color: 'from-green-500 to-emerald-500',
    bgGlow: 'shadow-green-500/30',
    particles: ['🌱', '📚', '✨']
  },
  beginner: {
    icon: Sparkles,
    label: 'Beginner Mode',
    color: 'from-blue-500 to-cyan-500',
    bgGlow: 'shadow-blue-500/30',
    particles: ['⭐', '🎯', '💫']
  },
  pro: {
    icon: Zap,
    label: 'Pro Mode',
    color: 'from-purple-500 to-pink-500',
    bgGlow: 'shadow-purple-500/30',
    particles: ['🚀', '⚡', '💎']
  },
  mad: {
    icon: FlaskConical,
    label: 'Mad Scientist',
    color: 'from-orange-500 to-red-500',
    bgGlow: 'shadow-orange-500/30',
    particles: ['🔬', '🧪', '🔥']
  }
};

const levelOrder: SkillMode[] = ['tutorial', 'beginner', 'pro', 'mad'];

export function LevelTransition({ 
  currentLevel, 
  previousLevel,
  onTransitionComplete,
  className 
}: LevelTransitionProps) {
  const [isTransitioning, setIsTransitioning] = useState(false);
  const [showParticles, setShowParticles] = useState(false);
  const [displayLevel, setDisplayLevel] = useState(currentLevel);

  const config = levelConfig[displayLevel];
  const Icon = config.icon;

  // Detect level change and trigger animation
  useEffect(() => {
    if (previousLevel && previousLevel !== currentLevel) {
      const prevIndex = levelOrder.indexOf(previousLevel);
      const currIndex = levelOrder.indexOf(currentLevel);
      
      // Only animate for upgrades
      if (currIndex > prevIndex) {
        setIsTransitioning(true);
        setShowParticles(true);
        
        // Show particles
        setTimeout(() => {
          setDisplayLevel(currentLevel);
        }, 300);
        
        // End transition
        setTimeout(() => {
          setIsTransitioning(false);
          setShowParticles(false);
          onTransitionComplete?.();
        }, 1500);
      } else {
        setDisplayLevel(currentLevel);
      }
    } else {
      setDisplayLevel(currentLevel);
    }
  }, [currentLevel, previousLevel, onTransitionComplete]);

  return (
    <div className={cn("relative", className)}>
      {/* Particle effects */}
      {showParticles && (
        <div className="absolute inset-0 overflow-hidden pointer-events-none">
          {config.particles.map((particle, i) => (
            <span
              key={i}
              className="absolute text-2xl animate-bounce"
              style={{
                left: `${20 + i * 30}%`,
                top: `${Math.random() * 50}%`,
                animationDelay: `${i * 0.1}s`,
                animationDuration: '0.6s',
                opacity: 0.8
              }}
            >
              {particle}
            </span>
          ))}
        </div>
      )}

      {/* Main content with transition */}
      <div
        className={cn(
          "relative transition-all duration-500 ease-out",
          isTransitioning && "scale-110"
        )}
      >
        {/* Glow effect */}
        <div
          className={cn(
            "absolute inset-0 rounded-xl blur-xl opacity-0 transition-opacity duration-500",
            `bg-gradient-to-r ${config.color}`,
            isTransitioning && "opacity-30"
          )}
        />

        {/* Level badge */}
        <div
          className={cn(
            "relative flex items-center gap-2 px-4 py-2 rounded-xl",
            "bg-gradient-to-r",
            config.color,
            "text-white font-medium",
            "shadow-lg transition-all duration-300",
            config.bgGlow,
            isTransitioning && "animate-pulse shadow-2xl"
          )}
        >
          <Icon className={cn(
            "w-5 h-5 transition-transform duration-300",
            isTransitioning && "animate-spin"
          )} />
          <span className="text-sm">{config.label}</span>
          
          {/* Upgrade indicator */}
          {isTransitioning && (
            <Rocket className="w-4 h-4 ml-1 animate-bounce" />
          )}
        </div>
      </div>
    </div>
  );
}

// Simpler inline version for dashboard
interface LevelBadgeProps {
  level: SkillMode;
  size?: 'sm' | 'md' | 'lg';
  showLabel?: boolean;
  animate?: boolean;
  className?: string;
}

export function LevelBadge({ 
  level, 
  size = 'md', 
  showLabel = true,
  animate = false,
  className 
}: LevelBadgeProps) {
  const config = levelConfig[level];
  const Icon = config.icon;

  const sizeClasses = {
    sm: 'px-2 py-1 text-xs gap-1',
    md: 'px-3 py-1.5 text-sm gap-1.5',
    lg: 'px-4 py-2 text-base gap-2'
  };

  const iconSizes = {
    sm: 'w-3 h-3',
    md: 'w-4 h-4',
    lg: 'w-5 h-5'
  };

  return (
    <div
      className={cn(
        "inline-flex items-center rounded-full font-medium",
        "bg-gradient-to-r text-white shadow-md",
        config.color,
        sizeClasses[size],
        animate && "animate-pulse",
        className
      )}
    >
      <Icon className={cn(iconSizes[size], animate && "animate-spin")} />
      {showLabel && <span>{config.label}</span>}
    </div>
  );
}
