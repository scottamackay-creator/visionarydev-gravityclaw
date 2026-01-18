import { useMemo } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Network } from 'lucide-react';

interface Collaboration {
  id: string;
  from_agent: string;
  to_agent: string;
  collaboration_type: string;
  status: string;
  created_at: string;
}

interface CollaborationGraphProps {
  collaborations: Collaboration[];
  focusAgent?: string;
}

const AGENT_COLORS: Record<string, string> = {
  commander: 'bg-yellow-500',
  alexander: 'bg-green-500',
  lumen: 'bg-cyan-500',
  suezen: 'bg-indigo-500',
  miles: 'bg-amber-500',
  hermes: 'bg-sky-500',
  echo: 'bg-violet-500',
  sage: 'bg-emerald-500',
  phoenix: 'bg-orange-500',
  jade: 'bg-pink-500',
  eggburt: 'bg-red-500',
  catalyst: 'bg-lime-500',
  tempo: 'bg-purple-500',
  gabriel: 'bg-blue-500',
  aura: 'bg-rose-500'
};

export function CollaborationGraph({ collaborations, focusAgent }: CollaborationGraphProps) {
  // Calculate collaboration statistics
  const stats = useMemo(() => {
    const connections: Record<string, Record<string, number>> = {};
    const agentActivity: Record<string, { sent: number; received: number }> = {};

    collaborations.forEach(collab => {
      // Track connections
      if (!connections[collab.from_agent]) {
        connections[collab.from_agent] = {};
      }
      connections[collab.from_agent][collab.to_agent] = 
        (connections[collab.from_agent][collab.to_agent] || 0) + 1;

      // Track activity
      if (!agentActivity[collab.from_agent]) {
        agentActivity[collab.from_agent] = { sent: 0, received: 0 };
      }
      if (!agentActivity[collab.to_agent]) {
        agentActivity[collab.to_agent] = { sent: 0, received: 0 };
      }
      agentActivity[collab.from_agent].sent++;
      agentActivity[collab.to_agent].received++;
    });

    return { connections, agentActivity };
  }, [collaborations]);

  // Get unique agents
  const agents = useMemo(() => {
    const set = new Set<string>();
    collaborations.forEach(c => {
      set.add(c.from_agent);
      set.add(c.to_agent);
    });
    return Array.from(set);
  }, [collaborations]);

  // Filter for focus agent if specified
  const filteredCollabs = focusAgent 
    ? collaborations.filter(c => c.from_agent === focusAgent || c.to_agent === focusAgent)
    : collaborations.slice(0, 20);

  // Get top collaborators
  const topCollaborators = useMemo(() => {
    return Object.entries(stats.agentActivity)
      .map(([agent, activity]) => ({
        agent,
        total: activity.sent + activity.received,
        ...activity
      }))
      .sort((a, b) => b.total - a.total)
      .slice(0, 6);
  }, [stats.agentActivity]);

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <Network className="w-5 h-5" />
          Agent Collaboration Network
          {focusAgent && (
            <Badge variant="outline" className="ml-2 capitalize">
              Focus: {focusAgent}
            </Badge>
          )}
        </CardTitle>
      </CardHeader>
      <CardContent>
        {/* Top Collaborators */}
        <div className="mb-6">
          <h4 className="text-sm font-medium mb-3">Most Active Collaborators</h4>
          <div className="flex flex-wrap gap-2">
            {topCollaborators.map(({ agent, total, sent, received }) => (
              <div 
                key={agent}
                className="flex items-center gap-2 p-2 rounded-lg border bg-muted/50"
              >
                <div className={`w-3 h-3 rounded-full ${AGENT_COLORS[agent] || 'bg-gray-500'}`} />
                <span className="font-medium capitalize">{agent}</span>
                <div className="text-xs text-muted-foreground">
                  <span className="text-green-500">↑{sent}</span>
                  {' '}
                  <span className="text-blue-500">↓{received}</span>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Connection Matrix (simplified) */}
        <div className="mb-6">
          <h4 className="text-sm font-medium mb-3">Connection Strength</h4>
          <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-2">
            {Object.entries(stats.connections).slice(0, 12).map(([from, tos]) => (
              Object.entries(tos).map(([to, count]) => (
                <div 
                  key={`${from}-${to}`}
                  className="flex items-center gap-1 p-2 rounded border text-xs"
                >
                  <div className={`w-2 h-2 rounded-full ${AGENT_COLORS[from] || 'bg-gray-500'}`} />
                  <span className="capitalize">{from.slice(0, 3)}</span>
                  <span className="text-muted-foreground">→</span>
                  <span className="capitalize">{to.slice(0, 3)}</span>
                  <Badge variant="secondary" className="ml-auto text-xs">
                    {count}
                  </Badge>
                </div>
              ))
            ))}
          </div>
        </div>

        {/* Recent Collaborations */}
        <div>
          <h4 className="text-sm font-medium mb-3">Recent Activity</h4>
          <div className="space-y-2 max-h-[200px] overflow-y-auto">
            {filteredCollabs.map((collab) => (
              <div 
                key={collab.id}
                className="flex items-center gap-2 p-2 rounded border text-sm"
              >
                <div className={`w-2 h-2 rounded-full ${AGENT_COLORS[collab.from_agent] || 'bg-gray-500'}`} />
                <span className="capitalize font-medium">{collab.from_agent}</span>
                <span className="text-muted-foreground">→</span>
                <div className={`w-2 h-2 rounded-full ${AGENT_COLORS[collab.to_agent] || 'bg-gray-500'}`} />
                <span className="capitalize font-medium">{collab.to_agent}</span>
                <Badge 
                  variant="outline" 
                  className={`ml-auto text-xs ${
                    collab.status === 'completed' 
                      ? 'border-green-500 text-green-500' 
                      : 'border-yellow-500 text-yellow-500'
                  }`}
                >
                  {collab.status}
                </Badge>
              </div>
            ))}
            {filteredCollabs.length === 0 && (
              <p className="text-muted-foreground text-center py-4">
                No collaborations recorded
              </p>
            )}
          </div>
        </div>
      </CardContent>
    </Card>
  );
}
