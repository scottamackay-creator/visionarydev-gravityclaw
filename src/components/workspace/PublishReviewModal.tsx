import { useState, useEffect } from 'react';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Progress } from '@/components/ui/progress';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent } from '@/components/ui/card';
import { ScrollArea } from '@/components/ui/scroll-area';
import { 
  CheckCircle2, 
  XCircle, 
  AlertTriangle, 
  Clock, 
  Shield, 
  Eye, 
  Scale, 
  Palette, 
  Zap, 
  Globe, 
  Code, 
  Users,
  Loader2,
  AlertCircle,
  ArrowRight
} from 'lucide-react';
import { useReviewBoard, AgentReport } from '@/hooks/useReviewBoard';
import { motion, AnimatePresence } from 'framer-motion';

interface PublishReviewModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  sessionId: string;
  onPublishAnyway: () => void;
  onReviewComplete: (approved: boolean) => void;
}

const AGENT_ICONS: Record<string, typeof Shield> = {
  alexander: Shield,
  lumen: Eye,
  suezen: Scale,
  jade: Palette,
  miles: Zap,
  phoenix: Globe,
  gabriel: Code,
  echo: Users
};

const AGENT_COLORS: Record<string, string> = {
  alexander: 'text-green-500',
  lumen: 'text-cyan-500',
  suezen: 'text-indigo-500',
  jade: 'text-pink-500',
  miles: 'text-amber-500',
  phoenix: 'text-orange-500',
  gabriel: 'text-blue-500',
  echo: 'text-violet-500'
};

function AgentReviewCard({ report }: { report: AgentReport }) {
  const Icon = AGENT_ICONS[report.agent_id] || Code;
  const color = AGENT_COLORS[report.agent_id] || 'text-muted-foreground';

  const getStatusIcon = () => {
    switch (report.status) {
      case 'completed':
        return report.passed 
          ? <CheckCircle2 className="w-4 h-4 text-green-500" />
          : <AlertTriangle className="w-4 h-4 text-amber-500" />;
      case 'reviewing':
        return <Loader2 className="w-4 h-4 animate-spin text-primary" />;
      case 'error':
        return <XCircle className="w-4 h-4 text-destructive" />;
      default:
        return <Clock className="w-4 h-4 text-muted-foreground" />;
    }
  };

  return (
    <motion.div
      initial={{ opacity: 0, scale: 0.95 }}
      animate={{ opacity: 1, scale: 1 }}
      transition={{ duration: 0.2 }}
    >
      <Card className={`transition-all ${report.status === 'reviewing' ? 'ring-2 ring-primary/50' : ''}`}>
        <CardContent className="p-3">
          <div className="flex items-center gap-3">
            <div className={`p-2 rounded-lg bg-muted ${color}`}>
              <Icon className="w-4 h-4" />
            </div>
            <div className="flex-1 min-w-0">
              <p className="text-sm font-medium truncate">{report.agent_name}</p>
              <div className="flex items-center gap-2">
                {getStatusIcon()}
                <span className="text-xs text-muted-foreground capitalize">
                  {report.status}
                </span>
                {report.score !== null && report.score !== undefined && (
                  <Badge variant="outline" className="text-xs">
                    {report.score.toFixed(0)}%
                  </Badge>
                )}
              </div>
            </div>
            {report.status === 'completed' && (
              <div className="text-right">
                {(report.blocking_issues?.length || 0) > 0 && (
                  <Badge variant="destructive" className="text-xs">
                    {report.blocking_issues?.length} blocking
                  </Badge>
                )}
                {(report.warnings?.length || 0) > 0 && (
                  <Badge variant="outline" className="text-xs ml-1 border-amber-500 text-amber-500">
                    {report.warnings?.length} warnings
                  </Badge>
                )}
              </div>
            )}
          </div>
        </CardContent>
      </Card>
    </motion.div>
  );
}

export function PublishReviewModal({
  open,
  onOpenChange,
  sessionId,
  onPublishAnyway,
  onReviewComplete
}: PublishReviewModalProps) {
  const { 
    session, 
    reports, 
    progress, 
    isComplete, 
    bypassReview, 
    loading 
  } = useReviewBoard(sessionId);

  const [bypassing, setBypassing] = useState(false);

  // Notify parent when review completes
  useEffect(() => {
    if (isComplete && session) {
      onReviewComplete(session.publish_approved);
    }
  }, [isComplete, session, onReviewComplete]);

  const handlePublishAnyway = async () => {
    setBypassing(true);
    try {
      await bypassReview(sessionId, undefined, 'User chose to publish anyway');
      onPublishAnyway();
    } finally {
      setBypassing(false);
    }
  };

  const totalBlocking = reports.reduce((sum, r) => sum + (r.blocking_issues?.length || 0), 0);
  const totalWarnings = reports.reduce((sum, r) => sum + (r.warnings?.length || 0), 0);

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-2xl max-h-[80vh]">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            {isComplete ? (
              session?.publish_approved ? (
                <>
                  <CheckCircle2 className="w-5 h-5 text-green-500" />
                  Review Complete - Ready to Publish
                </>
              ) : (
                <>
                  <AlertCircle className="w-5 h-5 text-amber-500" />
                  Review Complete - Issues Found
                </>
              )
            ) : (
              <>
                <Loader2 className="w-5 h-5 animate-spin" />
                Quality Review in Progress
              </>
            )}
          </DialogTitle>
          <DialogDescription>
            Our AI team is reviewing your project for quality, security, and compliance.
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-4">
          {/* Progress bar */}
          <div className="space-y-2">
            <div className="flex justify-between text-sm">
              <span className="text-muted-foreground">Review Progress</span>
              <span className="font-medium">{progress}%</span>
            </div>
            <Progress value={progress} className="h-2" />
          </div>

          {/* Agent reports grid */}
          <ScrollArea className="h-[300px] pr-4">
            <div className="grid grid-cols-2 gap-2">
              <AnimatePresence>
                {reports.map((report) => (
                  <AgentReviewCard key={report.id} report={report} />
                ))}
              </AnimatePresence>
            </div>

            {/* Final verdict when complete */}
            {isComplete && session && (
              <motion.div
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                className="mt-4"
              >
                <Card className={`border-2 ${session.publish_approved ? 'border-green-500/50 bg-green-500/5' : 'border-amber-500/50 bg-amber-500/5'}`}>
                  <CardContent className="p-4">
                    <div className="flex items-start gap-3">
                      <div className={`p-2 rounded-full ${session.publish_approved ? 'bg-green-500/20' : 'bg-amber-500/20'}`}>
                        {session.publish_approved ? (
                          <CheckCircle2 className="w-5 h-5 text-green-500" />
                        ) : (
                          <AlertTriangle className="w-5 h-5 text-amber-500" />
                        )}
                      </div>
                      <div className="flex-1">
                        <h4 className="font-semibold">
                          {session.publish_approved ? 'Approved for Publishing' : 'Issues Need Attention'}
                        </h4>
                        <p className="text-sm text-muted-foreground mt-1">
                          {session.eggburt_final_verdict || (
                            session.publish_approved 
                              ? 'Your project meets our quality standards and is ready to publish.'
                              : `Found ${totalBlocking} blocking issue(s) and ${totalWarnings} warning(s) that should be addressed.`
                          )}
                        </p>
                        {session.overall_score !== null && (
                          <div className="flex items-center gap-4 mt-2">
                            <Badge variant="outline" className="text-lg">
                              Score: {session.overall_score?.toFixed(0)}%
                            </Badge>
                            {session.overall_grade && (
                              <Badge variant="secondary" className="text-lg">
                                Grade: {session.overall_grade}
                              </Badge>
                            )}
                          </div>
                        )}
                      </div>
                    </div>
                  </CardContent>
                </Card>
              </motion.div>
            )}
          </ScrollArea>
        </div>

        <DialogFooter className="flex-col sm:flex-row gap-2">
          {!isComplete && (
            <Button 
              variant="outline" 
              onClick={handlePublishAnyway}
              disabled={bypassing || loading}
            >
              {bypassing ? <Loader2 className="w-4 h-4 mr-2 animate-spin" /> : null}
              Publish Anyway
            </Button>
          )}
          
          {isComplete && !session?.publish_approved && (
            <Button 
              variant="outline" 
              onClick={handlePublishAnyway}
              disabled={bypassing || loading}
            >
              {bypassing ? <Loader2 className="w-4 h-4 mr-2 animate-spin" /> : null}
              Publish Anyway
            </Button>
          )}

          {isComplete && session?.publish_approved && (
            <Button onClick={() => onReviewComplete(true)}>
              Publish Now
              <ArrowRight className="w-4 h-4 ml-2" />
            </Button>
          )}

          <Button variant="ghost" onClick={() => onOpenChange(false)}>
            {isComplete ? 'Close' : 'Cancel'}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
