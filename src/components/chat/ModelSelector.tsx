import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { Badge } from '@/components/ui/badge';
import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui/tooltip';
import { Zap, Brain, Eye } from 'lucide-react';
import { cn } from '@/lib/utils';

export interface AIModel {
  id: string;
  name: string;
  provider: 'xai';
  description: string;
  icon: React.ReactNode;
  tier: 'fast' | 'balanced' | 'quality' | 'vision';
  badge?: string;
}

// All models are now xAI Grok - powered by your premium API key
export const AVAILABLE_MODELS: AIModel[] = [
  {
    id: 'xai/grok-4-fast',
    name: 'Grok 4 Fast',
    provider: 'xai',
    description: 'Lightning fast, perfect for most tasks',
    icon: <Zap className="w-3.5 h-3.5" />,
    tier: 'fast',
    badge: 'Recommended',
  },
  {
    id: 'xai/grok-4',
    name: 'Grok 4',
    provider: 'xai',
    description: 'Maximum capability and reasoning power',
    icon: <Brain className="w-3.5 h-3.5" />,
    tier: 'quality',
  },
  {
    id: 'xai/grok-vision-preview',
    name: 'Grok Vision',
    provider: 'xai',
    description: 'Image understanding and analysis',
    icon: <Eye className="w-3.5 h-3.5" />,
    tier: 'vision',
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
      case 'vision':
        return 'text-cyan-500';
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
