import { motion } from 'framer-motion';
import { Eye, Hammer, Sparkles } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { cn } from '@/lib/utils';

export interface DesignOption {
  id: string;
  name: string;
  emoji: string;
  description: string;
  bestFor: string;
  style: 'bold' | 'minimal' | 'playful' | 'professional' | 'creative';
}

interface OptionsCardProps {
  option: DesignOption;
  index: number;
  onPreview?: (option: DesignOption) => void;
  onSelect: (option: DesignOption) => void;
  className?: string;
}

const styleColors: Record<DesignOption['style'], {
  border: string;
  bg: string;
  accent: string;
}> = {
  bold: {
    border: 'border-amber-500/30 hover:border-amber-500/50',
    bg: 'bg-amber-500/5',
    accent: 'text-amber-500',
  },
  minimal: {
    border: 'border-slate-500/30 hover:border-slate-500/50',
    bg: 'bg-slate-500/5',
    accent: 'text-slate-500',
  },
  playful: {
    border: 'border-pink-500/30 hover:border-pink-500/50',
    bg: 'bg-pink-500/5',
    accent: 'text-pink-500',
  },
  professional: {
    border: 'border-blue-500/30 hover:border-blue-500/50',
    bg: 'bg-blue-500/5',
    accent: 'text-blue-500',
  },
  creative: {
    border: 'border-purple-500/30 hover:border-purple-500/50',
    bg: 'bg-purple-500/5',
    accent: 'text-purple-500',
  },
};

export function OptionsCard({
  option,
  index,
  onPreview,
  onSelect,
  className,
}: OptionsCardProps) {
  const colors = styleColors[option.style];

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay: index * 0.1 }}
      className={cn(
        "group p-4 rounded-xl border-2 transition-all",
        colors.border,
        colors.bg,
        "hover:shadow-lg",
        className
      )}
    >
      {/* Header */}
      <div className="flex items-start justify-between mb-3">
        <div className="flex items-center gap-2">
          <span className="text-2xl">{option.emoji}</span>
          <div>
            <h4 className="font-semibold text-sm">{option.name}</h4>
            <Badge variant="outline" className={cn("text-[10px] mt-0.5", colors.accent)}>
              Option {String.fromCharCode(65 + index)}
            </Badge>
          </div>
        </div>
        <Sparkles className={cn("h-4 w-4 opacity-0 group-hover:opacity-100 transition-opacity", colors.accent)} />
      </div>

      {/* Description */}
      <p className="text-sm text-muted-foreground mb-3 leading-relaxed">
        {option.description}
      </p>

      {/* Best for */}
      <p className="text-xs mb-4">
        <span className="text-muted-foreground">Best for: </span>
        <span className={colors.accent}>{option.bestFor}</span>
      </p>

      {/* Actions */}
      <div className="flex gap-2">
        {onPreview && (
          <Button
            variant="outline"
            size="sm"
            className="flex-1 text-xs"
            onClick={() => onPreview(option)}
          >
            <Eye className="h-3 w-3 mr-1" />
            Preview
          </Button>
        )}
        <Button
          variant="default"
          size="sm"
          className="flex-1 text-xs"
          onClick={() => onSelect(option)}
        >
          <Hammer className="h-3 w-3 mr-1" />
          Build This
        </Button>
      </div>
    </motion.div>
  );
}

interface OptionsGridProps {
  options: DesignOption[];
  onPreview?: (option: DesignOption) => void;
  onSelect: (option: DesignOption) => void;
  onMix?: () => void;
  className?: string;
}

export function OptionsGrid({
  options,
  onPreview,
  onSelect,
  onMix,
  className,
}: OptionsGridProps) {
  return (
    <div className={cn("space-y-3", className)}>
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {options.map((option, index) => (
          <OptionsCard
            key={option.id}
            option={option}
            index={index}
            onPreview={onPreview}
            onSelect={onSelect}
          />
        ))}
      </div>
      
      {onMix && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: options.length * 0.1 + 0.2 }}
          className="text-center"
        >
          <Button
            variant="ghost"
            size="sm"
            className="text-xs text-muted-foreground"
            onClick={onMix}
          >
            <Sparkles className="h-3 w-3 mr-1" />
            Mix elements from different options
          </Button>
        </motion.div>
      )}
    </div>
  );
}
