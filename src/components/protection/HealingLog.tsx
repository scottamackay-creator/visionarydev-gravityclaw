import { motion } from 'framer-motion';
import { 
  Wrench, 
  CheckCircle, 
  XCircle, 
  Clock, 
  Play,
  Shield,
  Zap,
  Database,
  Lock,
  Activity
} from 'lucide-react';
import { cn } from '@/lib/utils';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Progress } from '@/components/ui/progress';

interface HealingAction {
  id: string;
  action_key: string;
  name: string;
  description: string;
  category: string;
  severity: string;
  min_tier: string;
  success_count: number;
  failure_count: number;
  available?: boolean;
}

interface HealingLogProps {
  actions: HealingAction[];
  onExecute?: (actionId: string) => void;
  onExecuteAll?: () => void;
  isExecuting?: boolean;
  currentTier?: string;
}

const CATEGORY_ICONS = {
  security: Lock,
  maintenance: Wrench,
  reliability: Shield,
  performance: Zap,
};

const SEVERITY_COLORS = {
  critical: 'bg-red-500/20 text-red-400 border-red-500/30',
  high: 'bg-orange-500/20 text-orange-400 border-orange-500/30',
  medium: 'bg-amber-500/20 text-amber-400 border-amber-500/30',
  low: 'bg-blue-500/20 text-blue-400 border-blue-500/30',
};

const TIER_COLORS = {
  shield: 'text-slate-400',
  guardian: 'text-blue-400',
  sentinel: 'text-amber-400',
  fortress: 'text-purple-400',
};

export function HealingLog({ 
  actions, 
  onExecute, 
  onExecuteAll,
  isExecuting = false,
  currentTier = 'shield'
}: HealingLogProps) {
  const availableActions = actions.filter(a => a.available);
  const lockedActions = actions.filter(a => !a.available);

  const getSuccessRate = (action: HealingAction) => {
    const total = action.success_count + action.failure_count;
    if (total === 0) return 100;
    return Math.round((action.success_count / total) * 100);
  };

  const CategoryIcon = (category: string) => {
    const Icon = CATEGORY_ICONS[category as keyof typeof CATEGORY_ICONS] || Wrench;
    return Icon;
  };

  return (
    <div className="space-y-6">
      {/* Execute All Button */}
      {availableActions.length > 0 && onExecuteAll && (
        <div className="flex items-center justify-between">
          <div>
            <h3 className="font-semibold">{availableActions.length} Actions Available</h3>
            <p className="text-sm text-muted-foreground">Run all healing actions for your tier</p>
          </div>
          <Button 
            onClick={onExecuteAll}
            disabled={isExecuting}
            className="gap-2"
          >
            {isExecuting ? (
              <>
                <Activity className="w-4 h-4 animate-pulse" />
                Healing...
              </>
            ) : (
              <>
                <Play className="w-4 h-4" />
                Run All
              </>
            )}
          </Button>
        </div>
      )}

      {/* Available Actions */}
      <div className="space-y-3">
        {availableActions.map((action, index) => {
          const Icon = CategoryIcon(action.category);
          const successRate = getSuccessRate(action);

          return (
            <motion.div
              key={action.id}
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: index * 0.05 }}
            >
              <Card className="bg-card/50 border-border/50">
                <CardContent className="p-4">
                  <div className="flex items-start gap-4">
                    <div className={cn(
                      'p-2 rounded-lg',
                      action.severity === 'critical' ? 'bg-red-500/20' : 'bg-primary/20'
                    )}>
                      <Icon className="w-5 h-5 text-primary" />
                    </div>

                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2 mb-1">
                        <h4 className="font-medium truncate">{action.name}</h4>
                        <Badge 
                          variant="outline" 
                          className={cn('text-xs', SEVERITY_COLORS[action.severity as keyof typeof SEVERITY_COLORS])}
                        >
                          {action.severity}
                        </Badge>
                      </div>
                      <p className="text-sm text-muted-foreground line-clamp-2">
                        {action.description}
                      </p>
                      
                      {/* Success rate */}
                      <div className="flex items-center gap-2 mt-2">
                        <Progress value={successRate} className="h-1.5 flex-1" />
                        <span className="text-xs text-muted-foreground">
                          {successRate}% success
                        </span>
                      </div>
                    </div>

                    {onExecute && (
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() => onExecute(action.id)}
                        disabled={isExecuting}
                        className="shrink-0"
                      >
                        <Play className="w-3 h-3" />
                      </Button>
                    )}
                  </div>
                </CardContent>
              </Card>
            </motion.div>
          );
        })}
      </div>

      {/* Locked Actions */}
      {lockedActions.length > 0 && (
        <div className="space-y-3">
          <h4 className="text-sm font-medium text-muted-foreground flex items-center gap-2">
            <Lock className="w-4 h-4" />
            Upgrade to unlock {lockedActions.length} more actions
          </h4>
          
          <div className="grid grid-cols-2 gap-2">
            {lockedActions.slice(0, 4).map((action) => (
              <div 
                key={action.id}
                className="p-3 rounded-lg bg-muted/30 border border-dashed border-muted-foreground/30"
              >
                <div className="flex items-center gap-2 mb-1">
                  <Lock className="w-3 h-3 text-muted-foreground" />
                  <span className="text-sm font-medium text-muted-foreground truncate">
                    {action.name}
                  </span>
                </div>
                <span className={cn('text-xs', TIER_COLORS[action.min_tier as keyof typeof TIER_COLORS])}>
                  Requires {action.min_tier}
                </span>
              </div>
            ))}
          </div>
        </div>
      )}

      {actions.length === 0 && (
        <div className="text-center py-8 text-muted-foreground">
          <Wrench className="w-12 h-12 mx-auto mb-4 opacity-50" />
          <p>No healing actions available</p>
        </div>
      )}
    </div>
  );
}
