import { useState } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Badge } from '@/components/ui/badge';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { ScrollArea } from '@/components/ui/scroll-area';
import { useGrokMemory } from '@/hooks/useGrokMemory';
import { toast } from 'sonner';
import { 
  Brain, 
  Zap, 
  Database, 
  TrendingUp, 
  Shield, 
  RefreshCw,
  Plus,
  Search,
  History,
  Cpu
} from 'lucide-react';

export function GrokSecretLab() {
  const { 
    queryMemory, 
    injectKnowledge, 
    triggerEvolution, 
    getEvolutionStatus,
    loading: isLoading 
  } = useGrokMemory();
  
  const [evolutionStatus, setEvolutionStatus] = useState<any>(null);
  const [memoryResults, setMemoryResults] = useState<any[]>([]);
  const [searchKey, setSearchKey] = useState('');
  const [searchCategory, setSearchCategory] = useState('');
  
  // Inject knowledge form
  const [injectKey, setInjectKey] = useState('');
  const [injectValue, setInjectValue] = useState('');
  const [injectCategory, setInjectCategory] = useState('core_knowledge');
  const [injectImportance, setInjectImportance] = useState(5);

  const handleGetStatus = async () => {
    const status = await getEvolutionStatus();
    if (status) {
      setEvolutionStatus(status);
      toast.success('Status retrieved');
    }
  };

  const handleTriggerEvolution = async () => {
    const result = await triggerEvolution();
    if (result) {
      toast.success(`Evolution complete! New version: ${result.newVersion}`);
      handleGetStatus();
    }
  };

  const handleQueryMemory = async () => {
    const results = await queryMemory(
      searchKey || undefined, 
      searchCategory || undefined
    );
    if (results) {
      setMemoryResults(results);
    }
  };

  const handleInjectKnowledge = async () => {
    if (!injectKey || !injectValue) {
      toast.error('Key and value are required');
      return;
    }

    let parsedValue;
    try {
      parsedValue = JSON.parse(injectValue);
    } catch {
      parsedValue = injectValue;
    }

    const result = await injectKnowledge(
      injectKey,
      parsedValue,
      injectCategory,
      injectImportance
    );

    if (result) {
      toast.success('Knowledge injected successfully');
      setInjectKey('');
      setInjectValue('');
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center gap-3">
        <div className="p-3 rounded-lg bg-gradient-to-br from-purple-500/20 to-pink-500/20">
          <Brain className="h-8 w-8 text-purple-400" />
        </div>
        <div>
          <h1 className="text-2xl font-bold">Grok Secret Lab</h1>
          <p className="text-muted-foreground">God-mode access to Grok's evolution engine</p>
        </div>
      </div>

      <div className="grid gap-4 md:grid-cols-4">
        <Card className="bg-gradient-to-br from-blue-500/10 to-cyan-500/10 border-blue-500/20">
          <CardHeader className="pb-2">
            <CardTitle className="text-sm flex items-center gap-2">
              <Cpu className="h-4 w-4" />
              Current Version
            </CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-2xl font-bold">{evolutionStatus?.stats?.current_version || 'v2.0.0'}</p>
          </CardContent>
        </Card>

        <Card className="bg-gradient-to-br from-green-500/10 to-emerald-500/10 border-green-500/20">
          <CardHeader className="pb-2">
            <CardTitle className="text-sm flex items-center gap-2">
              <TrendingUp className="h-4 w-4" />
              Patterns Promoted
            </CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-2xl font-bold">{evolutionStatus?.patternCounts?.promoted || 0}</p>
          </CardContent>
        </Card>

        <Card className="bg-gradient-to-br from-orange-500/10 to-amber-500/10 border-orange-500/20">
          <CardHeader className="pb-2">
            <CardTitle className="text-sm flex items-center gap-2">
              <Database className="h-4 w-4" />
              Memory Entries
            </CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-2xl font-bold">
              {String(Object.values(evolutionStatus?.memoryCounts || {}).reduce((a: number, b) => a + Number(b), 0))}
            </p>
          </CardContent>
        </Card>

        <Card className="bg-gradient-to-br from-purple-500/10 to-pink-500/10 border-purple-500/20">
          <CardHeader className="pb-2">
            <CardTitle className="text-sm flex items-center gap-2">
              <History className="h-4 w-4" />
              Evolutions
            </CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-2xl font-bold">{evolutionStatus?.recentEvolutions?.length || 0}</p>
          </CardContent>
        </Card>
      </div>

      <div className="flex gap-2">
        <Button onClick={handleGetStatus} disabled={isLoading}>
          <RefreshCw className={`h-4 w-4 mr-2 ${isLoading ? 'animate-spin' : ''}`} />
          Refresh Status
        </Button>
        <Button onClick={handleTriggerEvolution} disabled={isLoading} variant="outline" className="border-purple-500/50">
          <Zap className="h-4 w-4 mr-2" />
          Trigger Evolution
        </Button>
      </div>

      <Tabs defaultValue="memory" className="w-full">
        <TabsList className="grid w-full grid-cols-4">
          <TabsTrigger value="memory">Memory Matrix</TabsTrigger>
          <TabsTrigger value="inject">Inject Knowledge</TabsTrigger>
          <TabsTrigger value="evolution">Evolution Log</TabsTrigger>
          <TabsTrigger value="patterns">Patterns</TabsTrigger>
        </TabsList>

        <TabsContent value="memory" className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Search className="h-5 w-5" />
                Query Memory Matrix
              </CardTitle>
              <CardDescription>Search Grok's persistent knowledge base</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="flex gap-2">
                <Input
                  placeholder="Search key..."
                  value={searchKey}
                  onChange={(e) => setSearchKey(e.target.value)}
                  className="flex-1"
                />
                <Input
                  placeholder="Category..."
                  value={searchCategory}
                  onChange={(e) => setSearchCategory(e.target.value)}
                  className="w-48"
                />
                <Button onClick={handleQueryMemory} disabled={isLoading}>
                  Search
                </Button>
              </div>

              <ScrollArea className="h-[400px]">
                <div className="space-y-2">
                  {memoryResults.map((memory) => (
                    <Card key={memory.id} className="p-3">
                      <div className="flex items-start justify-between gap-2">
                        <div className="flex-1">
                          <div className="flex items-center gap-2 mb-1">
                            <span className="font-mono text-sm font-medium">{memory.key}</span>
                            <Badge variant="outline" className="text-xs">
                              {memory.category}
                            </Badge>
                            <Badge variant="secondary" className="text-xs">
                              v{memory.version}
                            </Badge>
                          </div>
                          <pre className="text-xs text-muted-foreground bg-muted/50 p-2 rounded overflow-x-auto">
                            {JSON.stringify(memory.value, null, 2)}
                          </pre>
                        </div>
                        <div className="text-right text-xs text-muted-foreground">
                          <p>Importance: {memory.importance}/10</p>
                          <p>Accessed: {memory.accessed_count}x</p>
                        </div>
                      </div>
                    </Card>
                  ))}
                  {memoryResults.length === 0 && (
                    <p className="text-center text-muted-foreground py-8">
                      No memories found. Try searching or refresh status first.
                    </p>
                  )}
                </div>
              </ScrollArea>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="inject" className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Plus className="h-5 w-5" />
                Inject New Knowledge
              </CardTitle>
              <CardDescription>Add new knowledge to Grok's memory matrix</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="grid gap-4 md:grid-cols-2">
                <div className="space-y-2">
                  <label className="text-sm font-medium">Key</label>
                  <Input
                    placeholder="e.g., design_pattern_glassmorphism"
                    value={injectKey}
                    onChange={(e) => setInjectKey(e.target.value)}
                  />
                </div>
                <div className="space-y-2">
                  <label className="text-sm font-medium">Category</label>
                  <select
                    className="w-full h-10 px-3 rounded-md border border-input bg-background"
                    value={injectCategory}
                    onChange={(e) => setInjectCategory(e.target.value)}
                  >
                    <option value="core_knowledge">Core Knowledge</option>
                    <option value="pattern">Pattern</option>
                    <option value="web_learning">Web Learning</option>
                    <option value="evolution">Evolution</option>
                    <option value="user_insight">User Insight</option>
                  </select>
                </div>
              </div>

              <div className="space-y-2">
                <label className="text-sm font-medium">Value (JSON or string)</label>
                <Textarea
                  placeholder='{"description": "...", "example": "..."}'
                  value={injectValue}
                  onChange={(e) => setInjectValue(e.target.value)}
                  rows={6}
                />
              </div>

              <div className="space-y-2">
                <label className="text-sm font-medium">Importance (1-10)</label>
                <Input
                  type="number"
                  min={1}
                  max={10}
                  value={injectImportance}
                  onChange={(e) => setInjectImportance(parseInt(e.target.value))}
                  className="w-24"
                />
              </div>

              <Button onClick={handleInjectKnowledge} disabled={isLoading}>
                <Plus className="h-4 w-4 mr-2" />
                Inject Knowledge
              </Button>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="evolution" className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <History className="h-5 w-5" />
                Evolution History
              </CardTitle>
              <CardDescription>Track Grok's self-improvement journey</CardDescription>
            </CardHeader>
            <CardContent>
              <ScrollArea className="h-[400px]">
                <div className="space-y-3">
                  {(evolutionStatus?.recentEvolutions || []).map((evolution: any) => (
                    <Card key={evolution.id} className="p-3">
                      <div className="flex items-start justify-between">
                        <div>
                          <div className="flex items-center gap-2 mb-1">
                            <Badge variant="outline">{evolution.version_tag}</Badge>
                            <Badge variant="secondary">{evolution.evolution_type}</Badge>
                            <span className="text-xs text-muted-foreground">
                              Trigger: {evolution.trigger}
                            </span>
                          </div>
                          <div className="text-sm text-muted-foreground">
                            <p>Patterns promoted: {evolution.patterns_promoted}</p>
                            <p>Patterns deprecated: {evolution.patterns_deprecated}</p>
                            <p>Web trends: {evolution.web_trends_integrated}</p>
                          </div>
                        </div>
                        <div className="text-xs text-muted-foreground text-right">
                          {new Date(evolution.created_at).toLocaleString()}
                        </div>
                      </div>
                    </Card>
                  ))}
                  {(!evolutionStatus?.recentEvolutions || evolutionStatus.recentEvolutions.length === 0) && (
                    <p className="text-center text-muted-foreground py-8">
                      No evolutions recorded yet. Click "Trigger Evolution" to start.
                    </p>
                  )}
                </div>
              </ScrollArea>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="patterns" className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Shield className="h-5 w-5" />
                Pattern Statistics
              </CardTitle>
              <CardDescription>View learned patterns and their success rates</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="grid gap-4 md:grid-cols-3">
                <Card className="p-4 bg-muted/50">
                  <p className="text-sm text-muted-foreground">Total Patterns</p>
                  <p className="text-3xl font-bold">{evolutionStatus?.patternCounts?.total || 0}</p>
                </Card>
                <Card className="p-4 bg-green-500/10">
                  <p className="text-sm text-muted-foreground">Promoted</p>
                  <p className="text-3xl font-bold text-green-500">
                    {evolutionStatus?.patternCounts?.promoted || 0}
                  </p>
                </Card>
                <Card className="p-4 bg-red-500/10">
                  <p className="text-sm text-muted-foreground">Deprecated</p>
                  <p className="text-3xl font-bold text-red-500">
                    {evolutionStatus?.patternCounts?.deprecated || 0}
                  </p>
                </Card>
              </div>

              <div className="mt-6">
                <h4 className="font-medium mb-3">Memory Categories</h4>
                <div className="flex flex-wrap gap-2">
                  {Object.entries(evolutionStatus?.memoryCounts || {}).map(([category, count]) => (
                    <Badge key={category} variant="outline" className="px-3 py-1">
                      {category}: {count as number}
                    </Badge>
                  ))}
                </div>
              </div>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  );
}
