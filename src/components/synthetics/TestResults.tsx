import { useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { ScrollArea } from '@/components/ui/scroll-area';
import {
  CheckCircle,
  XCircle,
  AlertTriangle,
  Bug,
  Zap,
  Shield,
  Eye,
  FileText,
  Download,
  RefreshCw,
  ChevronRight
} from 'lucide-react';
import { cn } from '@/lib/utils';
import { FindingDetail } from './FindingDetail';
import type { SyntheticTestRun, SyntheticFinding, SyntheticSession } from '@/hooks/useSyntheticLab';

interface TestResultsProps {
  run: SyntheticTestRun;
  findings: SyntheticFinding[];
  sessions: SyntheticSession[];
  onRunAgain?: () => void;
  onUpdateFinding?: (findingId: string, status: SyntheticFinding['status']) => void;
}

export function TestResults({ 
  run, 
  findings, 
  sessions, 
  onRunAgain,
  onUpdateFinding 
}: TestResultsProps) {
  const [selectedFinding, setSelectedFinding] = useState<SyntheticFinding | null>(null);

  const score = run.summary?.score || 0;
  const passed = run.summary?.passed || false;

  const getScoreColor = (s: number) => {
    if (s >= 90) return 'text-green-500';
    if (s >= 70) return 'text-blue-500';
    if (s >= 50) return 'text-amber-500';
    return 'text-red-500';
  };

  const getScoreRing = (s: number) => {
    if (s >= 90) return 'border-green-500';
    if (s >= 70) return 'border-blue-500';
    if (s >= 50) return 'border-amber-500';
    return 'border-red-500';
  };

  const getSeverityColor = (severity: SyntheticFinding['severity']) => {
    switch (severity) {
      case 'critical': return 'bg-red-500 text-white';
      case 'high': return 'bg-orange-500 text-white';
      case 'medium': return 'bg-amber-500 text-black';
      case 'low': return 'bg-blue-500 text-white';
      case 'info': return 'bg-muted text-muted-foreground';
    }
  };

  const getTypeIcon = (type: SyntheticFinding['type'] | 'creative' | 'audio' | 'brand') => {
    switch (type) {
      case 'bug': return <Bug className="w-4 h-4" />;
      case 'performance': return <Zap className="w-4 h-4" />;
      case 'accessibility': return <Eye className="w-4 h-4" />;
      case 'security': return <Shield className="w-4 h-4" />;
      case 'ux': return <AlertTriangle className="w-4 h-4" />;
      case 'seo': return <FileText className="w-4 h-4" />;
      case 'creative': return <span className="text-sm">🎨</span>;
      case 'audio': return <span className="text-sm">🔊</span>;
      case 'brand': return <span className="text-sm">💎</span>;
      default: return <FileText className="w-4 h-4" />;
    }
  };

  const groupedFindings = {
    critical: findings.filter(f => f.severity === 'critical'),
    high: findings.filter(f => f.severity === 'high'),
    medium: findings.filter(f => f.severity === 'medium'),
    low: findings.filter(f => f.severity === 'low' || f.severity === 'info')
  };

  return (
    <div className="space-y-6">
      {/* Score Overview */}
      <Card className="border-border/50">
        <CardContent className="py-6">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-6">
              {/* Score Circle */}
              <div className={cn(
                "w-24 h-24 rounded-full border-4 flex items-center justify-center",
                getScoreRing(score)
              )}>
                <span className={cn("text-3xl font-bold", getScoreColor(score))}>
                  {score}
                </span>
              </div>
              
              <div>
                <div className="flex items-center gap-2 mb-1">
                  {passed ? (
                    <CheckCircle className="w-6 h-6 text-green-500" />
                  ) : (
                    <XCircle className="w-6 h-6 text-red-500" />
                  )}
                  <h2 className="text-xl font-bold">
                    {passed ? 'Launch Ready!' : 'Needs Attention'}
                  </h2>
                </div>
                <p className="text-muted-foreground">
                  {findings.length} finding{findings.length !== 1 ? 's' : ''} across {sessions.length} agent{sessions.length !== 1 ? 's' : ''}
                </p>
                {passed && (
                  <Badge className="mt-2 bg-green-500/10 text-green-500 border-green-500/30">
                    ✓ Certified for Launch
                  </Badge>
                )}
              </div>
            </div>

            <div className="flex gap-2">
              <Button variant="outline" className="gap-2">
                <Download className="w-4 h-4" />
                Export
              </Button>
              {onRunAgain && (
                <Button onClick={onRunAgain} className="gap-2">
                  <RefreshCw className="w-4 h-4" />
                  Run Again
                </Button>
              )}
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Stats Grid */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
        <Card className={cn(
          "border-border/50",
          groupedFindings.critical.length > 0 && "border-red-500/50"
        )}>
          <CardContent className="py-4 text-center">
            <p className="text-2xl font-bold text-red-500">{groupedFindings.critical.length}</p>
            <p className="text-xs text-muted-foreground">Critical</p>
          </CardContent>
        </Card>
        <Card className="border-border/50">
          <CardContent className="py-4 text-center">
            <p className="text-2xl font-bold text-orange-500">{groupedFindings.high.length}</p>
            <p className="text-xs text-muted-foreground">High</p>
          </CardContent>
        </Card>
        <Card className="border-border/50">
          <CardContent className="py-4 text-center">
            <p className="text-2xl font-bold text-amber-500">{groupedFindings.medium.length}</p>
            <p className="text-xs text-muted-foreground">Medium</p>
          </CardContent>
        </Card>
        <Card className="border-border/50">
          <CardContent className="py-4 text-center">
            <p className="text-2xl font-bold text-blue-500">{groupedFindings.low.length}</p>
            <p className="text-xs text-muted-foreground">Low/Info</p>
          </CardContent>
        </Card>
      </div>

      {/* Findings */}
      <Card className="border-border/50">
        <CardHeader>
          <CardTitle>Findings</CardTitle>
          <CardDescription>
            Issues discovered during testing, sorted by priority
          </CardDescription>
        </CardHeader>
        <CardContent>
          <Tabs defaultValue="all">
            <TabsList>
              <TabsTrigger value="all">All ({findings.length})</TabsTrigger>
              <TabsTrigger value="critical" className="text-red-500">
                Critical ({groupedFindings.critical.length})
              </TabsTrigger>
              <TabsTrigger value="high" className="text-orange-500">
                High ({groupedFindings.high.length})
              </TabsTrigger>
              <TabsTrigger value="other">
                Other ({groupedFindings.medium.length + groupedFindings.low.length})
              </TabsTrigger>
            </TabsList>

            <TabsContent value="all" className="mt-4">
              <FindingsList 
                findings={findings}
                getSeverityColor={getSeverityColor}
                getTypeIcon={getTypeIcon}
                onSelect={setSelectedFinding}
              />
            </TabsContent>

            <TabsContent value="critical" className="mt-4">
              <FindingsList 
                findings={groupedFindings.critical}
                getSeverityColor={getSeverityColor}
                getTypeIcon={getTypeIcon}
                onSelect={setSelectedFinding}
              />
            </TabsContent>

            <TabsContent value="high" className="mt-4">
              <FindingsList 
                findings={groupedFindings.high}
                getSeverityColor={getSeverityColor}
                getTypeIcon={getTypeIcon}
                onSelect={setSelectedFinding}
              />
            </TabsContent>

            <TabsContent value="other" className="mt-4">
              <FindingsList 
                findings={[...groupedFindings.medium, ...groupedFindings.low]}
                getSeverityColor={getSeverityColor}
                getTypeIcon={getTypeIcon}
                onSelect={setSelectedFinding}
              />
            </TabsContent>
          </Tabs>
        </CardContent>
      </Card>

      {/* Finding Detail Modal */}
      {selectedFinding && (
        <FindingDetail
          finding={selectedFinding}
          onClose={() => setSelectedFinding(null)}
          onUpdateStatus={onUpdateFinding}
        />
      )}
    </div>
  );
}

interface FindingsListProps {
  findings: SyntheticFinding[];
  getSeverityColor: (severity: SyntheticFinding['severity']) => string;
  getTypeIcon: (type: SyntheticFinding['type']) => React.ReactNode;
  onSelect: (finding: SyntheticFinding) => void;
}

function FindingsList({ findings, getSeverityColor, getTypeIcon, onSelect }: FindingsListProps) {
  if (findings.length === 0) {
    return (
      <div className="text-center py-8 text-muted-foreground">
        No findings in this category 🎉
      </div>
    );
  }

  return (
    <ScrollArea className="h-[400px] pr-4">
      <div className="space-y-2">
        {findings.map(finding => (
          <div
            key={finding.id}
            className="p-4 rounded-lg bg-muted/30 border border-border/50 cursor-pointer hover:bg-muted/50 transition-colors"
            onClick={() => onSelect(finding)}
          >
            <div className="flex items-start justify-between gap-4">
              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-2 mb-2">
                  <Badge className={cn("text-xs", getSeverityColor(finding.severity))}>
                    {finding.severity}
                  </Badge>
                  <Badge variant="outline" className="text-xs gap-1">
                    {getTypeIcon(finding.type)}
                    {finding.type}
                  </Badge>
                  <Badge variant="secondary" className="text-xs">
                    {finding.agent_id}
                  </Badge>
                </div>
                <h4 className="font-medium text-foreground mb-1">{finding.title}</h4>
                <p className="text-sm text-muted-foreground line-clamp-2">
                  {finding.description}
                </p>
                {finding.ai_suggestion && (
                  <p className="text-xs text-primary mt-2 flex items-center gap-1">
                    💡 AI Suggestion available
                  </p>
                )}
              </div>
              <ChevronRight className="w-5 h-5 text-muted-foreground flex-shrink-0" />
            </div>
          </div>
        ))}
      </div>
    </ScrollArea>
  );
}
