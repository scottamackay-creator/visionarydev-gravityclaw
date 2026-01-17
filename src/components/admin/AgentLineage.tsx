import { useState, useEffect } from "react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { ScrollArea } from "@/components/ui/scroll-area";
import { 
  GitBranch, 
  Sparkles, 
  Brain, 
  ArrowRight,
  Crown,
  Star,
  Users
} from "lucide-react";
import { supabase } from "@/integrations/supabase/client";

interface LineageNode {
  id: string;
  name: string;
  generation: number;
  stage: string;
  parentId: string | null;
  children: LineageNode[];
  knowledgeCount: number;
  graduatedAt?: string;
}

interface AgentLineageProps {
  agentId?: string;
  onSelectAgent?: (agentId: string) => void;
}

export function AgentLineage({ agentId, onSelectAgent }: AgentLineageProps) {
  const [lineage, setLineage] = useState<LineageNode[]>([]);
  const [selectedAgent, setSelectedAgent] = useState<string | null>(agentId || null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadLineage();
  }, [agentId]);

  const loadLineage = async () => {
    setLoading(true);
    
    try {
      // Fetch all agents with evolution data
      const { data: agents } = await supabase
        .from('synthetic_agents')
        .select('*')
        .order('created_at', { ascending: true });

      // Fetch evolution data
      const { data: evolution } = await supabase
        .from('synthetic_agent_evolution')
        .select('*')
        .order('generation', { ascending: true });

      // Fetch knowledge base counts
      const { data: knowledge } = await supabase
        .from('agent_knowledge_base')
        .select('agent_lineage');

      // Build lineage tree
      const knowledgeCounts: Record<string, number> = {};
      knowledge?.forEach(k => {
        knowledgeCounts[k.agent_lineage] = (knowledgeCounts[k.agent_lineage] || 0) + 1;
      });

      const nodes: LineageNode[] = (agents || []).map(agent => {
        const evo = evolution?.find(e => e.agent_id === agent.id);
        return {
          id: agent.id,
          name: agent.name,
          generation: evo?.generation || 1,
          stage: evo?.evolution_stage || 'tester_novice',
          parentId: evo?.parent_agent_id || null,
          children: [],
          knowledgeCount: knowledgeCounts[agent.id] || 0,
          graduatedAt: evo?.moderator_graduation_at
        };
      });

      // Build tree structure
      const rootNodes: LineageNode[] = [];
      const nodeMap = new Map(nodes.map(n => [n.id, n]));

      nodes.forEach(node => {
        if (node.parentId && nodeMap.has(node.parentId)) {
          nodeMap.get(node.parentId)!.children.push(node);
        } else {
          rootNodes.push(node);
        }
      });

      setLineage(rootNodes);
    } catch (error) {
      console.error('Error loading lineage:', error);
    } finally {
      setLoading(false);
    }
  };

  const getStageIcon = (stage: string) => {
    if (stage.includes('moderator')) return Crown;
    if (stage.includes('expert')) return Star;
    if (stage.includes('advanced')) return Brain;
    return Sparkles;
  };

  const getStageColor = (stage: string) => {
    if (stage.includes('moderator')) return 'text-purple-500 bg-purple-500/10';
    if (stage.includes('expert')) return 'text-yellow-500 bg-yellow-500/10';
    if (stage.includes('advanced')) return 'text-blue-500 bg-blue-500/10';
    return 'text-green-500 bg-green-500/10';
  };

  const renderNode = (node: LineageNode, depth: number = 0) => {
    const StageIcon = getStageIcon(node.stage);
    const isSelected = selectedAgent === node.id;

    return (
      <div key={node.id} className="relative">
        {/* Connection line to parent */}
        {depth > 0 && (
          <div 
            className="absolute left-4 -top-4 w-px h-4 bg-border"
            style={{ marginLeft: (depth - 1) * 32 }}
          />
        )}

        <div
          className={`
            flex items-center gap-3 p-3 rounded-lg cursor-pointer transition-all
            ${isSelected ? 'bg-primary/10 border-primary' : 'hover:bg-muted/50'}
            border
          `}
          style={{ marginLeft: depth * 32 }}
          onClick={() => {
            setSelectedAgent(node.id);
            onSelectAgent?.(node.id);
          }}
        >
          <div className={`p-2 rounded-full ${getStageColor(node.stage)}`}>
            <StageIcon className="h-4 w-4" />
          </div>

          <div className="flex-1 min-w-0">
            <div className="flex items-center gap-2">
              <span className="font-medium truncate">{node.name}</span>
              <Badge variant="outline" className="text-xs">
                Gen {node.generation}
              </Badge>
            </div>
            <div className="flex items-center gap-2 text-xs text-muted-foreground">
              <span>{node.stage.replace(/_/g, ' ')}</span>
              {node.knowledgeCount > 0 && (
                <>
                  <span>•</span>
                  <span>{node.knowledgeCount} patterns</span>
                </>
              )}
            </div>
          </div>

          {node.children.length > 0 && (
            <div className="flex items-center text-muted-foreground">
              <Users className="h-4 w-4" />
              <span className="text-xs ml-1">{node.children.length}</span>
            </div>
          )}
        </div>

        {/* Render children */}
        {node.children.length > 0 && (
          <div className="mt-2 space-y-2">
            {node.children.map(child => renderNode(child, depth + 1))}
          </div>
        )}
      </div>
    );
  };

  if (loading) {
    return (
      <Card>
        <CardContent className="py-8 text-center text-muted-foreground">
          Loading agent lineage...
        </CardContent>
      </Card>
    );
  }

  return (
    <Card>
      <CardHeader>
        <div className="flex items-center justify-between">
          <div>
            <CardTitle className="flex items-center gap-2">
              <GitBranch className="h-5 w-5" />
              Agent Lineage Tree
            </CardTitle>
            <CardDescription>
              Evolution history and knowledge inheritance
            </CardDescription>
          </div>
          <Button variant="outline" size="sm" onClick={loadLineage}>
            Refresh
          </Button>
        </div>
      </CardHeader>
      <CardContent>
        <ScrollArea className="h-[500px] pr-4">
          <div className="space-y-2">
            {lineage.length > 0 ? (
              lineage.map(node => renderNode(node))
            ) : (
              <div className="text-center py-8 text-muted-foreground">
                No agent lineage data found
              </div>
            )}
          </div>
        </ScrollArea>

        {/* Legend */}
        <div className="mt-4 pt-4 border-t flex flex-wrap gap-4 text-xs">
          <div className="flex items-center gap-2">
            <div className="p-1 rounded bg-green-500/10">
              <Sparkles className="h-3 w-3 text-green-500" />
            </div>
            <span>Novice</span>
          </div>
          <div className="flex items-center gap-2">
            <div className="p-1 rounded bg-blue-500/10">
              <Brain className="h-3 w-3 text-blue-500" />
            </div>
            <span>Advanced</span>
          </div>
          <div className="flex items-center gap-2">
            <div className="p-1 rounded bg-yellow-500/10">
              <Star className="h-3 w-3 text-yellow-500" />
            </div>
            <span>Expert</span>
          </div>
          <div className="flex items-center gap-2">
            <div className="p-1 rounded bg-purple-500/10">
              <Crown className="h-3 w-3 text-purple-500" />
            </div>
            <span>Moderator</span>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}
