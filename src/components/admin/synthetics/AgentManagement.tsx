import { useState, useEffect } from "react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Switch } from "@/components/ui/switch";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Slider } from "@/components/ui/slider";
import { 
  Dialog, 
  DialogContent, 
  DialogDescription, 
  DialogHeader, 
  DialogTitle,
  DialogFooter 
} from "@/components/ui/dialog";
import { 
  Bot, 
  Settings, 
  Activity, 
  Bug, 
  TrendingUp,
  AlertTriangle,
  Zap,
  Eye,
  Smartphone,
  Shield,
  Users
} from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";

interface AgentMetrics {
  agent_id: string;
  tests_run: number;
  bugs_found: number;
  false_positives: number;
  avg_test_duration_ms?: number;
}

interface Agent {
  id: string;
  name: string;
  persona: string;
  capabilities: string[];
  behavior_config: Record<string, number | boolean>;
  is_active: boolean;
}

interface AgentManagementProps {
  metrics?: AgentMetrics[];
}

const agentIcons: Record<string, React.ReactNode> = {
  visitor_bot: <Eye className="w-5 h-5" />,
  chaos_gremlin: <Zap className="w-5 h-5" />,
  mobile_bot: <Smartphone className="w-5 h-5" />,
  power_user_bot: <Users className="w-5 h-5" />,
  admin_bot: <Shield className="w-5 h-5" />
};

const agentColors: Record<string, string> = {
  visitor_bot: 'text-blue-500',
  chaos_gremlin: 'text-red-500',
  mobile_bot: 'text-green-500',
  power_user_bot: 'text-purple-500',
  admin_bot: 'text-orange-500'
};

export function AgentManagement({ metrics: externalMetrics }: AgentManagementProps = {}) {
  const [agents, setAgents] = useState<Agent[]>([]);
  const [loading, setLoading] = useState(true);
  const [editingAgent, setEditingAgent] = useState<Agent | null>(null);
  const [editedBehavior, setEditedBehavior] = useState<Record<string, number | boolean>>({});
  const [localMetrics, setLocalMetrics] = useState<AgentMetrics[]>([]);
  
  const metrics = externalMetrics || localMetrics;

  useEffect(() => {
    loadAgents();
    if (!externalMetrics) {
      loadMetrics();
    }
  }, [externalMetrics]);

  const loadMetrics = async () => {
    const { data } = await supabase
      .from('synthetic_agent_metrics')
      .select('*')
      .order('period_start', { ascending: false })
      .limit(10);
    if (data) setLocalMetrics(data as any);
  };

  const loadAgents = async () => {
    try {
      const { data, error } = await supabase
        .from('synthetic_agents')
        .select('*')
        .order('name');

      if (error) throw error;

      const typedAgents: Agent[] = (data || []).map(agent => ({
        id: agent.id,
        name: agent.name,
        persona: agent.persona,
        capabilities: Array.isArray(agent.capabilities) ? agent.capabilities : [],
        behavior_config: typeof agent.behavior_config === 'object' && agent.behavior_config !== null 
          ? agent.behavior_config as Record<string, number | boolean>
          : {},
        is_active: agent.is_active ?? true
      }));

      setAgents(typedAgents);
    } catch (err) {
      console.error('Failed to load agents:', err);
      toast.error('Failed to load agents');
    } finally {
      setLoading(false);
    }
  };

  const handleToggleAgent = async (agentId: string, isActive: boolean) => {
    try {
      const { error } = await supabase
        .from('synthetic_agents')
        .update({ is_active: isActive })
        .eq('id', agentId);

      if (error) throw error;
      
      setAgents(prev => 
        prev.map(a => a.id === agentId ? { ...a, is_active: isActive } : a)
      );
      toast.success(`Agent ${isActive ? 'enabled' : 'disabled'}`);
    } catch (err) {
      console.error('Failed to toggle agent:', err);
      toast.error('Failed to update agent');
    }
  };

  const handleEditAgent = (agent: Agent) => {
    setEditingAgent(agent);
    setEditedBehavior({ ...agent.behavior_config });
  };

  const handleSaveBehavior = async () => {
    if (!editingAgent) return;

    try {
      const { error } = await supabase
        .from('synthetic_agents')
        .update({ behavior_config: editedBehavior })
        .eq('id', editingAgent.id);

      if (error) throw error;
      
      setAgents(prev => 
        prev.map(a => a.id === editingAgent.id 
          ? { ...a, behavior_config: editedBehavior } 
          : a
        )
      );
      setEditingAgent(null);
      toast.success('Agent behavior updated');
    } catch (err) {
      console.error('Failed to update agent behavior:', err);
      toast.error('Failed to update agent');
    }
  };

  const getMetricsForAgent = (agentId: string) => {
    return metrics.find(m => m.agent_id === agentId);
  };

  if (loading) {
    return (
      <Card>
        <CardContent className="flex items-center justify-center h-64">
          <Bot className="w-6 h-6 animate-pulse" />
        </CardContent>
      </Card>
    );
  }

  return (
    <>
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Bot className="w-5 h-5" />
            Synthetic Agents
          </CardTitle>
          <CardDescription>
            Manage AI testing agents, their behaviors, and view performance metrics
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          {agents.map((agent) => {
            const agentMetrics = getMetricsForAgent(agent.id);
            
            return (
              <div
                key={agent.id}
                className={`p-4 rounded-lg border bg-card ${
                  agent.is_active ? '' : 'opacity-60'
                }`}
              >
                <div className="flex items-start justify-between">
                  <div className="flex items-start gap-3">
                    <div className={`p-2 rounded-lg bg-muted ${agentColors[agent.id] || 'text-foreground'}`}>
                      {agentIcons[agent.id] || <Bot className="w-5 h-5" />}
                    </div>
                    <div>
                      <h3 className="font-semibold flex items-center gap-2">
                        {agent.name}
                        {!agent.is_active && (
                          <Badge variant="secondary">Disabled</Badge>
                        )}
                      </h3>
                      <p className="text-sm text-muted-foreground">{agent.persona}</p>
                      <div className="flex flex-wrap gap-1 mt-2">
                        {agent.capabilities.map((cap, i) => (
                          <Badge key={i} variant="outline" className="text-xs">
                            {cap}
                          </Badge>
                        ))}
                      </div>
                    </div>
                  </div>

                  <div className="flex items-center gap-4">
                    {/* Metrics */}
                    {agentMetrics && (
                      <div className="flex items-center gap-4 text-sm">
                        <div className="flex items-center gap-1">
                          <Activity className="w-4 h-4 text-muted-foreground" />
                          <span>{agentMetrics.tests_run}</span>
                        </div>
                        <div className="flex items-center gap-1">
                          <Bug className="w-4 h-4 text-destructive" />
                          <span>{agentMetrics.bugs_found}</span>
                        </div>
                        {agentMetrics.false_positives > 0 && (
                          <div className="flex items-center gap-1 text-yellow-500">
                            <AlertTriangle className="w-4 h-4" />
                            <span>{agentMetrics.false_positives}</span>
                          </div>
                        )}
                      </div>
                    )}

                    {/* Actions */}
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => handleEditAgent(agent)}
                    >
                      <Settings className="w-4 h-4" />
                    </Button>
                    <Switch
                      checked={agent.is_active}
                      onCheckedChange={(checked) => handleToggleAgent(agent.id, checked)}
                    />
                  </div>
                </div>

                {/* Behavior preview */}
                {Object.keys(agent.behavior_config).length > 0 && (
                  <div className="mt-3 pt-3 border-t flex flex-wrap gap-3">
                    {Object.entries(agent.behavior_config).map(([key, value]) => (
                      <div key={key} className="text-xs">
                        <span className="text-muted-foreground">{key}:</span>{' '}
                        <span className="font-mono">
                          {typeof value === 'boolean' ? (value ? 'on' : 'off') : value}
                        </span>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            );
          })}
        </CardContent>
      </Card>

      {/* Edit Dialog */}
      <Dialog open={!!editingAgent} onOpenChange={() => setEditingAgent(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              {editingAgent && agentIcons[editingAgent.id]}
              Configure {editingAgent?.name}
            </DialogTitle>
            <DialogDescription>
              Adjust agent behavior parameters
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-4 py-4">
            {editingAgent && Object.entries(editingAgent.behavior_config).map(([key, defaultValue]) => (
              <div key={key} className="space-y-2">
                <Label className="capitalize">
                  {key.replace(/_/g, ' ')}
                </Label>
                {typeof defaultValue === 'boolean' ? (
                  <div className="flex items-center gap-2">
                    <Switch
                      checked={editedBehavior[key] as boolean ?? defaultValue}
                      onCheckedChange={(checked) => 
                        setEditedBehavior(prev => ({ ...prev, [key]: checked }))
                      }
                    />
                    <span className="text-sm text-muted-foreground">
                      {(editedBehavior[key] as boolean ?? defaultValue) ? 'Enabled' : 'Disabled'}
                    </span>
                  </div>
                ) : typeof defaultValue === 'number' ? (
                  <div className="space-y-2">
                    <Slider
                      value={[editedBehavior[key] as number ?? defaultValue]}
                      min={0}
                      max={key.includes('patience') ? 100 : 
                           key.includes('delay') ? 5000 : 
                           key.includes('level') ? 10 : 100}
                      step={key.includes('delay') ? 100 : 1}
                      onValueChange={([value]) => 
                        setEditedBehavior(prev => ({ ...prev, [key]: value }))
                      }
                    />
                    <div className="flex justify-between text-xs text-muted-foreground">
                      <span>Current: {editedBehavior[key] as number ?? defaultValue}</span>
                      <span>Default: {defaultValue}</span>
                    </div>
                  </div>
                ) : (
                  <Input
                    value={String(editedBehavior[key] ?? defaultValue)}
                    onChange={(e) => 
                      setEditedBehavior(prev => ({ ...prev, [key]: Number(e.target.value) || 0 }))
                    }
                  />
                )}
              </div>
            ))}
          </div>

          <DialogFooter>
            <Button variant="outline" onClick={() => setEditingAgent(null)}>
              Cancel
            </Button>
            <Button onClick={handleSaveBehavior}>
              Save Changes
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
}