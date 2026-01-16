import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Switch } from '@/components/ui/switch';
import { Label } from '@/components/ui/label';
import { Loader2, Play, Sparkles, Zap } from 'lucide-react';
import { AgentCard } from './AgentCard';
import type { SyntheticAgent } from '@/hooks/useSyntheticLab';

interface TestRunConfigProps {
  agents: SyntheticAgent[];
  onStartRun: (agents: string[], focusAreas: string[]) => Promise<void>;
  loading?: boolean;
}

const FOCUS_AREAS = [
  { id: 'navigation', label: 'Navigation', icon: '🧭' },
  { id: 'forms', label: 'Forms', icon: '📝' },
  { id: 'auth', label: 'Authentication', icon: '🔐' },
  { id: 'checkout', label: 'Checkout', icon: '💳' },
  { id: 'responsive', label: 'Responsive', icon: '📱' },
  { id: 'accessibility', label: 'Accessibility', icon: '♿' },
  { id: 'performance', label: 'Performance', icon: '⚡' },
  { id: 'seo', label: 'SEO', icon: '🔍' },
  { id: 'creative', label: 'Creative / Aura', icon: '🎨', autoSelectAgent: 'aura_creative' }
];

export function TestRunConfig({ agents, onStartRun, loading }: TestRunConfigProps) {
  const [selectedAgents, setSelectedAgents] = useState<string[]>(['visitor_bot']);
  const [selectedFocusAreas, setSelectedFocusAreas] = useState<string[]>([]);
  const [quickMode, setQuickMode] = useState(false);

  const toggleAgent = (agentId: string) => {
    setSelectedAgents(prev => 
      prev.includes(agentId)
        ? prev.filter(id => id !== agentId)
        : [...prev, agentId]
    );
  };

  const toggleFocusArea = (areaId: string) => {
    const area = FOCUS_AREAS.find(a => a.id === areaId);
    
    setSelectedFocusAreas(prev => {
      const isRemoving = prev.includes(areaId);
      const newAreas = isRemoving
        ? prev.filter(id => id !== areaId)
        : [...prev, areaId];
      
      // Auto-select agent when adding creative focus
      if (!isRemoving && 'autoSelectAgent' in (area || {}) && area?.autoSelectAgent) {
        const agentId = area.autoSelectAgent as string;
        if (!selectedAgents.includes(agentId)) {
          setSelectedAgents(prev => [...prev, agentId]);
        }
      }
      
      return newAreas;
    });
  };

  const selectAllAgents = () => {
    if (selectedAgents.length === agents.length) {
      setSelectedAgents([]);
    } else {
      setSelectedAgents(agents.map(a => a.id));
    }
  };

  const handleStartRun = async () => {
    if (selectedAgents.length === 0) return;
    await onStartRun(selectedAgents, selectedFocusAreas);
  };

  return (
    <div className="space-y-6">
      {/* Quick Options */}
      <Card className="border-border/50">
        <CardHeader className="pb-3">
          <div className="flex items-center justify-between">
            <CardTitle className="text-lg flex items-center gap-2">
              <Zap className="w-5 h-5 text-amber-500" />
              Quick Options
            </CardTitle>
            <div className="flex items-center gap-2">
              <Label htmlFor="quick-mode" className="text-sm text-muted-foreground">
                Quick scan
              </Label>
              <Switch
                id="quick-mode"
                checked={quickMode}
                onCheckedChange={setQuickMode}
              />
            </div>
          </div>
          <CardDescription>
            {quickMode 
              ? 'Fast scan with essential checks only (~30 seconds)'
              : 'Full test run with comprehensive analysis (~2-3 minutes)'
            }
          </CardDescription>
        </CardHeader>
      </Card>

      {/* Agent Selection */}
      <Card className="border-border/50">
        <CardHeader className="pb-3">
          <div className="flex items-center justify-between">
            <CardTitle className="text-lg flex items-center gap-2">
              <Sparkles className="w-5 h-5 text-primary" />
              Select Agents
            </CardTitle>
            <Button 
              variant="ghost" 
              size="sm"
              onClick={selectAllAgents}
            >
              {selectedAgents.length === agents.length ? 'Deselect All' : 'Select All'}
            </Button>
          </div>
          <CardDescription>
            Choose which synthetic agents will test your application
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {agents.map(agent => (
              <AgentCard
                key={agent.id}
                agent={agent}
                selected={selectedAgents.includes(agent.id)}
                onToggle={toggleAgent}
              />
            ))}
          </div>
        </CardContent>
      </Card>

      {/* Focus Areas */}
      <Card className="border-border/50">
        <CardHeader className="pb-3">
          <CardTitle className="text-lg">Focus Areas (Optional)</CardTitle>
          <CardDescription>
            Select specific areas to focus testing on
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="flex flex-wrap gap-2">
            {FOCUS_AREAS.map(area => (
              <Badge
                key={area.id}
                variant={selectedFocusAreas.includes(area.id) ? "default" : "outline"}
                className="cursor-pointer text-sm py-1.5 px-3 hover:bg-primary/20 transition-colors"
                onClick={() => toggleFocusArea(area.id)}
              >
                {area.icon} {area.label}
              </Badge>
            ))}
          </div>
        </CardContent>
      </Card>

      {/* Start Button */}
      <div className="flex items-center justify-between">
        <div className="text-sm text-muted-foreground">
          {selectedAgents.length} agent{selectedAgents.length !== 1 ? 's' : ''} selected
          {selectedFocusAreas.length > 0 && ` • ${selectedFocusAreas.length} focus area${selectedFocusAreas.length !== 1 ? 's' : ''}`}
        </div>
        <Button
          size="lg"
          onClick={handleStartRun}
          disabled={selectedAgents.length === 0 || loading}
          className="gap-2"
        >
          {loading ? (
            <>
              <Loader2 className="w-4 h-4 animate-spin" />
              Deploying Agents...
            </>
          ) : (
            <>
              <Play className="w-4 h-4" />
              Start Test Run
            </>
          )}
        </Button>
      </div>
    </div>
  );
}
