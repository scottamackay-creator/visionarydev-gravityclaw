import { Card, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Checkbox } from '@/components/ui/checkbox';
import { cn } from '@/lib/utils';
import type { SyntheticAgent } from '@/hooks/useSyntheticLab';

interface AgentCardProps {
  agent: SyntheticAgent;
  selected: boolean;
  onToggle: (agentId: string) => void;
  status?: 'idle' | 'active' | 'completed' | 'error';
  stats?: {
    actions?: number;
    findings?: number;
  };
}

const personaColors: Record<string, { bg: string; text: string; border: string }> = {
  visitor: { bg: 'bg-blue-500/10', text: 'text-blue-400', border: 'border-blue-500/30' },
  basic: { bg: 'bg-green-500/10', text: 'text-green-400', border: 'border-green-500/30' },
  power: { bg: 'bg-purple-500/10', text: 'text-purple-400', border: 'border-purple-500/30' },
  admin: { bg: 'bg-amber-500/10', text: 'text-amber-400', border: 'border-amber-500/30' },
  chaos: { bg: 'bg-red-500/10', text: 'text-red-400', border: 'border-red-500/30' },
  mobile: { bg: 'bg-cyan-500/10', text: 'text-cyan-400', border: 'border-cyan-500/30' }
};

const statusIndicators: Record<string, { color: string; pulse: boolean }> = {
  idle: { color: 'bg-muted', pulse: false },
  active: { color: 'bg-green-500', pulse: true },
  completed: { color: 'bg-blue-500', pulse: false },
  error: { color: 'bg-red-500', pulse: false }
};

export function AgentCard({ agent, selected, onToggle, status = 'idle', stats }: AgentCardProps) {
  const colors = personaColors[agent.persona] || personaColors.visitor;
  const statusStyle = statusIndicators[status];

  return (
    <Card 
      className={cn(
        "relative cursor-pointer transition-all duration-200 hover:shadow-lg",
        colors.border,
        selected && "ring-2 ring-primary shadow-primary/20"
      )}
      onClick={() => onToggle(agent.id)}
    >
      {/* Status indicator */}
      <div className="absolute top-3 right-3 flex items-center gap-2">
        <div className={cn(
          "w-2 h-2 rounded-full",
          statusStyle.color,
          statusStyle.pulse && "animate-pulse"
        )} />
        <Checkbox 
          checked={selected} 
          onCheckedChange={() => onToggle(agent.id)}
          onClick={(e) => e.stopPropagation()}
        />
      </div>

      <CardContent className="pt-4">
        {/* Avatar and name */}
        <div className="flex items-center gap-3 mb-3">
          <div className={cn(
            "w-12 h-12 rounded-full flex items-center justify-center text-2xl",
            colors.bg
          )}>
            {agent.avatar_url}
          </div>
          <div>
            <h3 className="font-semibold text-foreground">{agent.name}</h3>
            <Badge variant="outline" className={cn("text-xs", colors.text, colors.border)}>
              {agent.persona}
            </Badge>
          </div>
        </div>

        {/* Description */}
        <p className="text-sm text-muted-foreground mb-3 line-clamp-2">
          {agent.description}
        </p>

        {/* Stats (when active) */}
        {stats && (
          <div className="flex items-center gap-4 text-xs text-muted-foreground border-t border-border pt-3">
            <div>
              <span className="font-medium text-foreground">{stats.actions || 0}</span> actions
            </div>
            <div>
              <span className="font-medium text-foreground">{stats.findings || 0}</span> findings
            </div>
          </div>
        )}

        {/* Capabilities preview */}
        {!stats && (
          <div className="flex flex-wrap gap-1">
            {agent.capabilities.slice(0, 4).map(cap => (
              <Badge 
                key={cap} 
                variant="secondary" 
                className="text-xs bg-muted/50"
              >
                {cap}
              </Badge>
            ))}
            {agent.capabilities.length > 4 && (
              <Badge variant="secondary" className="text-xs bg-muted/50">
                +{agent.capabilities.length - 4}
              </Badge>
            )}
          </div>
        )}
      </CardContent>
    </Card>
  );
}
