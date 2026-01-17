import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { useAuth } from "@/contexts/AuthContext";
import { useJade, JADE_STAGES, type VisualEvaluation } from "@/hooks/useJade";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Input } from "@/components/ui/input";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Separator } from "@/components/ui/separator";
import { 
  ArrowLeft, RefreshCw, Sparkles, Eye, TrendingUp, 
  Palette, Search, ThumbsUp, ThumbsDown, Zap, Crown,
  Layout, Type, Image, Wand2, ExternalLink
} from "lucide-react";
import { toast } from "sonner";

export default function JadeDashboard() {
  const navigate = useNavigate();
  const { isAdmin } = useAuth();
  const {
    loading,
    status,
    evaluations,
    trends,
    patterns,
    fetchStatus,
    evaluateProject,
    researchTrends,
    submitFeedback,
    fetchEvaluations,
    fetchTrends,
    fetchPatterns,
    checkEvolution
  } = useJade();

  const [projectUrl, setProjectUrl] = useState("");
  const [selectedEvaluation, setSelectedEvaluation] = useState<VisualEvaluation | null>(null);
  const [showEvalDialog, setShowEvalDialog] = useState(false);

  useEffect(() => {
    if (!isAdmin) {
      navigate("/dashboard");
      return;
    }
    // Load all data
    fetchStatus();
    fetchEvaluations();
    fetchTrends();
    fetchPatterns();
  }, [isAdmin, navigate, fetchStatus, fetchEvaluations, fetchTrends, fetchPatterns]);

  const handleEvaluate = async () => {
    if (!projectUrl.trim()) {
      toast.error("Please enter a URL to evaluate");
      return;
    }
    const result = await evaluateProject(projectUrl);
    if (result) {
      setSelectedEvaluation(result);
      setShowEvalDialog(true);
      setProjectUrl("");
    }
  };

  const handleFeedback = async (evaluationId: string, agrees: boolean) => {
    await submitFeedback(evaluationId, agrees);
    fetchEvaluations();
    fetchStatus();
  };

  const getGradeColor = (grade: string) => {
    switch (grade) {
      case 'A+': return 'text-green-400 bg-green-500/20';
      case 'A': return 'text-green-500 bg-green-500/20';
      case 'B+': return 'text-blue-400 bg-blue-500/20';
      case 'B': return 'text-blue-500 bg-blue-500/20';
      case 'C': return 'text-yellow-500 bg-yellow-500/20';
      case 'D': return 'text-orange-500 bg-orange-500/20';
      case 'F': return 'text-red-500 bg-red-500/20';
      default: return 'text-muted-foreground bg-muted';
    }
  };

  const stageInfo = status ? JADE_STAGES[status.stage as keyof typeof JADE_STAGES] : JADE_STAGES.critic_novice;

  return (
    <div className="min-h-screen bg-background p-6">
      <div className="max-w-7xl mx-auto space-y-6">
        {/* Header */}
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-4">
            <Button variant="ghost" size="icon" onClick={() => navigate("/admin")}>
              <ArrowLeft className="h-5 w-5" />
            </Button>
            <div className="flex items-center gap-3">
              <div className="text-5xl">💎</div>
              <div>
                <h1 className="text-3xl font-bold flex items-center gap-2">
                  Jade
                  <Badge className={stageInfo.color}>
                    {stageInfo.icon} {stageInfo.label}
                  </Badge>
                </h1>
                <p className="text-muted-foreground">
                  Visual Quality Evaluator • Elite Design Critic
                </p>
              </div>
            </div>
          </div>
          <div className="flex gap-2">
            <Button variant="outline" onClick={fetchStatus} disabled={loading}>
              <RefreshCw className={`h-4 w-4 mr-2 ${loading ? "animate-spin" : ""}`} />
              Refresh
            </Button>
            <Button variant="outline" onClick={() => researchTrends()} disabled={loading}>
              <Search className="h-4 w-4 mr-2" />
              Research Trends
            </Button>
            <Button onClick={checkEvolution} disabled={loading}>
              <Zap className="h-4 w-4 mr-2" />
              Check Evolution
            </Button>
          </div>
        </div>

        {/* Quick Evaluate */}
        <Card className="border-primary/50">
          <CardHeader className="pb-3">
            <CardTitle className="flex items-center gap-2">
              <Eye className="h-5 w-5 text-primary" />
              Evaluate a Project
            </CardTitle>
            <CardDescription>
              Enter a URL and Jade will analyze its visual quality
            </CardDescription>
          </CardHeader>
          <CardContent>
            <div className="flex gap-3">
              <Input
                placeholder="https://example.com"
                value={projectUrl}
                onChange={(e) => setProjectUrl(e.target.value)}
                onKeyDown={(e) => e.key === 'Enter' && handleEvaluate()}
                className="flex-1"
              />
              <Button onClick={handleEvaluate} disabled={loading}>
                {loading ? (
                  <RefreshCw className="h-4 w-4 mr-2 animate-spin" />
                ) : (
                  <Sparkles className="h-4 w-4 mr-2" />
                )}
                Evaluate
              </Button>
            </div>
          </CardContent>
        </Card>

        {/* Stats Overview */}
        {status && (
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            <Card>
              <CardContent className="pt-4">
                <div className="flex items-center gap-2 text-muted-foreground mb-1">
                  <Eye className="h-4 w-4" />
                  <span className="text-sm">Evaluations</span>
                </div>
                <div className="text-3xl font-bold">{status.stats.evaluations_completed}</div>
                <Progress value={status.progress.evaluations.percent} className="h-1.5 mt-2" />
                <div className="text-xs text-muted-foreground mt-1">
                  {status.progress.evaluations.current} / {status.progress.evaluations.target}
                </div>
              </CardContent>
            </Card>
            <Card>
              <CardContent className="pt-4">
                <div className="flex items-center gap-2 text-muted-foreground mb-1">
                  <TrendingUp className="h-4 w-4" />
                  <span className="text-sm">Trends</span>
                </div>
                <div className="text-3xl font-bold">{status.stats.trends_discovered}</div>
                <Progress value={status.progress.trends.percent} className="h-1.5 mt-2" />
                <div className="text-xs text-muted-foreground mt-1">
                  {status.progress.trends.current} / {status.progress.trends.target}
                </div>
              </CardContent>
            </Card>
            <Card>
              <CardContent className="pt-4">
                <div className="flex items-center gap-2 text-muted-foreground mb-1">
                  <Palette className="h-4 w-4" />
                  <span className="text-sm">Patterns</span>
                </div>
                <div className="text-3xl font-bold">{status.stats.patterns_learned}</div>
                <Progress value={status.progress.patterns.percent} className="h-1.5 mt-2" />
                <div className="text-xs text-muted-foreground mt-1">
                  {status.progress.patterns.current} / {status.progress.patterns.target}
                </div>
              </CardContent>
            </Card>
            <Card>
              <CardContent className="pt-4">
                <div className="flex items-center gap-2 text-muted-foreground mb-1">
                  <ThumbsUp className="h-4 w-4" />
                  <span className="text-sm">Agreement Rate</span>
                </div>
                <div className="text-3xl font-bold">
                  {Math.round(status.stats.user_agreement_rate * 100)}%
                </div>
                <Progress value={status.progress.accuracy.percent} className="h-1.5 mt-2" />
                <div className="text-xs text-muted-foreground mt-1">
                  Target: {Math.round(status.progress.accuracy.target * 100)}%
                </div>
              </CardContent>
            </Card>
          </div>
        )}

        {/* Main Content Tabs */}
        <Tabs defaultValue="evaluations" className="space-y-4">
          <TabsList>
            <TabsTrigger value="evaluations">Recent Evaluations</TabsTrigger>
            <TabsTrigger value="trends">Design Trends</TabsTrigger>
            <TabsTrigger value="patterns">Learned Patterns</TabsTrigger>
            <TabsTrigger value="evolution">Evolution</TabsTrigger>
          </TabsList>

          <TabsContent value="evaluations" className="space-y-4">
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {evaluations.map((evaluation) => (
                <Card 
                  key={evaluation.id} 
                  className="cursor-pointer hover:shadow-lg transition-all"
                  onClick={() => {
                    setSelectedEvaluation(evaluation);
                    setShowEvalDialog(true);
                  }}
                >
                  <CardHeader className="pb-2">
                    <div className="flex items-center justify-between">
                      <Badge className={getGradeColor(evaluation.grade)}>
                        Grade: {evaluation.grade}
                      </Badge>
                      <span className="text-2xl font-bold">{evaluation.overall_score}</span>
                    </div>
                    <CardDescription className="truncate">
                      {evaluation.project_url}
                    </CardDescription>
                  </CardHeader>
                  <CardContent>
                    {evaluation.screenshot_urls?.[0] && (
                      <div className="aspect-video bg-muted rounded-md overflow-hidden mb-3">
                        <img 
                          src={evaluation.screenshot_urls[0]} 
                          alt="Screenshot"
                          className="w-full h-full object-cover"
                        />
                      </div>
                    )}
                    <div className="grid grid-cols-3 gap-2 text-xs">
                      <div className="text-center">
                        <Layout className="h-3 w-3 mx-auto mb-1" />
                        <span>{evaluation.layout_score?.score || 0}/25</span>
                      </div>
                      <div className="text-center">
                        <Palette className="h-3 w-3 mx-auto mb-1" />
                        <span>{evaluation.color_score?.score || 0}/20</span>
                      </div>
                      <div className="text-center">
                        <Type className="h-3 w-3 mx-auto mb-1" />
                        <span>{evaluation.typography_score?.score || 0}/15</span>
                      </div>
                    </div>
                    <div className="flex justify-between items-center mt-3 pt-3 border-t">
                      <span className="text-xs text-muted-foreground">
                        {new Date(evaluation.created_at).toLocaleDateString()}
                      </span>
                      {evaluation.feedback_agreement === null ? (
                        <div className="flex gap-1">
                          <Button 
                            size="sm" 
                            variant="ghost" 
                            className="h-7 w-7 p-0"
                            onClick={(e) => {
                              e.stopPropagation();
                              handleFeedback(evaluation.id, true);
                            }}
                          >
                            <ThumbsUp className="h-3 w-3" />
                          </Button>
                          <Button 
                            size="sm" 
                            variant="ghost" 
                            className="h-7 w-7 p-0"
                            onClick={(e) => {
                              e.stopPropagation();
                              handleFeedback(evaluation.id, false);
                            }}
                          >
                            <ThumbsDown className="h-3 w-3" />
                          </Button>
                        </div>
                      ) : (
                        <Badge variant="outline" className="text-xs">
                          {evaluation.feedback_agreement ? '👍 Agreed' : '👎 Disagreed'}
                        </Badge>
                      )}
                    </div>
                  </CardContent>
                </Card>
              ))}
              {evaluations.length === 0 && (
                <Card className="col-span-full">
                  <CardContent className="py-12 text-center text-muted-foreground">
                    <Eye className="h-12 w-12 mx-auto mb-4 opacity-50" />
                    <p>No evaluations yet. Enter a URL above to get started!</p>
                  </CardContent>
                </Card>
              )}
            </div>
          </TabsContent>

          <TabsContent value="trends" className="space-y-4">
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {trends.map((trend) => (
                <Card key={trend.id}>
                  <CardHeader className="pb-2">
                    <div className="flex items-center justify-between">
                      <Badge variant="outline">{trend.trend_category}</Badge>
                      <span className="text-sm text-muted-foreground">{trend.source_name}</span>
                    </div>
                    <CardTitle className="text-lg">{trend.trend_name}</CardTitle>
                  </CardHeader>
                  <CardContent>
                    <p className="text-sm text-muted-foreground mb-3">
                      {trend.trend_description}
                    </p>
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-2">
                        <TrendingUp className="h-4 w-4 text-green-500" />
                        <span className="text-sm">
                          {Math.round(trend.popularity_score * 100)}% popular
                        </span>
                      </div>
                      <span className="text-xs text-muted-foreground">
                        {new Date(trend.discovered_at).toLocaleDateString()}
                      </span>
                    </div>
                  </CardContent>
                </Card>
              ))}
              {trends.length === 0 && (
                <Card className="col-span-full">
                  <CardContent className="py-12 text-center text-muted-foreground">
                    <Search className="h-12 w-12 mx-auto mb-4 opacity-50" />
                    <p>No trends discovered yet. Click "Research Trends" to start!</p>
                  </CardContent>
                </Card>
              )}
            </div>
          </TabsContent>

          <TabsContent value="patterns" className="space-y-4">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center gap-2 text-green-500">
                    <ThumbsUp className="h-5 w-5" />
                    Good Design Patterns
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <ScrollArea className="h-[400px]">
                    {patterns.filter(p => p.pattern_type === 'good_design').map((pattern) => (
                      <div key={pattern.id} className="mb-3 p-3 bg-green-500/10 rounded-lg">
                        <div className="flex items-center justify-between mb-1">
                          <span className="font-medium">{pattern.pattern_name}</span>
                          <Badge variant="outline" className="text-green-500">
                            {Math.round(pattern.confidence * 100)}%
                          </Badge>
                        </div>
                        <p className="text-sm text-muted-foreground">
                          {pattern.pattern_description}
                        </p>
                      </div>
                    ))}
                  </ScrollArea>
                </CardContent>
              </Card>
              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center gap-2 text-red-500">
                    <ThumbsDown className="h-5 w-5" />
                    Anti-Patterns to Avoid
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <ScrollArea className="h-[400px]">
                    {patterns.filter(p => p.pattern_type === 'bad_design').map((pattern) => (
                      <div key={pattern.id} className="mb-3 p-3 bg-red-500/10 rounded-lg">
                        <div className="flex items-center justify-between mb-1">
                          <span className="font-medium">{pattern.pattern_name}</span>
                          <Badge variant="outline" className="text-red-500">
                            {Math.round(pattern.confidence * 100)}%
                          </Badge>
                        </div>
                        <p className="text-sm text-muted-foreground">
                          {pattern.pattern_description}
                        </p>
                      </div>
                    ))}
                  </ScrollArea>
                </CardContent>
              </Card>
            </div>
          </TabsContent>

          <TabsContent value="evolution" className="space-y-4">
            {status && (
              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <Crown className="h-5 w-5 text-amber-500" />
                    Jade's Evolution Journey
                  </CardTitle>
                  <CardDescription>
                    Generation {status.generation} • {stageInfo.label}
                  </CardDescription>
                </CardHeader>
                <CardContent className="space-y-6">
                  {/* Evolution Timeline */}
                  <div className="flex items-center justify-between">
                    {Object.entries(JADE_STAGES).map(([stage, info], index) => {
                      const isCurrentOrPast = Object.keys(JADE_STAGES).indexOf(status.stage) >= index;
                      const isCurrent = status.stage === stage;
                      
                      return (
                        <div key={stage} className="flex flex-col items-center flex-1">
                          <div className={`
                            w-12 h-12 rounded-full flex items-center justify-center text-2xl
                            ${isCurrent ? info.color + ' ring-2 ring-primary ring-offset-2' : ''}
                            ${isCurrentOrPast ? 'opacity-100' : 'opacity-30'}
                          `}>
                            {info.icon}
                          </div>
                          <span className={`text-xs mt-2 ${isCurrent ? 'font-bold' : 'text-muted-foreground'}`}>
                            {info.label}
                          </span>
                          {index < Object.keys(JADE_STAGES).length - 1 && (
                            <div className={`absolute h-0.5 w-full ${isCurrentOrPast ? 'bg-primary' : 'bg-muted'}`} />
                          )}
                        </div>
                      );
                    })}
                  </div>

                  <Separator />

                  {/* Progress Bars */}
                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <div className="flex justify-between mb-2">
                        <span className="text-sm font-medium">Evaluations</span>
                        <span className="text-sm text-muted-foreground">
                          {status.progress.evaluations.current} / {status.progress.evaluations.target}
                        </span>
                      </div>
                      <Progress value={status.progress.evaluations.percent} className="h-2" />
                    </div>
                    <div>
                      <div className="flex justify-between mb-2">
                        <span className="text-sm font-medium">Accuracy</span>
                        <span className="text-sm text-muted-foreground">
                          {Math.round(status.progress.accuracy.current * 100)}% / {Math.round(status.progress.accuracy.target * 100)}%
                        </span>
                      </div>
                      <Progress value={status.progress.accuracy.percent} className="h-2" />
                    </div>
                    <div>
                      <div className="flex justify-between mb-2">
                        <span className="text-sm font-medium">Trends Discovered</span>
                        <span className="text-sm text-muted-foreground">
                          {status.progress.trends.current} / {status.progress.trends.target}
                        </span>
                      </div>
                      <Progress value={status.progress.trends.percent} className="h-2" />
                    </div>
                    <div>
                      <div className="flex justify-between mb-2">
                        <span className="text-sm font-medium">Patterns Learned</span>
                        <span className="text-sm text-muted-foreground">
                          {status.progress.patterns.current} / {status.progress.patterns.target}
                        </span>
                      </div>
                      <Progress value={status.progress.patterns.percent} className="h-2" />
                    </div>
                  </div>

                  {/* Specializations */}
                  {status.specializations.length > 0 && (
                    <>
                      <Separator />
                      <div>
                        <h4 className="font-medium mb-2">Specializations</h4>
                        <div className="flex flex-wrap gap-2">
                          {status.specializations.map((spec) => (
                            <Badge key={spec} variant="secondary">{spec}</Badge>
                          ))}
                        </div>
                      </div>
                    </>
                  )}
                </CardContent>
              </Card>
            )}
          </TabsContent>
        </Tabs>

        {/* Evaluation Detail Dialog */}
        <Dialog open={showEvalDialog} onOpenChange={setShowEvalDialog}>
          <DialogContent className="max-w-4xl max-h-[90vh] overflow-y-auto">
            {selectedEvaluation && (
              <>
                <DialogHeader>
                  <DialogTitle className="flex items-center gap-3">
                    <span className={`text-4xl font-bold ${getGradeColor(selectedEvaluation.grade).split(' ')[0]}`}>
                      {selectedEvaluation.grade}
                    </span>
                    <div>
                      <div className="text-xl">Score: {selectedEvaluation.overall_score}/100</div>
                      <div className="text-sm text-muted-foreground font-normal truncate max-w-md">
                        {selectedEvaluation.project_url}
                      </div>
                    </div>
                    {selectedEvaluation.awwwards_ready && (
                      <Badge className="bg-gradient-to-r from-amber-500 to-pink-500 text-white ml-auto">
                        ✨ Awwwards Ready
                      </Badge>
                    )}
                  </DialogTitle>
                </DialogHeader>

                <div className="space-y-6">
                  {/* Screenshot */}
                  {selectedEvaluation.screenshot_urls?.[0] && (
                    <div className="aspect-video bg-muted rounded-lg overflow-hidden">
                      <img 
                        src={selectedEvaluation.screenshot_urls[0]} 
                        alt="Screenshot"
                        className="w-full h-full object-contain"
                      />
                    </div>
                  )}

                  {/* Score Breakdown */}
                  <div className="grid grid-cols-2 md:grid-cols-3 gap-4">
                    <ScoreCard 
                      icon={<Layout className="h-4 w-4" />}
                      label="Layout"
                      score={selectedEvaluation.layout_score?.score || 0}
                      max={25}
                      notes={selectedEvaluation.layout_score?.notes}
                    />
                    <ScoreCard 
                      icon={<Palette className="h-4 w-4" />}
                      label="Color"
                      score={selectedEvaluation.color_score?.score || 0}
                      max={20}
                      notes={selectedEvaluation.color_score?.notes}
                    />
                    <ScoreCard 
                      icon={<Type className="h-4 w-4" />}
                      label="Typography"
                      score={selectedEvaluation.typography_score?.score || 0}
                      max={15}
                      notes={selectedEvaluation.typography_score?.notes}
                    />
                    <ScoreCard 
                      icon={<Wand2 className="h-4 w-4" />}
                      label="Polish"
                      score={selectedEvaluation.polish_score?.score || 0}
                      max={20}
                      notes={selectedEvaluation.polish_score?.notes}
                    />
                    <ScoreCard 
                      icon={<Image className="h-4 w-4" />}
                      label="Media"
                      score={selectedEvaluation.media_score?.score || 0}
                      max={10}
                      notes={selectedEvaluation.media_score?.notes}
                    />
                    <ScoreCard 
                      icon={<ExternalLink className="h-4 w-4" />}
                      label="UX"
                      score={selectedEvaluation.ux_score?.score || 0}
                      max={10}
                      notes={selectedEvaluation.ux_score?.notes}
                    />
                  </div>

                  {/* Strengths & Improvements */}
                  <div className="grid md:grid-cols-2 gap-4">
                    <div>
                      <h4 className="font-medium text-green-500 mb-2 flex items-center gap-2">
                        <ThumbsUp className="h-4 w-4" />
                        Strengths
                      </h4>
                      <ul className="space-y-1">
                        {selectedEvaluation.strengths.map((s, i) => (
                          <li key={i} className="text-sm flex items-start gap-2">
                            <span className="text-green-500">✓</span>
                            {s}
                          </li>
                        ))}
                      </ul>
                    </div>
                    <div>
                      <h4 className="font-medium text-amber-500 mb-2 flex items-center gap-2">
                        <Sparkles className="h-4 w-4" />
                        Improvements
                      </h4>
                      <ul className="space-y-1">
                        {selectedEvaluation.improvements.map((s, i) => (
                          <li key={i} className="text-sm flex items-start gap-2">
                            <span className="text-amber-500">→</span>
                            {s}
                          </li>
                        ))}
                      </ul>
                    </div>
                  </div>

                  {/* Quick Wins */}
                  {selectedEvaluation.quick_wins.length > 0 && (
                    <div>
                      <h4 className="font-medium text-blue-500 mb-2 flex items-center gap-2">
                        <Zap className="h-4 w-4" />
                        Quick Wins
                      </h4>
                      <ul className="space-y-1">
                        {selectedEvaluation.quick_wins.map((s, i) => (
                          <li key={i} className="text-sm flex items-start gap-2">
                            <span className="text-blue-500">⚡</span>
                            {s}
                          </li>
                        ))}
                      </ul>
                    </div>
                  )}

                  {/* Jade's Commentary */}
                  {selectedEvaluation.jade_commentary && (
                    <div className="bg-primary/10 p-4 rounded-lg">
                      <p className="text-sm italic">
                        "💎 {selectedEvaluation.jade_commentary}"
                      </p>
                      <span className="text-xs text-muted-foreground">— Jade</span>
                    </div>
                  )}

                  {/* Feedback */}
                  {selectedEvaluation.feedback_agreement === null && (
                    <div className="flex items-center justify-center gap-4 pt-4 border-t">
                      <span className="text-sm text-muted-foreground">Do you agree with this evaluation?</span>
                      <Button 
                        variant="outline" 
                        className="text-green-500"
                        onClick={() => {
                          handleFeedback(selectedEvaluation.id, true);
                          setShowEvalDialog(false);
                        }}
                      >
                        <ThumbsUp className="h-4 w-4 mr-2" />
                        Agree
                      </Button>
                      <Button 
                        variant="outline" 
                        className="text-red-500"
                        onClick={() => {
                          handleFeedback(selectedEvaluation.id, false);
                          setShowEvalDialog(false);
                        }}
                      >
                        <ThumbsDown className="h-4 w-4 mr-2" />
                        Disagree
                      </Button>
                    </div>
                  )}
                </div>
              </>
            )}
          </DialogContent>
        </Dialog>
      </div>
    </div>
  );
}

// Score Card Component
function ScoreCard({ icon, label, score, max, notes }: { 
  icon: React.ReactNode; 
  label: string; 
  score: number; 
  max: number;
  notes?: string;
}) {
  const percent = (score / max) * 100;
  const color = percent >= 80 ? 'text-green-500' : percent >= 60 ? 'text-amber-500' : 'text-red-500';
  
  return (
    <div className="bg-muted/50 p-3 rounded-lg">
      <div className="flex items-center justify-between mb-2">
        <div className="flex items-center gap-2 text-muted-foreground">
          {icon}
          <span className="text-sm">{label}</span>
        </div>
        <span className={`font-bold ${color}`}>{score}/{max}</span>
      </div>
      <Progress value={percent} className="h-1.5" />
      {notes && (
        <p className="text-xs text-muted-foreground mt-2 line-clamp-2">{notes}</p>
      )}
    </div>
  );
}
