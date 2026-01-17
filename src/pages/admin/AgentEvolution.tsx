import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { useAuth } from "@/contexts/AuthContext";
import { useAgentEvolution, STAGE_LABELS, type EvolutionStatus, type AgentLineage } from "@/hooks/useAgentEvolution";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Separator } from "@/components/ui/separator";
import { 
  ArrowLeft, RefreshCw, Sparkles, GraduationCap, Users, 
  TrendingUp, Brain, GitBranch, Zap, Shield, Crown 
} from "lucide-react";
import { toast } from "sonner";

export default function AgentEvolution() {
  const navigate = useNavigate();
  const { isAdmin } = useAuth();
  const {
    loading,
    agents,
    stageCounts,
    fetchAllAgents,
    checkEvolutionStatus,
    triggerEvolution,
    graduateToModerator,
    getLineage,
    runEvolutionCycle,
  } = useAgentEvolution();

  const [selectedAgent, setSelectedAgent] = useState<string | null>(null);
  const [evolutionStatus, setEvolutionStatus] = useState<EvolutionStatus | null>(null);
  const [lineageData, setLineageData] = useState<AgentLineage | null>(null);
  const [showLineageDialog, setShowLineageDialog] = useState(false);

  useEffect(() => {
    if (!isAdmin) {
      navigate("/dashboard");
      return;
    }
    fetchAllAgents();
  }, [isAdmin, navigate, fetchAllAgents]);

  const handleSelectAgent = async (agentId: string) => {
    setSelectedAgent(agentId);
    const status = await checkEvolutionStatus(agentId);
    setEvolutionStatus(status);
  };

  const handleViewLineage = async (agentId: string) => {
    const lineage = await getLineage(agentId);
    setLineageData(lineage);
    setShowLineageDialog(true);
  };

  const handleEvolve = async (agentId: string, force = false) => {
    await triggerEvolution(agentId, force);
    if (selectedAgent === agentId) {
      const status = await checkEvolutionStatus(agentId);
      setEvolutionStatus(status);
    }
  };

  const handleGraduate = async (agentId: string) => {
    await graduateToModerator(agentId);
    if (selectedAgent === agentId) {
      const status = await checkEvolutionStatus(agentId);
      setEvolutionStatus(status);
    }
  };

  const totalModerators = (stageCounts.moderator_active || 0) + 
                          (stageCounts.moderator_senior || 0) + 
                          (stageCounts.guardian_elite || 0);

  return (
    <div className="min-h-screen bg-background p-6">
      <div className="max-w-7xl mx-auto space-y-6">
        {/* Header */}
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-4">
            <Button variant="ghost" size="icon" onClick={() => navigate("/admin")}>
              <ArrowLeft className="h-5 w-5" />
            </Button>
            <div>
              <h1 className="text-3xl font-bold flex items-center gap-2">
                <Sparkles className="h-8 w-8 text-primary" />
                Agent Evolution Lab
              </h1>
              <p className="text-muted-foreground">
                Self-evolving testing agents with knowledge transfer and moderator graduation
              </p>
            </div>
          </div>
          <div className="flex gap-2">
            <Button variant="outline" onClick={fetchAllAgents} disabled={loading}>
              <RefreshCw className={`h-4 w-4 mr-2 ${loading ? "animate-spin" : ""}`} />
              Refresh
            </Button>
            <Button onClick={runEvolutionCycle} disabled={loading}>
              <Zap className="h-4 w-4 mr-2" />
              Run Evolution Cycle
            </Button>
          </div>
        </div>

        {/* Stage Overview */}
        <div className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-7 gap-4">
          {Object.entries(STAGE_LABELS).map(([stage, { label, color, icon }]) => (
            <Card key={stage} className="text-center">
              <CardContent className="pt-4">
                <div className="text-3xl mb-2">{icon}</div>
                <div className="text-2xl font-bold">{stageCounts[stage] || 0}</div>
                <div className="text-xs text-muted-foreground">{label}</div>
              </CardContent>
            </Card>
          ))}
        </div>

        {/* Stats Cards */}
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
          <Card>
            <CardHeader className="pb-2">
              <CardTitle className="text-sm flex items-center gap-2">
                <Users className="h-4 w-4" />
                Total Agents
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-3xl font-bold">{agents.length}</div>
            </CardContent>
          </Card>
          <Card>
            <CardHeader className="pb-2">
              <CardTitle className="text-sm flex items-center gap-2">
                <Shield className="h-4 w-4" />
                Active Moderators
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-3xl font-bold text-green-500">{totalModerators}</div>
            </CardContent>
          </Card>
          <Card>
            <CardHeader className="pb-2">
              <CardTitle className="text-sm flex items-center gap-2">
                <GraduationCap className="h-4 w-4" />
                Candidates
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-3xl font-bold text-amber-500">{stageCounts.moderator_candidate || 0}</div>
            </CardContent>
          </Card>
          <Card>
            <CardHeader className="pb-2">
              <CardTitle className="text-sm flex items-center gap-2">
                <Crown className="h-4 w-4" />
                Guardians Elite
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-3xl font-bold text-purple-500">{stageCounts.guardian_elite || 0}</div>
            </CardContent>
          </Card>
        </div>

        <Tabs defaultValue="agents" className="space-y-4">
          <TabsList>
            <TabsTrigger value="agents">All Agents</TabsTrigger>
            <TabsTrigger value="evolution">Evolution Details</TabsTrigger>
            <TabsTrigger value="moderators">Moderators</TabsTrigger>
          </TabsList>

          <TabsContent value="agents" className="space-y-4">
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {agents.map((agent) => {
                const stageInfo = STAGE_LABELS[agent.evolution?.evolution_stage || "tester_novice"];
                const isSelected = selectedAgent === agent.id;

                return (
                  <Card 
                    key={agent.id} 
                    className={`cursor-pointer transition-all hover:shadow-lg ${isSelected ? "ring-2 ring-primary" : ""}`}
                    onClick={() => handleSelectAgent(agent.id)}
                  >
                    <CardHeader className="pb-2">
                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-2">
                          <span className="text-2xl">{agent.avatar_emoji}</span>
                          <div>
                            <CardTitle className="text-lg">{agent.name}</CardTitle>
                            <CardDescription className="text-xs">{agent.persona}</CardDescription>
                          </div>
                        </div>
                        <Badge className={stageInfo?.color || "bg-gray-500"}>
                          {stageInfo?.icon} {stageInfo?.label || "Unknown"}
                        </Badge>
                      </div>
                    </CardHeader>
                    <CardContent>
                      {agent.evolution && (
                        <div className="space-y-2">
                          <div className="flex justify-between text-sm">
                            <span className="text-muted-foreground">Generation</span>
                            <span className="font-medium">{agent.evolution.generation}</span>
                          </div>
                          <div className="flex justify-between text-sm">
                            <span className="text-muted-foreground">Tests</span>
                            <span className="font-medium">{agent.evolution.tests_completed}</span>
                          </div>
                          <div className="flex justify-between text-sm">
                            <span className="text-muted-foreground">Accuracy</span>
                            <span className="font-medium">{Math.round(agent.evolution.accuracy_score * 100)}%</span>
                          </div>
                          <Progress 
                            value={agent.evolution.knowledge_score * 100} 
                            className="h-2 mt-2" 
                          />
                          <div className="text-xs text-muted-foreground text-right">
                            Knowledge: {Math.round(agent.evolution.knowledge_score * 100)}%
                          </div>
                        </div>
                      )}
                      <div className="flex gap-2 mt-4">
                        <Button 
                          size="sm" 
                          variant="outline" 
                          className="flex-1"
                          onClick={(e) => {
                            e.stopPropagation();
                            handleViewLineage(agent.id);
                          }}
                        >
                          <GitBranch className="h-3 w-3 mr-1" />
                          Lineage
                        </Button>
                        {agent.evolution?.evolution_stage === "moderator_candidate" && (
                          <Button 
                            size="sm" 
                            className="flex-1"
                            onClick={(e) => {
                              e.stopPropagation();
                              handleGraduate(agent.id);
                            }}
                          >
                            <GraduationCap className="h-3 w-3 mr-1" />
                            Graduate
                          </Button>
                        )}
                      </div>
                    </CardContent>
                  </Card>
                );
              })}
            </div>
          </TabsContent>

          <TabsContent value="evolution" className="space-y-4">
            {evolutionStatus ? (
              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <Brain className="h-5 w-5" />
                    Evolution Status: {evolutionStatus.agent_id}
                  </CardTitle>
                  <CardDescription>
                    {STAGE_LABELS[evolutionStatus.current_stage]?.label} → {evolutionStatus.next_stage ? STAGE_LABELS[evolutionStatus.next_stage]?.label : "Max Stage"}
                  </CardDescription>
                </CardHeader>
                <CardContent className="space-y-6">
                  <div className="flex items-center gap-4">
                    <div className="flex-1">
                      <div className="flex justify-between mb-2">
                        <span className="text-sm font-medium">Evolution Readiness</span>
                        <span className="text-sm">{Math.round(evolutionStatus.readiness_score * 100)}%</span>
                      </div>
                      <Progress value={evolutionStatus.readiness_score * 100} className="h-3" />
                    </div>
                    <Button 
                      disabled={!evolutionStatus.ready_to_evolve || loading}
                      onClick={() => handleEvolve(evolutionStatus.agent_id)}
                    >
                      <TrendingUp className="h-4 w-4 mr-2" />
                      Evolve Now
                    </Button>
                  </div>

                  <Separator />

                  <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                    {Object.entries(evolutionStatus.progress).map(([key, value]) => (
                      <Card key={key}>
                        <CardContent className="pt-4">
                          <div className="text-xs text-muted-foreground capitalize mb-1">
                            {key.replace(/_/g, " ")}
                          </div>
                          <div className="flex items-baseline gap-1">
                            <span className="text-2xl font-bold">
                              {typeof value.current === "number" && value.current < 1 
                                ? Math.round(value.current * 100) + "%" 
                                : value.current}
                            </span>
                            <span className="text-sm text-muted-foreground">
                              / {typeof value.required === "number" && value.required < 1 
                                ? Math.round(value.required * 100) + "%" 
                                : value.required}
                            </span>
                          </div>
                          <Badge variant={value.met ? "default" : "secondary"} className="mt-2">
                            {value.met ? "✓ Met" : "In Progress"}
                          </Badge>
                        </CardContent>
                      </Card>
                    ))}
                  </div>

                  <Separator />

                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <h4 className="font-medium mb-2">Specializations</h4>
                      <div className="flex flex-wrap gap-2">
                        {evolutionStatus.metrics.specializations.length > 0 ? (
                          evolutionStatus.metrics.specializations.map((spec) => (
                            <Badge key={spec} variant="outline">{spec}</Badge>
                          ))
                        ) : (
                          <span className="text-sm text-muted-foreground">None yet</span>
                        )}
                      </div>
                    </div>
                    <div>
                      <h4 className="font-medium mb-2">Evolution Goals</h4>
                      <pre className="text-xs bg-muted p-2 rounded overflow-auto max-h-32">
                        {JSON.stringify(evolutionStatus.evolution_goals, null, 2)}
                      </pre>
                    </div>
                  </div>
                </CardContent>
              </Card>
            ) : (
              <Card>
                <CardContent className="py-12 text-center text-muted-foreground">
                  Select an agent from the "All Agents" tab to view evolution details
                </CardContent>
              </Card>
            )}
          </TabsContent>

          <TabsContent value="moderators" className="space-y-4">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {agents
                .filter((a) => 
                  ["moderator_active", "moderator_senior", "guardian_elite"].includes(
                    a.evolution?.evolution_stage || ""
                  )
                )
                .map((agent) => {
                  const stageInfo = STAGE_LABELS[agent.evolution?.evolution_stage || ""];
                  return (
                    <Card key={agent.id}>
                      <CardHeader>
                        <div className="flex items-center gap-3">
                          <span className="text-4xl">{agent.avatar_emoji}</span>
                          <div>
                            <CardTitle>{agent.name}</CardTitle>
                            <CardDescription>{agent.persona}</CardDescription>
                          </div>
                          <Badge className={`ml-auto ${stageInfo?.color}`}>
                            {stageInfo?.icon} {stageInfo?.label}
                          </Badge>
                        </div>
                      </CardHeader>
                      <CardContent>
                        <div className="grid grid-cols-3 gap-4 text-center">
                          <div>
                            <div className="text-2xl font-bold">{agent.evolution?.tests_completed || 0}</div>
                            <div className="text-xs text-muted-foreground">Total Tests</div>
                          </div>
                          <div>
                            <div className="text-2xl font-bold">{agent.evolution?.bugs_confirmed || 0}</div>
                            <div className="text-xs text-muted-foreground">Bugs Found</div>
                          </div>
                          <div>
                            <div className="text-2xl font-bold">{Math.round((agent.evolution?.accuracy_score || 0) * 100)}%</div>
                            <div className="text-xs text-muted-foreground">Accuracy</div>
                          </div>
                        </div>
                        {agent.evolution?.moderator_graduation_at && (
                          <div className="mt-4 text-sm text-muted-foreground text-center">
                            Graduated: {new Date(agent.evolution.moderator_graduation_at).toLocaleDateString()}
                          </div>
                        )}
                      </CardContent>
                    </Card>
                  );
                })}
              {totalModerators === 0 && (
                <Card className="col-span-2">
                  <CardContent className="py-12 text-center text-muted-foreground">
                    No moderators yet. Agents must evolve through all tester stages first.
                  </CardContent>
                </Card>
              )}
            </div>
          </TabsContent>
        </Tabs>

        {/* Lineage Dialog */}
        <Dialog open={showLineageDialog} onOpenChange={setShowLineageDialog}>
          <DialogContent className="max-w-2xl">
            <DialogHeader>
              <DialogTitle className="flex items-center gap-2">
                <GitBranch className="h-5 w-5" />
                Agent Lineage
              </DialogTitle>
              <DialogDescription>
                Evolution history and knowledge inheritance
              </DialogDescription>
            </DialogHeader>
            {lineageData && (
              <ScrollArea className="max-h-[60vh]">
                <div className="space-y-4">
                  <div className="flex gap-4">
                    <Card className="flex-1">
                      <CardContent className="pt-4 text-center">
                        <div className="text-2xl font-bold">{lineageData.total_generations}</div>
                        <div className="text-xs text-muted-foreground">Generations</div>
                      </CardContent>
                    </Card>
                    <Card className="flex-1">
                      <CardContent className="pt-4 text-center">
                        <div className="text-2xl font-bold">{lineageData.knowledge.total}</div>
                        <div className="text-xs text-muted-foreground">Knowledge Items</div>
                      </CardContent>
                    </Card>
                    <Card className="flex-1">
                      <CardContent className="pt-4 text-center">
                        <div className="text-2xl font-bold text-green-500">{lineageData.knowledge.promoted}</div>
                        <div className="text-xs text-muted-foreground">Promoted</div>
                      </CardContent>
                    </Card>
                  </div>

                  <Separator />

                  <div>
                    <h4 className="font-medium mb-3">Evolution Timeline</h4>
                    <div className="space-y-3">
                      {lineageData.agents.map((agent, idx) => {
                        const stageInfo = STAGE_LABELS[agent.evolution_stage];
                        return (
                          <div key={agent.agent_id} className="flex items-center gap-3">
                            <div className="w-8 h-8 rounded-full bg-primary/10 flex items-center justify-center text-sm font-bold">
                              {agent.generation}
                            </div>
                            <div className="flex-1">
                              <div className="font-medium">{agent.agent_id}</div>
                              <div className="text-sm text-muted-foreground">
                                {stageInfo?.label} • {agent.tests_completed} tests
                              </div>
                            </div>
                            <Badge variant="outline">{stageInfo?.icon}</Badge>
                          </div>
                        );
                      })}
                    </div>
                  </div>

                  {lineageData.graduations.length > 0 && (
                    <>
                      <Separator />
                      <div>
                        <h4 className="font-medium mb-3">Graduation History</h4>
                        <div className="space-y-2">
                          {lineageData.graduations.map((grad, idx) => (
                            <div key={idx} className="text-sm flex items-center gap-2">
                              <GraduationCap className="h-4 w-4 text-amber-500" />
                              <span>{grad.agent_id}</span>
                              <span className="text-muted-foreground">
                                {STAGE_LABELS[grad.from_stage]?.label} → {STAGE_LABELS[grad.to_stage]?.label}
                              </span>
                              <span className="text-xs text-muted-foreground ml-auto">
                                {new Date(grad.created_at).toLocaleDateString()}
                              </span>
                            </div>
                          ))}
                        </div>
                      </div>
                    </>
                  )}
                </div>
              </ScrollArea>
            )}
          </DialogContent>
        </Dialog>
      </div>
    </div>
  );
}
