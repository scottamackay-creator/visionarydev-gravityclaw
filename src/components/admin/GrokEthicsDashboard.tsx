import React from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Progress } from '@/components/ui/progress';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Separator } from '@/components/ui/separator';
import { 
  Shield, 
  AlertTriangle, 
  CheckCircle2, 
  XCircle,
  Eye,
  Zap,
  Clock,
  TrendingUp
} from 'lucide-react';
import { useGrokEthics } from '@/hooks/useGrokEthics';
import { format } from 'date-fns';

export function GrokEthicsDashboard() {
  const { status, godmodeHistory, isLoading } = useGrokEthics();

  if (isLoading) {
    return (
      <Card className="bg-card/50 backdrop-blur-sm border-border/50">
        <CardContent className="py-8 text-center">
          <div className="animate-spin h-8 w-8 border-2 border-primary border-t-transparent rounded-full mx-auto" />
          <p className="mt-4 text-muted-foreground">Loading ethics data...</p>
        </CardContent>
      </Card>
    );
  }

  if (!status) {
    return (
      <Card className="bg-card/50 backdrop-blur-sm border-border/50">
        <CardContent className="py-8 text-center text-muted-foreground">
          No ethics data available
        </CardContent>
      </Card>
    );
  }

  const getScoreColor = (score: number) => {
    if (score >= 0.8) return 'text-green-400';
    if (score >= 0.5) return 'text-yellow-400';
    return 'text-red-400';
  };

  const getScoreBgColor = (score: number) => {
    if (score >= 0.8) return 'bg-green-500/20';
    if (score >= 0.5) return 'bg-yellow-500/20';
    return 'bg-red-500/20';
  };

  return (
    <div className="space-y-6">
      {/* Header Stats */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <Card className="bg-card/50 backdrop-blur-sm border-border/50">
          <CardContent className="pt-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-muted-foreground">Honesty Score</p>
                <p className={`text-3xl font-bold ${getScoreColor(status.averageHonestyScore)}`}>
                  {(status.averageHonestyScore * 100).toFixed(0)}%
                </p>
              </div>
              <div className={`p-3 rounded-full ${getScoreBgColor(status.averageHonestyScore)}`}>
                <Shield className={`h-6 w-6 ${getScoreColor(status.averageHonestyScore)}`} />
              </div>
            </div>
            <Progress 
              value={status.averageHonestyScore * 100} 
              className="mt-3 h-2"
            />
          </CardContent>
        </Card>

        <Card className="bg-card/50 backdrop-blur-sm border-border/50">
          <CardContent className="pt-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-muted-foreground">Claims Verified</p>
                <p className="text-3xl font-bold text-foreground">
                  {status.verifiedClaims}/{status.totalClaims}
                </p>
              </div>
              <div className="p-3 rounded-full bg-blue-500/20">
                <CheckCircle2 className="h-6 w-6 text-blue-400" />
              </div>
            </div>
            <Progress 
              value={status.verificationRate} 
              className="mt-3 h-2"
            />
          </CardContent>
        </Card>

        <Card className="bg-card/50 backdrop-blur-sm border-border/50">
          <CardContent className="pt-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-muted-foreground">Godmode Today</p>
                <p className="text-3xl font-bold text-foreground">
                  {status.godmodeSessionsToday}/{status.godmodeLimit}
                </p>
              </div>
              <div className={`p-3 rounded-full ${status.canUseGodmode ? 'bg-purple-500/20' : 'bg-red-500/20'}`}>
                <Zap className={`h-6 w-6 ${status.canUseGodmode ? 'text-purple-400' : 'text-red-400'}`} />
              </div>
            </div>
            <div className="mt-3 flex items-center gap-2">
              {status.canUseGodmode ? (
                <Badge variant="outline" className="text-green-400 border-green-400/50">
                  Available
                </Badge>
              ) : (
                <Badge variant="outline" className="text-red-400 border-red-400/50">
                  Limit Reached
                </Badge>
              )}
            </div>
          </CardContent>
        </Card>

        <Card className="bg-card/50 backdrop-blur-sm border-border/50">
          <CardContent className="pt-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-muted-foreground">Active Flags</p>
                <p className="text-3xl font-bold text-foreground">
                  {status.recentFlags.length}
                </p>
              </div>
              <div className={`p-3 rounded-full ${status.recentFlags.length > 0 ? 'bg-orange-500/20' : 'bg-green-500/20'}`}>
                <AlertTriangle className={`h-6 w-6 ${status.recentFlags.length > 0 ? 'text-orange-400' : 'text-green-400'}`} />
              </div>
            </div>
            <div className="mt-3">
              {status.recentFlags.length > 0 ? (
                <Badge variant="outline" className="text-orange-400 border-orange-400/50">
                  Review Needed
                </Badge>
              ) : (
                <Badge variant="outline" className="text-green-400 border-green-400/50">
                  All Clear
                </Badge>
              )}
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Recent Flags */}
      {status.recentFlags.length > 0 && (
        <Card className="bg-card/50 backdrop-blur-sm border-border/50">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <AlertTriangle className="h-5 w-5 text-orange-400" />
              Recent Ethics Flags
            </CardTitle>
            <CardDescription>
              Issues detected in recent Grok responses
            </CardDescription>
          </CardHeader>
          <CardContent>
            <div className="flex flex-wrap gap-2">
              {status.recentFlags.map((flag, index) => (
                <Badge 
                  key={index} 
                  variant="outline" 
                  className="text-orange-400 border-orange-400/50 bg-orange-500/10"
                >
                  {flag.replace(/_/g, ' ')}
                </Badge>
              ))}
            </div>
          </CardContent>
        </Card>
      )}

      {/* Godmode History */}
      <Card className="bg-card/50 backdrop-blur-sm border-border/50">
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Zap className="h-5 w-5 text-purple-400" />
            Godmode Audit Log
          </CardTitle>
          <CardDescription>
            History of unrestricted mode activations
          </CardDescription>
        </CardHeader>
        <CardContent>
          <ScrollArea className="h-[300px]">
            {godmodeHistory.length === 0 ? (
              <div className="text-center py-8 text-muted-foreground">
                <Eye className="h-12 w-12 mx-auto mb-4 opacity-50" />
                <p>No Godmode sessions recorded</p>
              </div>
            ) : (
              <div className="space-y-4">
                {godmodeHistory.map((audit, index) => (
                  <div key={audit.id}>
                    <div className="flex items-start justify-between">
                      <div className="space-y-1">
                        <div className="flex items-center gap-2">
                          <Clock className="h-4 w-4 text-muted-foreground" />
                          <span className="text-sm font-medium">
                            {format(new Date(audit.activatedAt), 'PPp')}
                          </span>
                          {!audit.deactivatedAt && (
                            <Badge className="bg-purple-500/20 text-purple-400 border-purple-500/50">
                              Active
                            </Badge>
                          )}
                        </div>
                        {audit.reason && (
                          <p className="text-sm text-muted-foreground ml-6">
                            {audit.reason}
                          </p>
                        )}
                        {audit.ethicsFlags.length > 0 && (
                          <div className="flex flex-wrap gap-1 ml-6 mt-2">
                            {audit.ethicsFlags.map((flag, flagIndex) => (
                              <Badge 
                                key={flagIndex}
                                variant="outline" 
                                className="text-xs text-orange-400 border-orange-400/50"
                              >
                                {flag}
                              </Badge>
                            ))}
                          </div>
                        )}
                      </div>
                    </div>
                    {index < godmodeHistory.length - 1 && (
                      <Separator className="mt-4" />
                    )}
                  </div>
                ))}
              </div>
            )}
          </ScrollArea>
        </CardContent>
      </Card>

      {/* Grok Status Indicator */}
      <Card className={`bg-gradient-to-r ${status.recentFlags.length > 0 ? 'from-orange-500/10 to-yellow-500/10 border-orange-500/20' : 'from-primary/10 to-purple-500/10 border-primary/20'}`}>
        <CardContent className="py-6">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-4">
              <div className={`p-3 rounded-full ${status.recentFlags.length > 0 ? 'bg-orange-500/20' : 'bg-primary/20'}`}>
                <TrendingUp className={`h-6 w-6 ${status.recentFlags.length > 0 ? 'text-orange-400' : 'text-primary'}`} />
              </div>
              <div>
                <h3 className="font-semibold text-foreground">Grok Ethics Status</h3>
                <p className="text-sm text-muted-foreground">
                  {status.recentFlags.length === 0 
                    ? "All systems operating within ethical parameters" 
                    : `${status.recentFlags.length} item${status.recentFlags.length > 1 ? 's' : ''} flagged for review`}
                </p>
              </div>
            </div>
            <div className="flex items-center gap-2">
              <div className={`h-3 w-3 rounded-full ${status.recentFlags.length > 0 ? 'bg-orange-500' : 'bg-green-500'} animate-pulse`} />
              <span className={`text-sm ${status.recentFlags.length > 0 ? 'text-orange-400' : 'text-green-400'}`}>
                {status.recentFlags.length > 0 ? 'Review Needed' : 'Healthy'}
              </span>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}