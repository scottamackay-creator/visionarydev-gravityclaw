import React, { useEffect, useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Progress } from '@/components/ui/progress';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { useEggburt, EggburtStatus, AgentReview, QualityStandard } from '@/hooks/useEggburt';
import { Crown, Users, Target, TrendingUp, Star, AlertTriangle, CheckCircle } from 'lucide-react';
import { toast } from 'sonner';

const EggburtDashboard = () => {
  const { loading, getStatus, getAgentRankings, getStandards, getCohorts, reviewAgent } = useEggburt();
  const [status, setStatus] = useState<EggburtStatus | null>(null);
  const [rankings, setRankings] = useState<AgentReview[]>([]);
  const [standards, setStandards] = useState<QualityStandard[]>([]);
  const [cohorts, setCohorts] = useState<Record<string, any[]>>({});

  useEffect(() => {
    loadData();
  }, []);

  const loadData = async () => {
    try {
      const [statusData, rankingsData, standardsData, cohortsData] = await Promise.all([
        getStatus(),
        getAgentRankings(),
        getStandards(),
        getCohorts()
      ]);
      setStatus(statusData);
      setRankings(rankingsData);
      setStandards(standardsData);
      setCohorts(cohortsData);
    } catch (error) {
      console.error('Error loading Eggburt data:', error);
    }
  };

  const handleReviewAgent = async (agentId: string) => {
    try {
      await reviewAgent(agentId);
      toast.success('Agent review completed');
      loadData();
    } catch (error) {
      toast.error('Failed to review agent');
    }
  };

  const getScoreColor = (score: number) => {
    if (score >= 90) return 'text-emerald-500';
    if (score >= 80) return 'text-blue-500';
    if (score >= 70) return 'text-yellow-500';
    if (score >= 60) return 'text-orange-500';
    return 'text-red-500';
  };

  const getGradeFromScore = (score: number) => {
    if (score >= 95) return 'A+';
    if (score >= 90) return 'A';
    if (score >= 85) return 'A-';
    if (score >= 80) return 'B+';
    if (score >= 75) return 'B';
    if (score >= 70) return 'B-';
    if (score >= 65) return 'C+';
    if (score >= 60) return 'C';
    return 'D';
  };

  return (
    <div className="container mx-auto p-6 space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-4">
          <div className="w-16 h-16 rounded-full bg-gradient-to-br from-amber-500 to-orange-600 flex items-center justify-center">
            <Crown className="w-8 h-8 text-white" />
          </div>
          <div>
            <h1 className="text-3xl font-bold">Eggburt - Quality Director</h1>
            <p className="text-muted-foreground">"Good enough is the enemy of great."</p>
          </div>
        </div>
        {status && (
          <Badge variant="outline" className="text-lg px-4 py-2">
            {status.stage_label.label}
          </Badge>
        )}
      </div>

      {/* Stats Cards */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <Card>
          <CardContent className="pt-6">
            <div className="flex items-center gap-4">
              <Users className="w-8 h-8 text-blue-500" />
              <div>
                <p className="text-2xl font-bold">{status?.reviews_completed || 0}</p>
                <p className="text-sm text-muted-foreground">Reviews Completed</p>
              </div>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="pt-6">
            <div className="flex items-center gap-4">
              <Target className="w-8 h-8 text-purple-500" />
              <div>
                <p className="text-2xl font-bold">{status?.standards_count || 0}</p>
                <p className="text-sm text-muted-foreground">Quality Standards</p>
              </div>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="pt-6">
            <div className="flex items-center gap-4">
              <TrendingUp className="w-8 h-8 text-emerald-500" />
              <div>
                <p className="text-2xl font-bold">{status?.competitors_analyzed || 0}</p>
                <p className="text-sm text-muted-foreground">Competitors Analyzed</p>
              </div>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="pt-6">
            <div className="flex items-center gap-4">
              <Star className="w-8 h-8 text-amber-500" />
              <div>
                <p className="text-2xl font-bold">{Object.keys(cohorts).length * 3}</p>
                <p className="text-sm text-muted-foreground">Agent Cohorts</p>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      <Tabs defaultValue="rankings" className="w-full">
        <TabsList>
          <TabsTrigger value="rankings">Agent Rankings</TabsTrigger>
          <TabsTrigger value="cohorts">Cohorts</TabsTrigger>
          <TabsTrigger value="standards">Quality Standards</TabsTrigger>
        </TabsList>

        <TabsContent value="rankings" className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle>Agent Performance Rankings</CardTitle>
            </CardHeader>
            <CardContent>
              {rankings.length === 0 ? (
                <p className="text-muted-foreground text-center py-8">No reviews yet. Review agents to see rankings.</p>
              ) : (
                <div className="space-y-4">
                  {rankings.map((review, index) => (
                    <div key={review.id} className="flex items-center gap-4 p-4 border rounded-lg">
                      <div className="w-8 h-8 rounded-full bg-muted flex items-center justify-center font-bold">
                        {index + 1}
                      </div>
                      <div className="flex-1">
                        <p className="font-medium">{review.reviewed_agent_name}</p>
                        <p className="text-sm text-muted-foreground">{review.eggburt_commentary}</p>
                      </div>
                      <div className="text-right">
                        <p className={`text-2xl font-bold ${getScoreColor(review.overall_score)}`}>
                          {getGradeFromScore(review.overall_score)}
                        </p>
                        <p className="text-sm text-muted-foreground">{review.overall_score.toFixed(1)}%</p>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="cohorts" className="space-y-4">
          {Object.entries(cohorts).map(([baseType, agents]) => (
            <Card key={baseType}>
              <CardHeader>
                <CardTitle className="capitalize">{baseType.replace(/_/g, ' ')}</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                  {agents.map((agent: any) => (
                    <div key={agent.id} className="p-4 border rounded-lg space-y-2">
                      <div className="flex items-center justify-between">
                        <p className="font-medium">{agent.name}</p>
                        <Badge variant="outline">{agent.evolution_stage}</Badge>
                      </div>
                      <p className="text-sm text-muted-foreground">{agent.description}</p>
                      <div className="flex items-center gap-2 text-sm">
                        <span>Focus:</span>
                        <Badge variant="secondary">{agent.behavior_config?.focus || 'general'}</Badge>
                      </div>
                      <Button 
                        size="sm" 
                        variant="outline" 
                        className="w-full mt-2"
                        onClick={() => handleReviewAgent(agent.id)}
                        disabled={loading}
                      >
                        Review Agent
                      </Button>
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>
          ))}
        </TabsContent>

        <TabsContent value="standards" className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle>Quality Standards</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                {standards.map((standard) => (
                  <div key={standard.id} className="p-4 border rounded-lg space-y-3">
                    <div className="flex items-center justify-between">
                      <div>
                        <p className="font-medium">{standard.standard_name}</p>
                        <Badge variant="outline" className="capitalize">{standard.standard_category}</Badge>
                      </div>
                    </div>
                    <p className="text-sm text-muted-foreground">{standard.description}</p>
                    <div className="grid grid-cols-3 gap-4 text-sm">
                      <div className="flex items-center gap-2">
                        <AlertTriangle className="w-4 h-4 text-orange-500" />
                        <span>Min: {standard.minimum_score}%</span>
                      </div>
                      <div className="flex items-center gap-2">
                        <CheckCircle className="w-4 h-4 text-blue-500" />
                        <span>Target: {standard.target_score}%</span>
                      </div>
                      <div className="flex items-center gap-2">
                        <Star className="w-4 h-4 text-amber-500" />
                        <span>Elite: {standard.elite_score}%</span>
                      </div>
                    </div>
                    <Progress value={standard.target_score} className="h-2" />
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  );
};

export default EggburtDashboard;
