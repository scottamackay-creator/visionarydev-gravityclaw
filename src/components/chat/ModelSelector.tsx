import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { Badge } from '@/components/ui/badge';
import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui/tooltip';
import { Zap, Brain, Sparkles, Cpu, FlaskConical } from 'lucide-react';
import { cn } from '@/lib/utils';

export interface AIModel {
  id: string;
  name: string;
  provider: 'google' | 'openai' | 'xai';
  description: string;
  icon: React.ReactNode;
  tier: 'fast' | 'balanced' | 'quality' | 'experimental';
  badge?: string;
}

export const AVAILABLE_MODELS: AIModel[] = [
  {
    id: 'google/gemini-2.5-flash',
    name: 'Gemini Flash',
    provider: 'google',
    description: 'Fast & efficient, great for most tasks',
    icon: <Zap className="w-3.5 h-3.5" />,
    tier: 'fast',
    badge: 'Recommended',
  },
  {
    id: 'google/gemini-2.5-pro',
    name: 'Gemini Pro',
    provider: 'google',
    description: 'Top-tier reasoning & multimodal',
    icon: <Brain className="w-3.5 h-3.5" />,
    tier: 'quality',
  },
  {
    id: 'google/gemini-3-pro-preview',
    name: 'Gemini 3 Pro',
    provider: 'google',
    description: 'Next-gen preview model',
    icon: <FlaskConical className="w-3.5 h-3.5" />,
    tier: 'experimental',
    badge: 'Preview',
  },
  {
    id: 'openai/gpt-5-mini',
    name: 'GPT-5 Mini',
    provider: 'openai',
    description: 'Balanced performance & cost',
    icon: <Cpu className="w-3.5 h-3.5" />,
    tier: 'balanced',
  },
  {
    id: 'openai/gpt-5',
    name: 'GPT-5',
    provider: 'openai',
    description: 'Powerful all-rounder, best accuracy',
    icon: <Sparkles className="w-3.5 h-3.5" />,
    tier: 'quality',
  },
  {
    id: 'openai/gpt-5.2',
    name: 'GPT-5.2',
    provider: 'openai',
    description: 'Enhanced reasoning capabilities',
    icon: <Brain className="w-3.5 h-3.5" />,
    tier: 'quality',
    badge: 'New',
  },
];

interface ModelSelectorProps {
  value: string;
  onChange: (modelId: string) => void;
  className?: string;
  compact?: boolean;
}

export function ModelSelector({
  value,
  onChange,
  className,
  compact = true,
}: ModelSelectorProps) {
  const selectedModel = AVAILABLE_MODELS.find(m => m.id === value) || AVAILABLE_MODELS[0];

  const getTierColor = (tier: AIModel['tier']) => {
    switch (tier) {
      case 'fast':
        return 'text-green-500';
      case 'balanced':
        return 'text-blue-500';
      case 'quality':
        return 'text-purple-500';
      case 'experimental':
        return 'text-orange-500';
      default:
        return 'text-muted-foreground';
    }
  };

  const getBadgeVariant = (badge?: string) => {
    switch (badge) {
      case 'Recommended':
        return 'bg-green-500/20 text-green-600 dark:text-green-400';
      case 'Preview':
        return 'bg-orange-500/20 text-orange-600 dark:text-orange-400';
      case 'New':
        return 'bg-blue-500/20 text-blue-600 dark:text-blue-400';
      default:
        return '';
    }
  };

  if (compact) {
    return (
      <Tooltip>
        <TooltipTrigger asChild>
          <Select value={value} onValueChange={onChange}>
            <SelectTrigger
              className={cn(
                'w-auto h-8 gap-1.5 px-2 text-xs border-border/50 bg-background/50',
                className
              )}
            >
              <span className={cn(getTierColor(selectedModel.tier))}>
                {selectedModel.icon}
              </span>
              <span className="hidden sm:inline">{selectedModel.name}</span>
            </SelectTrigger>
            <SelectContent className="bg-popover">
              {AVAILABLE_MODELS.map((model) => (
                <SelectItem
                  key={model.id}
                  value={model.id}
                  className="py-2"
                >
                  <div className="flex items-center gap-2">
                    <span className={cn(getTierColor(model.tier))}>
                      {model.icon}
                    </span>
                    <div className="flex flex-col">
                      <div className="flex items-center gap-1.5">
                        <span className="font-medium text-sm">{model.name}</span>
                        {model.badge && (
                          <Badge
                            variant="outline"
                            className={cn(
                              'text-[9px] px-1 py-0 h-4',
                              getBadgeVariant(model.badge)
                            )}
                          >
                            {model.badge}
                          </Badge>
                        )}
                      </div>
                      <span className="text-[10px] text-muted-foreground">
                        {model.description}
                      </span>
                    </div>
                  </div>
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </TooltipTrigger>
        <TooltipContent side="top">
          <p className="text-xs">{selectedModel.description}</p>
        </TooltipContent>
      </Tooltip>
    );
  }

  return (
    <Select value={value} onValueChange={onChange}>
      <SelectTrigger className={cn('w-full', className)}>
        <SelectValue>
          <div className="flex items-center gap-2">
            <span className={cn(getTierColor(selectedModel.tier))}>
              {selectedModel.icon}
            </span>
            <span>{selectedModel.name}</span>
          </div>
        </SelectValue>
      </SelectTrigger>
      <SelectContent className="bg-popover">
        {AVAILABLE_MODELS.map((model) => (
          <SelectItem key={model.id} value={model.id}>
            <div className="flex items-center gap-2">
              <span className={cn(getTierColor(model.tier))}>
                {model.icon}
              </span>
              <div className="flex flex-col">
                <span className="font-medium">{model.name}</span>
                <span className="text-xs text-muted-foreground">
                  {model.description}
                </span>
              </div>
            </div>
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  );
}
