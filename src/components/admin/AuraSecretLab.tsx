import { useState, useEffect } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Badge } from '@/components/ui/badge';
import { ScrollArea } from '@/components/ui/scroll-area';
import { 
  Sparkles, Brain, Palette, RefreshCw, Plus, Search, 
  TrendingUp, TrendingDown, Clock, Loader2, Heart, X
} from 'lucide-react';
import { useAuraMemory } from '@/hooks/useAuraMemory';
import { formatDistanceToNow } from 'date-fns';

export function AuraSecretLab() {
  const {
    loading,
    status,
    memories,
    evolutionLog,
    patterns,
    getStatus,
    triggerEvolution,
    queryMemory,
    injectKnowledge,
    getEvolutionLog,
    getPatterns,
    getCategoryStats,
  } = useAuraMemory();

  const [searchKey, setSearchKey] = useState('');
  const [searchCategory, setSearchCategory] = useState('');
  const [injectKey, setInjectKey] = useState('');
  const [injectValue, setInjectValue] = useState('');
  const [injectCategory, setInjectCategory] = useState('creative_knowledge');
  const [injectImportance, setInjectImportance] = useState(5);
  const [categoryStats, setCategoryStats] = useState<Record<string, number>>({});

  useEffect(() => {
    getStatus();
    getEvolutionLog();
    getPatterns();
    getCategoryStats().then(setCategoryStats);
  }, [getStatus, getEvolutionLog, getPatterns, getCategoryStats]);

  const handleSearch = async () => {
    await queryMemory(searchKey || undefined, searchCategory || undefined);
  };

  const handleInject = async () => {
    if (!injectKey || !injectValue) return;
    
    try {
      const parsedValue = JSON.parse(injectValue);
      await injectKnowledge(injectKey, parsedValue, injectCategory, injectImportance);
      setInjectKey('');
      setInjectValue('');
    } catch {
      // If not valid JSON, wrap as string
      await injectKnowledge(injectKey, { content: injectValue }, injectCategory, injectImportance);
      setInjectKey('');
      setInjectValue('');
    }
  };

  return (
    <Card className="border-pink-500/30 bg-gradient-to-br from-pink-950/20 to-purple-950/20">
      <CardHeader>
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="p-2 rounded-lg bg-pink-500/20">
              <Sparkles className="w-6 h-6 text-pink-400" />
            </div>
            <div>
              <CardTitle className="text-xl">Aura Secret Lab</CardTitle>
              <CardDescription>Creative evolution & memory management</CardDescription>
            </div>
          </div>
          <Badge variant="outline" className="border-pink-500/50 text-pink-400">
            {status?.currentVersion || 'v1.0.0'}
          </Badge>
        </div>
      </CardHeader>
      <CardContent className="space-y-6">
        {/* Status Cards */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          <Card className="bg-background/50">
            <CardContent className="p-4 text-center">
              <div className="text-2xl font-bold text-pink-400">{status?.promotedPatterns || 0}</div>
              <div className="text-sm text-muted-foreground flex items-center justify-center gap-1">
                <Heart className="w-3 h-3" /> Promoted Styles
              </div>
            </CardContent>
          </Card>
          <Card className="bg-background/50">
            <CardContent className="p-4 text-center">
              <div className="text-2xl font-bold text-purple-400">{status?.totalPatterns || 0}</div>
              <div className="text-sm text-muted-foreground flex items-center justify-center gap-1">
                <Palette className="w-3 h-3" /> Total Patterns
              </div>
            </CardContent>
          </Card>
          <Card className="bg-background/50">
            <CardContent className="p-4 text-center">
              <div className="text-2xl font-bold text-blue-400">{status?.memoryEntries || 0}</div>
              <div className="text-sm text-muted-foreground flex items-center justify-center gap-1">
                <Brain className="w-3 h-3" /> Memory Entries
              </div>
            </CardContent>
          </Card>
          <Card className="bg-background/50">
            <CardContent className="p-4 text-center">
              <div className="text-2xl font-bold text-green-400">{status?.evolutionCount || 0}</div>
              <div className="text-sm text-muted-foreground flex items-center justify-center gap-1">
                <TrendingUp className="w-3 h-3" /> Evolutions
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Action Buttons */}
        <div className="flex gap-3">
          <Button 
            onClick={() => getStatus()} 
            variant="outline"
            disabled={loading}
          >
            <RefreshCw className={`w-4 h-4 mr-2 ${loading ? 'animate-spin' : ''}`} />
            Refresh Status
          </Button>
          <Button 
            onClick={() => triggerEvolution()}
            className="bg-gradient-to-r from-pink-600 to-purple-600"
            disabled={loading}
          >
            {loading ? (
              <Loader2 className="w-4 h-4 mr-2 animate-spin" />
            ) : (
              <Sparkles className="w-4 h-4 mr-2" />
            )}
            Trigger Evolution
          </Button>
        </div>

        {/* Tabs */}
        <Tabs defaultValue="memory" className="w-full">
          <TabsList className="grid w-full grid-cols-4">
            <TabsTrigger value="memory">Creative Memory</TabsTrigger>
            <TabsTrigger value="inject">Inject Knowledge</TabsTrigger>
            <TabsTrigger value="evolution">Evolution Log</TabsTrigger>
            <TabsTrigger value="patterns">Style Patterns</TabsTrigger>
          </TabsList>

          <TabsContent value="memory" className="space-y-4">
            <div className="flex gap-2">
              <Input
                placeholder="Search key..."
                value={searchKey}
                onChange={(e) => setSearchKey(e.target.value)}
                className="flex-1"
              />
              <Input
                placeholder="Category filter..."
                value={searchCategory}
                onChange={(e) => setSearchCategory(e.target.value)}
                className="w-48"
              />
              <Button onClick={handleSearch} disabled={loading}>
                <Search className="w-4 h-4" />
              </Button>
            </div>

            <ScrollArea className="h-[300px]">
              <div className="space-y-2">
                {memories.length === 0 ? (
                  <div className="text-center text-muted-foreground py-8">
                    No memories found. Try searching or inject some knowledge!
                  </div>
                ) : (
                  memories.map((memory) => (
                    <Card key={memory.id} className="bg-background/50">
                      <CardContent className="p-3">
                        <div className="flex items-start justify-between">
                          <div>
                            <div className="font-medium text-pink-400">{memory.key}</div>
                            <pre className="text-xs text-muted-foreground mt-1 max-w-md overflow-hidden">
                              {JSON.stringify(memory.value, null, 2).slice(0, 100)}...
                            </pre>
                          </div>
                          <div className="flex items-center gap-2">
                            <Badge variant="outline" className="text-xs">
                              {memory.category}
                            </Badge>
                            <Badge variant="secondary" className="text-xs">
                              ⭐ {memory.importance}
                            </Badge>
                          </div>
                        </div>
                      </CardContent>
                    </Card>
                  ))
                )}
              </div>
            </ScrollArea>
          </TabsContent>

          <TabsContent value="inject" className="space-y-4">
            <div className="grid gap-4">
              <div>
                <label className="text-sm font-medium">Knowledge Key</label>
                <Input
                  placeholder="e.g., color_theory_basics"
                  value={injectKey}
                  onChange={(e) => setInjectKey(e.target.value)}
                />
              </div>
              <div>
                <label className="text-sm font-medium">Value (JSON or text)</label>
                <Textarea
                  placeholder='{"principle": "complementary colors create contrast"}'
                  value={injectValue}
                  onChange={(e) => setInjectValue(e.target.value)}
                  rows={4}
                />
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="text-sm font-medium">Category</label>
                  <Input
                    placeholder="creative_knowledge"
                    value={injectCategory}
                    onChange={(e) => setInjectCategory(e.target.value)}
                  />
                </div>
                <div>
                  <label className="text-sm font-medium">Importance (1-10)</label>
                  <Input
                    type="number"
                    min={1}
                    max={10}
                    value={injectImportance}
                    onChange={(e) => setInjectImportance(parseInt(e.target.value) || 5)}
                  />
                </div>
              </div>
              <Button onClick={handleInject} disabled={loading || !injectKey || !injectValue}>
                <Plus className="w-4 h-4 mr-2" />
                Inject Creative Knowledge
              </Button>
            </div>

            <div className="mt-6">
              <h4 className="text-sm font-medium mb-2">Memory by Category</h4>
              <div className="flex flex-wrap gap-2">
                {Object.entries(categoryStats).map(([cat, count]) => (
                  <Badge key={cat} variant="outline">
                    {cat}: {count}
                  </Badge>
                ))}
              </div>
            </div>
          </TabsContent>

          <TabsContent value="evolution" className="space-y-4">
            <ScrollArea className="h-[350px]">
              <div className="space-y-3">
                {evolutionLog.length === 0 ? (
                  <div className="text-center text-muted-foreground py-8">
                    No evolutions yet. Aura is still learning!
                  </div>
                ) : (
                  evolutionLog.map((log) => (
                    <Card key={log.id} className="bg-background/50">
                      <CardContent className="p-4">
                        <div className="flex items-center justify-between mb-2">
                          <div className="flex items-center gap-2">
                            <Badge className="bg-pink-500/20 text-pink-400 border-pink-500/30">
                              {log.version_tag}
                            </Badge>
                            <span className="text-sm text-muted-foreground capitalize">
                              {log.evolution_type}
                            </span>
                          </div>
                          <span className="text-xs text-muted-foreground flex items-center gap-1">
                            <Clock className="w-3 h-3" />
                            {formatDistanceToNow(new Date(log.created_at), { addSuffix: true })}
                          </span>
                        </div>
                        <div className="flex gap-4 text-sm mb-2">
                          <span className="flex items-center gap-1 text-green-400">
                            <TrendingUp className="w-3 h-3" /> {log.styles_promoted} promoted
                          </span>
                          <span className="flex items-center gap-1 text-red-400">
                            <TrendingDown className="w-3 h-3" /> {log.styles_deprecated} deprecated
                          </span>
                        </div>
                        {log.creative_growth_notes && (
                          <p className="text-sm italic text-muted-foreground border-l-2 border-pink-500/30 pl-3">
                            "{log.creative_growth_notes}"
                          </p>
                        )}
                      </CardContent>
                    </Card>
                  ))
                )}
              </div>
            </ScrollArea>
          </TabsContent>

          <TabsContent value="patterns" className="space-y-4">
            <div className="flex gap-2 mb-4">
              <Button 
                variant="outline" 
                size="sm"
                onClick={() => getPatterns({ promoted: true })}
              >
                <Heart className="w-3 h-3 mr-1" /> Promoted
              </Button>
              <Button 
                variant="outline" 
                size="sm"
                onClick={() => getPatterns({ deprecated: true })}
              >
                <X className="w-3 h-3 mr-1" /> Deprecated
              </Button>
              <Button 
                variant="outline" 
                size="sm"
                onClick={() => getPatterns()}
              >
                All Patterns
              </Button>
            </div>

            <ScrollArea className="h-[300px]">
              <div className="space-y-2">
                {patterns.length === 0 ? (
                  <div className="text-center text-muted-foreground py-8">
                    No patterns learned yet. Generate some creative assets!
                  </div>
                ) : (
                  patterns.map((pattern) => (
                    <Card key={pattern.id} className="bg-background/50">
                      <CardContent className="p-3">
                        <div className="flex items-center justify-between">
                          <div>
                            <div className="flex items-center gap-2">
                              <span className="font-medium">{pattern.pattern_name || pattern.pattern_fingerprint.slice(0, 12)}</span>
                              {pattern.is_promoted && (
                                <Heart className="w-3 h-3 text-pink-400 fill-pink-400" />
                              )}
                              {pattern.is_deprecated && (
                                <X className="w-3 h-3 text-red-400" />
                              )}
                            </div>
                            <div className="text-xs text-muted-foreground">
                              {pattern.asset_type} • {pattern.pattern_category}
                            </div>
                          </div>
                          <div className="text-right">
                            <div className="text-lg font-bold" style={{
                              color: pattern.success_rate >= 0.7 ? '#4ade80' : 
                                     pattern.success_rate >= 0.4 ? '#facc15' : '#f87171'
                            }}>
                              {Math.round((pattern.success_rate || 0) * 100)}%
                            </div>
                            <div className="text-xs text-muted-foreground">
                              {pattern.total_uses} uses
                            </div>
                          </div>
                        </div>
                      </CardContent>
                    </Card>
                  ))
                )}
              </div>
            </ScrollArea>
          </TabsContent>
        </Tabs>
      </CardContent>
    </Card>
  );
}
