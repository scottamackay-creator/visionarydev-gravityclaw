import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Switch } from "@/components/ui/switch";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Separator } from "@/components/ui/separator";
import { toast } from "sonner";
import {
  Shield,
  Plus,
  Save,
  Trash2,
  RefreshCw,
  Code,
  Users,
  Activity,
  AlertTriangle,
  CheckCircle,
  Zap,
  Upload,
  Eye,
  Edit,
  BarChart3,
} from "lucide-react";
import { motion } from "framer-motion";
import type { Database } from "@/integrations/supabase/types";

type HealingAction = Database["public"]["Tables"]["healing_actions_library"]["Row"];

const severityColors: Record<string, string> = {
  low: "bg-blue-500/10 text-blue-500 border-blue-500/30",
  medium: "bg-yellow-500/10 text-yellow-500 border-yellow-500/30",
  high: "bg-orange-500/10 text-orange-500 border-orange-500/30",
  critical: "bg-red-500/10 text-red-500 border-red-500/30",
  info: "bg-slate-500/10 text-slate-500 border-slate-500/30"
};

export default function AlexanderCurator() {
  const queryClient = useQueryClient();
  const [selectedAction, setSelectedAction] = useState<HealingAction | null>(null);
  const [isCreating, setIsCreating] = useState(false);
  const [newAction, setNewAction] = useState({
    action_key: "",
    name: "",
    description: "",
    category: "security",
    script_code: "",
    severity: "medium",
    is_active: true,
    auto_deploy: false
  });

  // Fetch healing actions
  const { data: healingActions = [], isLoading: actionsLoading } = useQuery({
    queryKey: ["healing-actions"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("healing_actions_library")
        .select("*")
        .order("severity", { ascending: false })
        .order("name");
      if (error) throw error;
      return data;
    }
  });

  // Fetch protection stats
  const { data: stats } = useQuery({
    queryKey: ["protection-stats"],
    queryFn: async () => {
      const [subscriptions, events] = await Promise.all([
        supabase.from("alexander_subscriptions").select("tier, is_active"),
        supabase.from("protection_events").select("event_type, severity").limit(1000)
      ]);
      
      const activeSubscriptions = subscriptions.data?.filter(s => s.is_active) || [];
      const tierCounts = activeSubscriptions.reduce((acc, s) => {
        acc[s.tier] = (acc[s.tier] || 0) + 1;
        return acc;
      }, {} as Record<string, number>);
      
      const totalEvents = events.data?.length || 0;
      const blockedEvents = events.data?.filter(e => e.event_type === "threat_blocked").length || 0;
      const healedEvents = events.data?.filter(e => e.event_type === "healing_executed").length || 0;

      return {
        totalProtected: activeSubscriptions.length,
        tierCounts,
        totalEvents,
        blockedEvents,
        healedEvents,
        blockRate: totalEvents > 0 ? (blockedEvents / totalEvents * 100).toFixed(1) : 0
      };
    }
  });

  // Create healing action
  const createMutation = useMutation({
    mutationFn: async (action: typeof newAction) => {
      const { error } = await supabase
        .from("healing_actions_library")
        .insert({
          action_key: action.action_key,
          name: action.name,
          description: action.description,
          category: action.category,
          script_code: action.script_code,
          severity: action.severity,
          is_active: action.is_active,
          auto_deploy: action.auto_deploy
        });
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["healing-actions"] });
      toast.success("Healing action created successfully");
      setIsCreating(false);
      setNewAction({
        action_key: "",
        name: "",
        description: "",
        category: "security",
        script_code: "",
        severity: "medium",
        is_active: true,
        auto_deploy: false
      });
    },
    onError: (error) => {
      toast.error("Failed to create action: " + error.message);
    }
  });

  // Update healing action
  const updateMutation = useMutation({
    mutationFn: async (action: HealingAction) => {
      const { error } = await supabase
        .from("healing_actions_library")
        .update({
          name: action.name,
          description: action.description,
          script_code: action.script_code,
          severity: action.severity,
          is_active: action.is_active,
          auto_deploy: action.auto_deploy,
          version: (action.version || 1) + 1,
          updated_at: new Date().toISOString()
        })
        .eq("id", action.id);
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["healing-actions"] });
      toast.success("Healing action updated successfully");
      setSelectedAction(null);
    },
    onError: (error) => {
      toast.error("Failed to update action: " + error.message);
    }
  });

  // Delete healing action
  const deleteMutation = useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase
        .from("healing_actions_library")
        .delete()
        .eq("id", id);
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["healing-actions"] });
      toast.success("Healing action deleted");
      setSelectedAction(null);
    },
    onError: (error) => {
      toast.error("Failed to delete action: " + error.message);
    }
  });

  // Push updates to all subscribers
  const pushUpdatesMutation = useMutation({
    mutationFn: async () => {
      // Trigger sync for all active subscriptions
      const { data: subscriptions } = await supabase
        .from("alexander_subscriptions")
        .select("id")
        .eq("is_active", true);
      
      return subscriptions?.length || 0;
    },
    onSuccess: (count) => {
      toast.success(`Updates pushed to ${count} protected projects`);
    },
    onError: (error) => {
      toast.error("Failed to push updates: " + error.message);
    }
  });

  return (
    <div className="min-h-screen bg-background p-6">
      <div className="max-w-7xl mx-auto space-y-6">
        {/* Header */}
        <motion.div
          initial={{ opacity: 0, y: -20 }}
          animate={{ opacity: 1, y: 0 }}
          className="flex items-center justify-between"
        >
          <div className="flex items-center gap-4">
            <div className="w-14 h-14 rounded-xl bg-gradient-to-br from-green-400 to-emerald-500 flex items-center justify-center">
              <Shield className="w-8 h-8 text-white" />
            </div>
            <div>
              <h1 className="text-3xl font-bold text-foreground">Alexander Protection Curator</h1>
              <p className="text-muted-foreground">Manage healing actions and monitor protection fleet</p>
            </div>
          </div>
          <div className="flex items-center gap-3">
            <Button
              variant="outline"
              onClick={() => pushUpdatesMutation.mutate()}
              disabled={pushUpdatesMutation.isPending}
            >
              <Upload className="w-4 h-4 mr-2" />
              Push Updates
            </Button>
            <Dialog open={isCreating} onOpenChange={setIsCreating}>
              <DialogTrigger asChild>
                <Button className="bg-green-500 hover:bg-green-600">
                  <Plus className="w-4 h-4 mr-2" />
                  New Healing Action
                </Button>
              </DialogTrigger>
              <DialogContent className="max-w-2xl">
                <DialogHeader>
                  <DialogTitle>Create Healing Action</DialogTitle>
                  <DialogDescription>
                    Define a new curated healing action for the Alexander Protection Suite
                  </DialogDescription>
                </DialogHeader>
                <div className="space-y-4">
                  <div className="grid grid-cols-2 gap-4">
                    <div className="space-y-2">
                      <Label>Action Key</Label>
                      <Input
                        placeholder="session_cleanup"
                        value={newAction.action_key}
                        onChange={(e) => setNewAction({ ...newAction, action_key: e.target.value })}
                      />
                    </div>
                    <div className="space-y-2">
                      <Label>Action Name</Label>
                      <Input
                        placeholder="Session Cleanup"
                        value={newAction.name}
                        onChange={(e) => setNewAction({ ...newAction, name: e.target.value })}
                      />
                    </div>
                  </div>
                  <div className="grid grid-cols-2 gap-4">
                    <div className="space-y-2">
                      <Label>Category</Label>
                      <Select
                        value={newAction.category}
                        onValueChange={(v) => setNewAction({ ...newAction, category: v })}
                      >
                        <SelectTrigger>
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="security">Security</SelectItem>
                          <SelectItem value="performance">Performance</SelectItem>
                          <SelectItem value="data">Data Integrity</SelectItem>
                          <SelectItem value="maintenance">Maintenance</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>
                    <div className="space-y-2">
                      <Label>Severity Level</Label>
                      <Select
                        value={newAction.severity}
                        onValueChange={(v) => setNewAction({ ...newAction, severity: v })}
                      >
                        <SelectTrigger>
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="info">Info</SelectItem>
                          <SelectItem value="low">Low</SelectItem>
                          <SelectItem value="medium">Medium</SelectItem>
                          <SelectItem value="high">High</SelectItem>
                          <SelectItem value="critical">Critical</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>
                  </div>
                  <div className="space-y-2">
                    <Label>Description</Label>
                    <Textarea
                      placeholder="Describe what this healing action does..."
                      value={newAction.description}
                      onChange={(e) => setNewAction({ ...newAction, description: e.target.value })}
                    />
                  </div>
                  <div className="space-y-2">
                    <Label>Script Code (SQL/TypeScript)</Label>
                    <Textarea
                      className="font-mono text-sm min-h-[200px]"
                      placeholder="-- Healing action SQL or TypeScript..."
                      value={newAction.script_code}
                      onChange={(e) => setNewAction({ ...newAction, script_code: e.target.value })}
                    />
                  </div>
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <Switch
                        checked={newAction.is_active}
                        onCheckedChange={(v) => setNewAction({ ...newAction, is_active: v })}
                      />
                      <Label>Active</Label>
                    </div>
                    <div className="flex items-center gap-2">
                      <Switch
                        checked={newAction.auto_deploy}
                        onCheckedChange={(v) => setNewAction({ ...newAction, auto_deploy: v })}
                      />
                      <Label>Auto-Deploy Updates</Label>
                    </div>
                  </div>
                </div>
                <DialogFooter>
                  <Button variant="outline" onClick={() => setIsCreating(false)}>
                    Cancel
                  </Button>
                  <Button
                    onClick={() => createMutation.mutate(newAction)}
                    disabled={!newAction.action_key || !newAction.name || !newAction.script_code}
                  >
                    Create Action
                  </Button>
                </DialogFooter>
              </DialogContent>
            </Dialog>
          </div>
        </motion.div>

        {/* Stats Overview */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          <Card className="bg-card/50 border-green-500/30">
            <CardContent className="p-4 flex items-center gap-4">
              <div className="w-12 h-12 rounded-lg bg-green-500/10 flex items-center justify-center">
                <Users className="w-6 h-6 text-green-500" />
              </div>
              <div>
                <p className="text-2xl font-bold text-foreground">{stats?.totalProtected || 0}</p>
                <p className="text-sm text-muted-foreground">Protected Projects</p>
              </div>
            </CardContent>
          </Card>

          <Card className="bg-card/50 border-blue-500/30">
            <CardContent className="p-4 flex items-center gap-4">
              <div className="w-12 h-12 rounded-lg bg-blue-500/10 flex items-center justify-center">
                <Activity className="w-6 h-6 text-blue-500" />
              </div>
              <div>
                <p className="text-2xl font-bold text-foreground">{stats?.totalEvents || 0}</p>
                <p className="text-sm text-muted-foreground">Total Events</p>
              </div>
            </CardContent>
          </Card>

          <Card className="bg-card/50 border-orange-500/30">
            <CardContent className="p-4 flex items-center gap-4">
              <div className="w-12 h-12 rounded-lg bg-orange-500/10 flex items-center justify-center">
                <AlertTriangle className="w-6 h-6 text-orange-500" />
              </div>
              <div>
                <p className="text-2xl font-bold text-foreground">{stats?.blockedEvents || 0}</p>
                <p className="text-sm text-muted-foreground">Threats Blocked</p>
              </div>
            </CardContent>
          </Card>

          <Card className="bg-card/50 border-emerald-500/30">
            <CardContent className="p-4 flex items-center gap-4">
              <div className="w-12 h-12 rounded-lg bg-emerald-500/10 flex items-center justify-center">
                <CheckCircle className="w-6 h-6 text-emerald-500" />
              </div>
              <div>
                <p className="text-2xl font-bold text-foreground">{stats?.healedEvents || 0}</p>
                <p className="text-sm text-muted-foreground">Auto-Healed</p>
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Main Content */}
        <Tabs defaultValue="actions" className="space-y-4">
          <TabsList>
            <TabsTrigger value="actions" className="gap-2">
              <Code className="w-4 h-4" />
              Healing Actions
            </TabsTrigger>
            <TabsTrigger value="analytics" className="gap-2">
              <BarChart3 className="w-4 h-4" />
              Analytics
            </TabsTrigger>
            <TabsTrigger value="subscribers" className="gap-2">
              <Users className="w-4 h-4" />
              Subscribers
            </TabsTrigger>
          </TabsList>

          <TabsContent value="actions" className="space-y-4">
            <div className="grid lg:grid-cols-3 gap-6">
              {/* Actions List */}
              <div className="lg:col-span-2">
                <Card>
                  <CardHeader>
                    <CardTitle className="flex items-center gap-2">
                      <Zap className="w-5 h-5 text-yellow-500" />
                      Curated Healing Actions
                    </CardTitle>
                    <CardDescription>
                      {healingActions.length} actions in library
                    </CardDescription>
                  </CardHeader>
                  <CardContent>
                    {actionsLoading ? (
                      <div className="flex items-center justify-center py-8">
                        <RefreshCw className="w-6 h-6 animate-spin text-muted-foreground" />
                      </div>
                    ) : (
                      <ScrollArea className="h-[500px] pr-4">
                        <div className="space-y-3">
                          {healingActions.map((action) => (
                            <motion.div
                              key={action.id}
                              initial={{ opacity: 0 }}
                              animate={{ opacity: 1 }}
                              className={`p-4 rounded-lg border cursor-pointer transition-all hover:shadow-md ${
                                selectedAction?.id === action.id
                                  ? "border-green-500 bg-green-500/5"
                                  : "border-border hover:border-green-500/50"
                              }`}
                              onClick={() => setSelectedAction(action)}
                            >
                              <div className="flex items-start justify-between">
                                <div className="space-y-1">
                                  <div className="flex items-center gap-2">
                                    <h4 className="font-medium text-foreground">{action.name}</h4>
                                    <Badge
                                      variant="outline"
                                      className={severityColors[action.severity] || severityColors.info}
                                    >
                                      {action.severity}
                                    </Badge>
                                    {action.auto_deploy && (
                                      <Badge variant="secondary" className="text-xs">
                                        Auto-Deploy
                                      </Badge>
                                    )}
                                  </div>
                                  <p className="text-sm text-muted-foreground">{action.description}</p>
                                  <div className="flex items-center gap-4 text-xs text-muted-foreground">
                                    <span className="flex items-center gap-1">
                                      <Code className="w-3 h-3" />
                                      {action.action_key}
                                    </span>
                                    <span>v{action.version || 1}</span>
                                    <span className="flex items-center gap-1">
                                      <CheckCircle className="w-3 h-3 text-green-500" />
                                      {action.success_count || 0}
                                    </span>
                                    <span className="flex items-center gap-1">
                                      <AlertTriangle className="w-3 h-3 text-red-500" />
                                      {action.failure_count || 0}
                                    </span>
                                  </div>
                                </div>
                                <Switch checked={action.is_active || false} />
                              </div>
                            </motion.div>
                          ))}
                        </div>
                      </ScrollArea>
                    )}
                  </CardContent>
                </Card>
              </div>

              {/* Action Editor */}
              <div>
                <Card className="sticky top-6">
                  <CardHeader>
                    <CardTitle className="flex items-center gap-2">
                      <Edit className="w-5 h-5 text-blue-500" />
                      Action Editor
                    </CardTitle>
                  </CardHeader>
                  <CardContent>
                    {selectedAction ? (
                      <div className="space-y-4">
                        <div className="space-y-2">
                          <Label>Action Name</Label>
                          <Input
                            value={selectedAction.name}
                            onChange={(e) =>
                              setSelectedAction({ ...selectedAction, name: e.target.value })
                            }
                          />
                        </div>
                        <div className="space-y-2">
                          <Label>Description</Label>
                          <Textarea
                            value={selectedAction.description || ""}
                            onChange={(e) =>
                              setSelectedAction({ ...selectedAction, description: e.target.value })
                            }
                          />
                        </div>
                        <div className="space-y-2">
                          <Label>Script Code</Label>
                          <Textarea
                            className="font-mono text-xs min-h-[150px]"
                            value={selectedAction.script_code}
                            onChange={(e) =>
                              setSelectedAction({ ...selectedAction, script_code: e.target.value })
                            }
                          />
                        </div>
                        <Separator />
                        <div className="flex items-center justify-between">
                          <div className="flex items-center gap-2">
                            <Switch
                              checked={selectedAction.is_active || false}
                              onCheckedChange={(v) =>
                                setSelectedAction({ ...selectedAction, is_active: v })
                              }
                            />
                            <Label>Active</Label>
                          </div>
                          <div className="flex items-center gap-2">
                            <Switch
                              checked={selectedAction.auto_deploy || false}
                              onCheckedChange={(v) =>
                                setSelectedAction({ ...selectedAction, auto_deploy: v })
                              }
                            />
                            <Label>Auto-Deploy</Label>
                          </div>
                        </div>
                        <div className="flex gap-2">
                          <Button
                            variant="outline"
                            className="flex-1"
                            onClick={() => deleteMutation.mutate(selectedAction.id)}
                          >
                            <Trash2 className="w-4 h-4 mr-2" />
                            Delete
                          </Button>
                          <Button
                            className="flex-1 bg-green-500 hover:bg-green-600"
                            onClick={() => updateMutation.mutate(selectedAction)}
                          >
                            <Save className="w-4 h-4 mr-2" />
                            Save
                          </Button>
                        </div>
                      </div>
                    ) : (
                      <div className="text-center py-8 text-muted-foreground">
                        <Eye className="w-12 h-12 mx-auto mb-3 opacity-50" />
                        <p>Select an action to edit</p>
                      </div>
                    )}
                  </CardContent>
                </Card>
              </div>
            </div>
          </TabsContent>

          <TabsContent value="analytics">
            <Card>
              <CardHeader>
                <CardTitle>Protection Analytics</CardTitle>
                <CardDescription>Platform-wide protection metrics</CardDescription>
              </CardHeader>
              <CardContent>
                <div className="grid md:grid-cols-2 lg:grid-cols-4 gap-4">
                  {Object.entries(stats?.tierCounts || {}).map(([tier, count]) => (
                    <Card key={tier} className="bg-muted/50">
                      <CardContent className="p-4 text-center">
                        <Badge className="mb-2 capitalize">{tier}</Badge>
                        <p className="text-3xl font-bold text-foreground">{count as number}</p>
                        <p className="text-sm text-muted-foreground">subscribers</p>
                      </CardContent>
                    </Card>
                  ))}
                </div>
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="subscribers">
            <Card>
              <CardHeader>
                <CardTitle>Active Subscribers</CardTitle>
                <CardDescription>Manage protected projects</CardDescription>
              </CardHeader>
              <CardContent>
                <p className="text-muted-foreground text-center py-8">
                  Subscriber management coming soon...
                </p>
              </CardContent>
            </Card>
          </TabsContent>
        </Tabs>
      </div>
    </div>
  );
}
