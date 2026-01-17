import { useState, useEffect } from "react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Progress } from "@/components/ui/progress";
import { 
  Scale, 
  Brain, 
  Sparkles, 
  RefreshCw, 
  Database,
  Activity,
  TrendingUp,
  Search,
  Plus,
  Zap,
  Clock,
  Target,
  AlertCircle
} from "lucide-react";
import { toast } from "sonner";
import { useLexMemory, LexMemoryEntry, LexEvolutionStats } from "@/hooks/useLexMemory";
import { motion } from "framer-motion";

export function LexSecretLab() {
  const { 
    queryMemory, 
    injectKnowledge, 
    triggerEvolution, 
    getEvolutionStatus,
    sendLearningSignal,
    loading, 
    error 
  } = useLexMemory();

  const [memories, setMemories] = useState<LexMemoryEntry[]>([]);
  const [evolutionStats, setEvolutionStats] = useState<LexEvolutionStats | null>(null);
  const [searchKey, setSearchKey] = useState("");
  const [searchCategory, setSearchCategory] = useState("");
  
  // Injection form
  const [injectKey, setInjectKey] = useState("");
  const [injectValue, setInjectValue] = useState("");
  const [injectCategory, setInjectCategory] = useState("compliance_knowledge");
  const [injectImportance, setInjectImportance] = useState(5);

  useEffect(() => {
    loadData();
  }, []);

  const loadData = async () => {
    const [memoryData, statusData] = await Promise.all([
      queryMemory(),
      getEvolutionStatus()
    ]);
    
    if (memoryData) setMemories(memoryData);
    if (statusData) setEvolutionStats(statusData);
  };

  const handleSearch = async () => {
    const results = await queryMemory(
      searchKey || undefined,
      searchCategory || undefined
    );
    if (results) setMemories(results);
  };

  const handleInject = async () => {
    if (!injectKey || !injectValue) {
      toast.error("Key and value are required");
      return;
    }

    try {
      const value = JSON.parse(injectValue);
      const result = await injectKnowledge(injectKey, value, injectCategory, injectImportance);
      
      if (result) {
        toast.success("Knowledge injected successfully!");
        setInjectKey("");
        setInjectValue("");
        loadData();
      }
    } catch {
      toast.error("Invalid JSON value");
    }
  };

  const handleTriggerEvolution = async () => {
    const result = await triggerEvolution();
    if (result?.success) {
      toast.success(`Evolution complete! Version: ${result.newVersion}`);
      loadData();
    } else {
      toast.error("Evolution failed");
    }
  };

  const handleTestSignal = async (positive: boolean) => {
    await sendLearningSignal(positive ? "useful" : "not_useful", {
      regulationCode: "GDPR",
      findingType: "privacy_policy",
      outcomePositive: positive,
      context: { source: "secret_lab_test" }
    });
    toast.success(`Test signal sent: ${positive ? "positive" : "negative"}`);
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-3">
          <div className="p-3 bg-gradient-to-br from-blue-500/20 to-cyan-500/20 rounded-xl border border-blue-500/30">
            <Scale className="h-6 w-6 text-blue-500" />
          </div>
          <div>
            <h2 className="text-2xl font-bold bg-gradient-to-r from-blue-400 to-cyan-400 bg-clip-text text-transparent">
              Lex Secret Lab
            </h2>
            <p className="text-sm text-muted-foreground">Evolution engine & memory management</p>
          </div>
        </div>
        <Badge variant="outline" className="border-blue-500/30 text-blue-400">
          v{evolutionStats?.latest_version || "1.0.0"}
        </Badge>
      </div>

      {/* Stats Cards */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <Card className="bg-gradient-to-br from-blue-500/10 to-cyan-500/5 border-blue-500/20">
          <CardContent className="p-4">
            <div className="flex items-center gap-3">
              <Brain className="h-8 w-8 text-blue-500" />
              <div>
                <p className="text-2xl font-bold">{evolutionStats?.knowledge_entries || 0}</p>
                <p className="text-xs text-muted-foreground">Memory Entries</p>
              </div>
            </div>
          </CardContent>
        </Card>

        <Card className="bg-gradient-to-br from-purple-500/10 to-pink-500/5 border-purple-500/20">
          <CardContent className="p-4">
            <div className="flex items-center gap-3">
              <Activity className="h-8 w-8 text-purple-500" />
              <div>
                <p className="text-2xl font-bold">{evolutionStats?.total_evolutions || 0}</p>
                <p className="text-xs text-muted-foreground">Evolutions</p>
              </div>
            </div>
          </CardContent>
        </Card>

        <Card className="bg-gradient-to-br from-green-500/10 to-emerald-500/5 border-green-500/20">
          <CardContent className="p-4">
            <div className="flex items-center gap-3">
              <TrendingUp className="h-8 w-8 text-green-500" />
              <div>
                <p className="text-2xl font-bold">{evolutionStats?.patterns_promoted || 0}</p>
                <p className="text-xs text-muted-foreground">Promoted Patterns</p>
              </div>
            </div>
          </CardContent>
        </Card>

        <Card className="bg-gradient-to-br from-orange-500/10 to-red-500/5 border-orange-500/20">
          <CardContent className="p-4">
            <div className="flex items-center gap-3">
              <Target className="h-8 w-8 text-orange-500" />
              <div>
                <p className="text-2xl font-bold">{evolutionStats?.learning_signals_count || 0}</p>
                <p className="text-xs text-muted-foreground">Learning Signals</p>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      <Tabs defaultValue="memory" className="space-y-4">
        <TabsList className="bg-muted/50">
          <TabsTrigger value="memory" className="gap-2">
            <Database className="h-4 w-4" />
            Memory
          </TabsTrigger>
          <TabsTrigger value="inject" className="gap-2">
            <Plus className="h-4 w-4" />
            Inject
          </TabsTrigger>
          <TabsTrigger value="evolution" className="gap-2">
            <Sparkles className="h-4 w-4" />
            Evolution
          </TabsTrigger>
          <TabsTrigger value="signals" className="gap-2">
            <Zap className="h-4 w-4" />
            Signals
          </TabsTrigger>
        </TabsList>

        {/* Memory Tab */}
        <TabsContent value="memory">
          <Card className="border-border/50">
            <CardHeader>
              <CardTitle className="text-lg">Query Memory</CardTitle>
              <CardDescription>Search Lex's knowledge base</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="flex gap-3">
                <Input
                  placeholder="Search by key..."
                  value={searchKey}
                  onChange={(e) => setSearchKey(e.target.value)}
                  className="flex-1"
                />
                <Input
                  placeholder="Category..."
                  value={searchCategory}
                  onChange={(e) => setSearchCategory(e.target.value)}
                  className="w-40"
                />
                <Button onClick={handleSearch} disabled={loading} className="gap-2">
                  <Search className="h-4 w-4" />
                  Search
                </Button>
              </div>

              <ScrollArea className="h-[300px] border rounded-lg p-4">
                {memories.length === 0 ? (
                  <div className="text-center py-8 text-muted-foreground">
                    <Database className="h-10 w-10 mx-auto mb-2 opacity-30" />
                    <p>No memories found</p>
                  </div>
                ) : (
                  <div className="space-y-3">
                    {memories.map((memory, i) => (
                      <motion.div
                        key={memory.id}
                        initial={{ opacity: 0, y: 10 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{ delay: i * 0.05 }}
                        className="p-3 bg-muted/30 rounded-lg border border-border/50"
                      >
                        <div className="flex items-start justify-between gap-2">
                          <p className="font-mono text-sm font-medium truncate">{memory.key}</p>
                          <Badge variant="outline">v{memory.version}</Badge>
                        </div>
                        <p className="text-xs text-muted-foreground mt-1">
                          {memory.category} • Importance: {memory.importance}/10
                        </p>
                      </motion.div>
                    ))}
                  </div>
                )}
              </ScrollArea>
            </CardContent>
          </Card>
        </TabsContent>

        {/* Inject Tab */}
        <TabsContent value="inject">
          <Card className="border-border/50">
            <CardHeader>
              <CardTitle className="text-lg">Inject Knowledge</CardTitle>
              <CardDescription>Add new compliance knowledge</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="grid md:grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label>Memory Key</Label>
                  <Input value={injectKey} onChange={(e) => setInjectKey(e.target.value)} placeholder="e.g., gdpr_article_17" />
                </div>
                <div className="space-y-2">
                  <Label>Category</Label>
                  <Input value={injectCategory} onChange={(e) => setInjectCategory(e.target.value)} />
                </div>
              </div>
              <div className="space-y-2">
                <Label>Value (JSON)</Label>
                <Textarea value={injectValue} onChange={(e) => setInjectValue(e.target.value)} rows={4} className="font-mono text-sm" />
              </div>
              <div className="space-y-2">
                <Label>Importance: {injectImportance}/10</Label>
                <input type="range" min="1" max="10" value={injectImportance} onChange={(e) => setInjectImportance(parseInt(e.target.value))} className="w-full" />
              </div>
              <Button onClick={handleInject} disabled={loading} className="w-full gap-2">
                <Plus className="h-4 w-4" />
                Inject Knowledge
              </Button>
            </CardContent>
          </Card>
        </TabsContent>

        {/* Evolution Tab */}
        <TabsContent value="evolution">
          <Card className="border-border/50">
            <CardHeader>
              <CardTitle className="text-lg">Evolution Engine</CardTitle>
              <CardDescription>Trigger learning cycles</CardDescription>
            </CardHeader>
            <CardContent className="space-y-6">
              <div className="p-4 bg-gradient-to-br from-purple-500/10 to-pink-500/10 rounded-xl border border-purple-500/20">
                <div className="flex items-center gap-3 mb-3">
                  <Sparkles className="h-6 w-6 text-purple-500" />
                  <div>
                    <h4 className="font-medium">Trigger Evolution</h4>
                    <p className="text-xs text-muted-foreground">Analyze patterns and promote successful strategies</p>
                  </div>
                </div>
                <Button onClick={handleTriggerEvolution} disabled={loading} className="w-full gap-2 bg-gradient-to-r from-purple-500 to-pink-500">
                  {loading ? <RefreshCw className="h-4 w-4 animate-spin" /> : <Sparkles className="h-4 w-4" />}
                  {loading ? "Evolving..." : "Trigger Evolution Cycle"}
                </Button>
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        {/* Signals Tab */}
        <TabsContent value="signals">
          <Card className="border-border/50">
            <CardHeader>
              <CardTitle className="text-lg">Learning Signals</CardTitle>
              <CardDescription>Test the feedback system</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="flex gap-3">
                <Button variant="outline" onClick={() => handleTestSignal(true)} className="flex-1 gap-2 border-green-500/30 hover:bg-green-500/10">
                  <TrendingUp className="h-4 w-4 text-green-500" />
                  Positive Signal
                </Button>
                <Button variant="outline" onClick={() => handleTestSignal(false)} className="flex-1 gap-2 border-red-500/30 hover:bg-red-500/10">
                  <AlertCircle className="h-4 w-4 text-red-500" />
                  Negative Signal
                </Button>
              </div>
              {error && <div className="p-3 bg-red-500/10 border border-red-500/30 rounded-lg text-red-400 text-sm">{error}</div>}
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  );
}
