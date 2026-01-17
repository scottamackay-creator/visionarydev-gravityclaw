import { Link } from "react-router-dom";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Scale, Shield, ArrowRight, AlertTriangle, CheckCircle } from "lucide-react";
import { useLegalAudit } from "@/hooks/useLegalAudit";
import { motion } from "framer-motion";

interface ComplianceWidgetProps {
  compact?: boolean;
}

export function ComplianceWidget({ compact = false }: ComplianceWidgetProps) {
  const { latestAudit, isRunning, runAudit } = useLegalAudit();

  const getScoreColor = (score: number | null) => {
    if (score === null) return "text-muted-foreground";
    if (score >= 80) return "text-green-500";
    if (score >= 60) return "text-yellow-500";
    return "text-red-500";
  };

  const getScoreIcon = (score: number | null) => {
    if (score === null) return <Scale className="h-5 w-5 text-muted-foreground" />;
    if (score >= 80) return <CheckCircle className="h-5 w-5 text-green-500" />;
    return <AlertTriangle className="h-5 w-5 text-yellow-500" />;
  };

  const handleQuickScan = () => {
    runAudit({ region: "EU" });
  };

  if (compact) {
    return (
      <Card className="bg-gradient-to-br from-blue-500/5 to-cyan-500/5 border-blue-500/20">
        <CardHeader className="pb-2">
          <CardTitle className="text-sm font-medium flex items-center gap-2">
            <Scale className="h-4 w-4 text-blue-500" />
            <span className="bg-gradient-to-r from-blue-400 to-cyan-400 bg-clip-text text-transparent">
              Agent Lex
            </span>
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-3">
          {latestAudit ? (
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                {getScoreIcon(latestAudit.score)}
                <span className={`text-2xl font-bold ${getScoreColor(latestAudit.score)}`}>
                  {latestAudit.score ?? "--"}%
                </span>
              </div>
              <Badge variant="outline" className="text-xs border-blue-500/30 text-blue-400">
                {latestAudit.region}
              </Badge>
            </div>
          ) : (
            <p className="text-sm text-muted-foreground">No audits yet</p>
          )}
          
          <div className="flex gap-2">
            <Button
              size="sm"
              variant="outline"
              className="flex-1 text-xs border-blue-500/30 hover:bg-blue-500/10 hover:text-blue-400"
              onClick={handleQuickScan}
              disabled={isRunning}
            >
              {isRunning ? "Scanning..." : "Quick Scan"}
            </Button>
            <Button
              size="sm"
              variant="ghost"
              className="text-xs text-blue-400 hover:text-blue-300"
              asChild
            >
              <Link to="/admin/legal">
                <ArrowRight className="h-3 w-3" />
              </Link>
            </Button>
          </div>
        </CardContent>
      </Card>
    );
  }

  return (
    <motion.div
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.3 }}
    >
      <Card className="bg-gradient-to-br from-blue-500/10 via-cyan-500/5 to-teal-500/10 border-blue-500/20 overflow-hidden">
        <div className="absolute inset-0 bg-gradient-to-br from-blue-500/5 to-transparent pointer-events-none" />
        
        <CardHeader className="relative pb-2">
          <div className="flex items-center justify-between">
            <CardTitle className="flex items-center gap-3">
              <div className="p-2 bg-gradient-to-br from-blue-500/20 to-cyan-500/20 rounded-lg border border-blue-500/30">
                <Scale className="h-5 w-5 text-blue-500" />
              </div>
              <div>
                <span className="bg-gradient-to-r from-blue-400 via-cyan-400 to-teal-400 bg-clip-text text-transparent font-bold">
                  Legal Compliance
                </span>
                <p className="text-xs text-muted-foreground font-normal">Powered by Agent Lex</p>
              </div>
            </CardTitle>
            <Badge variant="outline" className="border-blue-500/30 text-blue-400 bg-blue-500/5">
              <Shield className="h-3 w-3 mr-1" />
              GDPR
            </Badge>
          </div>
        </CardHeader>

        <CardContent className="relative space-y-4">
          {latestAudit ? (
            <>
              <div className="flex items-center gap-4">
                <div className="flex-1">
                  <div className="flex items-baseline gap-2">
                    {getScoreIcon(latestAudit.score)}
                    <span className={`text-4xl font-bold ${getScoreColor(latestAudit.score)}`}>
                      {latestAudit.score ?? "--"}
                    </span>
                    <span className="text-lg text-muted-foreground">/ 100</span>
                  </div>
                  <p className="text-sm text-muted-foreground mt-1">
                    {latestAudit.findings?.length || 0} findings • Last scan {new Date(latestAudit.created_at).toLocaleDateString()}
                  </p>
                </div>
              </div>

              {latestAudit.findings && latestAudit.findings.length > 0 && (
                <div className="flex flex-wrap gap-2">
                  {latestAudit.findings.slice(0, 3).map((finding, i) => (
                    <Badge 
                      key={i} 
                      variant="outline" 
                      className={`text-xs ${
                        finding.severity === 'critical' ? 'border-red-500/50 text-red-400' :
                        finding.severity === 'high' ? 'border-orange-500/50 text-orange-400' :
                        'border-yellow-500/50 text-yellow-400'
                      }`}
                    >
                      {finding.requirement?.slice(0, 20)}...
                    </Badge>
                  ))}
                </div>
              )}
            </>
          ) : (
            <div className="text-center py-4">
              <Scale className="h-10 w-10 text-blue-500/30 mx-auto mb-2" />
              <p className="text-muted-foreground text-sm">No compliance audits yet</p>
              <p className="text-xs text-muted-foreground">Run your first scan to check GDPR, CCPA & more</p>
            </div>
          )}

          <div className="flex gap-2">
            <Button
              className="flex-1 bg-gradient-to-r from-blue-500 to-cyan-500 hover:from-blue-600 hover:to-cyan-600 text-white"
              onClick={handleQuickScan}
              disabled={isRunning}
            >
              {isRunning ? (
                <>
                  <Scale className="h-4 w-4 mr-2 animate-pulse" />
                  Scanning...
                </>
              ) : (
                <>
                  <Scale className="h-4 w-4 mr-2" />
                  {latestAudit ? "Re-scan" : "Run First Scan"}
                </>
              )}
            </Button>
            <Button variant="outline" className="border-blue-500/30 hover:bg-blue-500/10" asChild>
              <Link to="/admin/legal">
                View Details
                <ArrowRight className="h-4 w-4 ml-2" />
              </Link>
            </Button>
          </div>
        </CardContent>
      </Card>
    </motion.div>
  );
}
