import { useState, useEffect } from "react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { ScrollArea } from "@/components/ui/scroll-area";
import { toast } from "sonner";
import { 
  Bug, 
  CheckCircle2, 
  XCircle, 
  AlertCircle,
  Clock,
  ExternalLink,
  Award
} from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";
import { formatDistanceToNow } from "date-fns";

interface BugReport {
  id: string;
  reporterId: string;
  title: string;
  description: string;
  stepsToReproduce: string | null;
  expectedBehavior: string | null;
  actualBehavior: string | null;
  severity: string | null;
  affectedArea: string | null;
  screenshotUrl: string | null;
  status: string | null;
  createdAt: string;
  reporterName: string | null;
  reporterEmail: string | null;
}

const SEVERITY_REWARDS = {
  critical: { credits: 500, xp: 500 },
  high: { credits: 200, xp: 200 },
  medium: { credits: 50, xp: 100 },
  low: { credits: 10, xp: 25 },
  duplicate: { credits: 5, xp: 10 }
};

export function BugReviewQueue() {
  const { user } = useAuth();
  const [bugs, setBugs] = useState<BugReport[]>([]);
  const [loading, setLoading] = useState(true);
  const [filterStatus, setFilterStatus] = useState<string>("pending");
  const [selectedBug, setSelectedBug] = useState<BugReport | null>(null);
  const [reviewNotes, setReviewNotes] = useState("");
  const [reviewAction, setReviewAction] = useState<string>("");

  useEffect(() => {
    fetchBugs();
  }, [filterStatus]);

  const fetchBugs = async () => {
    setLoading(true);
    let query = supabase
      .from('bug_reports')
      .select(`
        *,
        profiles!bug_reports_reporter_id_fkey(display_name, email)
      `)
      .order('created_at', { ascending: false });

    if (filterStatus !== 'all') {
      query = query.eq('status', filterStatus);
    }

    const { data, error } = await query;

    if (error) {
      console.error('Error fetching bugs:', error);
      setLoading(false);
      return;
    }

    setBugs((data || []).map(b => ({
      id: b.id,
      reporterId: b.reporter_id,
      title: b.title,
      description: b.description,
      stepsToReproduce: b.steps_to_reproduce,
      expectedBehavior: b.expected_behavior,
      actualBehavior: b.actual_behavior,
      severity: b.severity,
      affectedArea: b.affected_area,
      screenshotUrl: b.screenshot_url,
      status: b.status,
      createdAt: b.created_at,
      reporterName: (b.profiles as { display_name?: string | null })?.display_name || null,
      reporterEmail: (b.profiles as { email?: string | null })?.email || null
    })));
    setLoading(false);
  };

  const handleReview = async (action: string, severity?: string) => {
    if (!selectedBug || !user) return;

    const finalSeverity = severity || selectedBug.severity || 'low';
    const rewards = SEVERITY_REWARDS[finalSeverity as keyof typeof SEVERITY_REWARDS] || SEVERITY_REWARDS.low;

    // Update bug status
    const { error: updateError } = await supabase
      .from('bug_reports')
      .update({
        status: action,
        severity: finalSeverity,
        reviewer_id: user.id,
        reviewed_at: new Date().toISOString(),
        reviewer_notes: reviewNotes,
        credits_awarded: action === 'confirmed' ? rewards.credits : (action === 'duplicate' ? 5 : 0),
        xp_awarded: action === 'confirmed' ? rewards.xp : (action === 'duplicate' ? 10 : 0)
      })
      .eq('id', selectedBug.id);

    if (updateError) {
      toast.error('Failed to update bug report');
      return;
    }

    // Award credits if confirmed or duplicate
    if (action === 'confirmed' || action === 'duplicate') {
      const creditAmount = action === 'confirmed' ? rewards.credits : 5;
      const xpAmount = action === 'confirmed' ? rewards.xp : 10;
      
      await supabase
        .from('credit_transactions')
        .insert({
          user_id: selectedBug.reporterId,
          amount: creditAmount,
          type: 'bug_bounty',
          description: `Bug bounty: ${selectedBug.title} (${finalSeverity})`,
          metadata: { bug_id: selectedBug.id, severity: finalSeverity }
        });

      // SECURITY: Use Edge Function instead of direct RPC call
      // This ensures only admins can add credits (verified server-side)
      await supabase.functions.invoke('add-credits', {
        body: {
          user_id: selectedBug.reporterId,
          amount: creditAmount,
          type: 'bug_bounty',
          description: `Bug bounty reward for ${finalSeverity} bug`
        }
      });

      // Update user XP points
      const { data: currentProfile } = await supabase
        .from('profiles')
        .select('xp_points')
        .eq('user_id', selectedBug.reporterId)
        .single();
      
      if (currentProfile) {
        await supabase
          .from('profiles')
          .update({ xp_points: (currentProfile.xp_points || 0) + xpAmount })
          .eq('user_id', selectedBug.reporterId);
      }
    }

    toast.success(`Bug ${action === 'confirmed' ? 'confirmed' : action === 'duplicate' ? 'marked as duplicate' : 'rejected'}`);
    setSelectedBug(null);
    setReviewNotes("");
    setReviewAction("");
    fetchBugs();
  };

  const getSeverityColor = (severity: string) => {
    switch (severity) {
      case 'critical': return 'bg-red-500/10 text-red-500 border-red-500/30';
      case 'high': return 'bg-orange-500/10 text-orange-500 border-orange-500/30';
      case 'medium': return 'bg-amber-500/10 text-amber-500 border-amber-500/30';
      default: return 'bg-muted text-muted-foreground';
    }
  };

  const getStatusIcon = (status: string) => {
    switch (status) {
      case 'confirmed': return <CheckCircle2 className="w-4 h-4 text-green-500" />;
      case 'rejected':
      case 'wontfix': return <XCircle className="w-4 h-4 text-red-500" />;
      case 'duplicate': return <AlertCircle className="w-4 h-4 text-amber-500" />;
      default: return <Clock className="w-4 h-4 text-muted-foreground" />;
    }
  };

  const pendingCount = bugs.filter(b => b.status === 'pending').length;

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-2xl font-bold flex items-center gap-2">
            <Bug className="w-6 h-6 text-cyan-500" />
            Bug Review Queue
          </h2>
          <p className="text-muted-foreground">
            {pendingCount} pending reviews
          </p>
        </div>
        <Select value={filterStatus} onValueChange={setFilterStatus}>
          <SelectTrigger className="w-[180px]">
            <SelectValue placeholder="Filter by status" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All Reports</SelectItem>
            <SelectItem value="pending">Pending</SelectItem>
            <SelectItem value="confirmed">Confirmed</SelectItem>
            <SelectItem value="duplicate">Duplicate</SelectItem>
            <SelectItem value="rejected">Rejected</SelectItem>
          </SelectContent>
        </Select>
      </div>

      {/* Bug List */}
      <Card className="border-border/50">
        <ScrollArea className="h-[600px]">
          <div className="p-4 space-y-3">
            {loading ? (
              <p className="text-center text-muted-foreground py-8">Loading...</p>
            ) : bugs.length === 0 ? (
              <div className="text-center py-8">
                <Bug className="w-12 h-12 mx-auto text-muted-foreground/30 mb-3" />
                <p className="text-muted-foreground">No bug reports found</p>
              </div>
            ) : (
              bugs.map((bug) => (
                <div 
                  key={bug.id}
                  className="p-4 rounded-lg border border-border/50 hover:border-border transition-colors cursor-pointer"
                  onClick={() => setSelectedBug(bug)}
                >
                  <div className="flex items-start justify-between gap-4">
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2 mb-1">
                        {getStatusIcon(bug.status || 'pending')}
                        <h4 className="font-medium truncate">{bug.title}</h4>
                      </div>
                      <p className="text-sm text-muted-foreground line-clamp-2 mb-2">
                        {bug.description}
                      </p>
                      <div className="flex items-center gap-3 text-xs text-muted-foreground">
                        <span>{bug.reporterName || bug.reporterEmail}</span>
                        <span>•</span>
                        <span>{formatDistanceToNow(new Date(bug.createdAt), { addSuffix: true })}</span>
                      </div>
                    </div>
                    <div className="flex flex-col items-end gap-2 shrink-0">
                      <Badge 
                        variant="outline" 
                        className={getSeverityColor(bug.severity || 'low')}
                      >
                        {bug.severity || 'low'}
                      </Badge>
                      {bug.affectedArea && (
                        <Badge variant="secondary" className="text-xs">
                          {bug.affectedArea}
                        </Badge>
                      )}
                    </div>
                  </div>
                </div>
              ))
            )}
          </div>
        </ScrollArea>
      </Card>

      {/* Review Dialog */}
      <Dialog open={!!selectedBug} onOpenChange={() => setSelectedBug(null)}>
        <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              {selectedBug && getStatusIcon(selectedBug.status || 'pending')}
              {selectedBug?.title}
            </DialogTitle>
            <DialogDescription>
              Reported by {selectedBug?.reporterName || selectedBug?.reporterEmail} {' '}
              {selectedBug && formatDistanceToNow(new Date(selectedBug.createdAt), { addSuffix: true })}
            </DialogDescription>
          </DialogHeader>

          {selectedBug && (
            <div className="space-y-4 pt-4">
              {/* Bug Details */}
              <div className="space-y-3">
                <div>
                  <h4 className="text-sm font-medium mb-1">Description</h4>
                  <p className="text-sm text-muted-foreground">{selectedBug.description}</p>
                </div>

                {selectedBug.stepsToReproduce && (
                  <div>
                    <h4 className="text-sm font-medium mb-1">Steps to Reproduce</h4>
                    <p className="text-sm text-muted-foreground whitespace-pre-wrap">
                      {selectedBug.stepsToReproduce}
                    </p>
                  </div>
                )}

                {selectedBug.expectedBehavior && (
                  <div>
                    <h4 className="text-sm font-medium mb-1">Expected Behavior</h4>
                    <p className="text-sm text-muted-foreground">{selectedBug.expectedBehavior}</p>
                  </div>
                )}

                {selectedBug.actualBehavior && (
                  <div>
                    <h4 className="text-sm font-medium mb-1">Actual Behavior</h4>
                    <p className="text-sm text-muted-foreground">{selectedBug.actualBehavior}</p>
                  </div>
                )}

                {selectedBug.screenshotUrl && (
                  <div>
                    <h4 className="text-sm font-medium mb-1">Screenshot</h4>
                    <a 
                      href={selectedBug.screenshotUrl} 
                      target="_blank" 
                      rel="noopener noreferrer"
                      className="text-sm text-primary flex items-center gap-1 hover:underline"
                    >
                      View Screenshot <ExternalLink className="w-3 h-3" />
                    </a>
                  </div>
                )}
              </div>

              {/* Severity & Rewards Preview */}
              <Card className="border-border/50 bg-muted/50">
                <CardContent className="pt-4">
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="text-sm font-medium">Current Severity</p>
                      <Badge 
                        variant="outline" 
                        className={getSeverityColor(selectedBug.severity || 'low')}
                      >
                        {selectedBug.severity || 'low'}
                      </Badge>
                    </div>
                    <div className="text-right">
                      <p className="text-sm font-medium">Reward if Confirmed</p>
                      <p className="text-sm text-green-500 flex items-center gap-1 justify-end">
                        <Award className="w-4 h-4" />
                        {SEVERITY_REWARDS[selectedBug.severity as keyof typeof SEVERITY_REWARDS]?.credits || 10} credits + {SEVERITY_REWARDS[selectedBug.severity as keyof typeof SEVERITY_REWARDS]?.xp || 25} XP
                      </p>
                    </div>
                  </div>
                </CardContent>
              </Card>

              {/* Review Actions */}
              {selectedBug.status === 'pending' && (
                <div className="space-y-3">
                  <Textarea
                    placeholder="Review notes (optional)..."
                    value={reviewNotes}
                    onChange={(e) => setReviewNotes(e.target.value)}
                    rows={3}
                  />

                  <div className="flex flex-wrap gap-2">
                    <Button 
                      className="gap-2 bg-green-500 hover:bg-green-600"
                      onClick={() => handleReview('confirmed')}
                    >
                      <CheckCircle2 className="w-4 h-4" />
                      Confirm Bug
                    </Button>
                    <Button 
                      variant="outline"
                      className="gap-2 border-amber-500/50 text-amber-500 hover:bg-amber-500/10"
                      onClick={() => handleReview('duplicate')}
                    >
                      <AlertCircle className="w-4 h-4" />
                      Mark Duplicate
                    </Button>
                    <Button 
                      variant="outline"
                      className="gap-2 border-red-500/50 text-red-500 hover:bg-red-500/10"
                      onClick={() => handleReview('rejected')}
                    >
                      <XCircle className="w-4 h-4" />
                      Reject
                    </Button>
                  </div>

                  <div className="flex items-center gap-2 pt-2">
                    <span className="text-sm text-muted-foreground">Change severity:</span>
                    {['critical', 'high', 'medium', 'low'].map(sev => (
                      <Button 
                        key={sev}
                        variant="ghost" 
                        size="sm"
                        className={`text-xs ${getSeverityColor(sev)}`}
                        onClick={() => {
                          // Update severity then confirm
                          handleReview('confirmed', sev);
                        }}
                      >
                        {sev}
                      </Button>
                    ))}
                  </div>
                </div>
              )}

              {selectedBug.status !== 'pending' && (
                <div className="text-center py-4">
                  <Badge variant="outline" className="text-lg py-2 px-4">
                    Already {selectedBug.status}
                  </Badge>
                </div>
              )}
            </div>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}
