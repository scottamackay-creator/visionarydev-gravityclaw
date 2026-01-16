import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Textarea } from '@/components/ui/textarea';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { toast } from 'sonner';
import { Bug, Search, ArrowLeft, ExternalLink, CheckCircle, Clock, AlertTriangle, XCircle } from 'lucide-react';
import { Link } from 'react-router-dom';
import { AdminBreadcrumb } from '@/components/admin/AdminBreadcrumb';
import { format } from 'date-fns';

interface BugReport {
  id: string;
  title: string;
  description: string;
  severity: string | null;
  status: string | null;
  reporter_id: string;
  screenshot_url: string | null;
  affected_area: string | null;
  steps_to_reproduce: string | null;
  expected_behavior: string | null;
  actual_behavior: string | null;
  created_at: string;
  updated_at: string;
  reviewer_notes: string | null;
}

export default function BugReview() {
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState<string>('all');
  const [severityFilter, setSeverityFilter] = useState<string>('all');
  const [selectedBug, setSelectedBug] = useState<BugReport | null>(null);
  const [reviewNotes, setReviewNotes] = useState('');
  const queryClient = useQueryClient();

  // Fetch bug reports
  const { data: bugReports, isLoading } = useQuery({
    queryKey: ['bug-reports'],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('bug_reports')
        .select('*')
        .order('created_at', { ascending: false });
      
      if (error) throw error;
      return data as BugReport[];
    },
  });

  // Update bug status mutation
  const updateBugMutation = useMutation({
    mutationFn: async ({ id, status, reviewerNotes }: { id: string; status: string; reviewerNotes?: string }) => {
      const { error } = await supabase
        .from('bug_reports')
        .update({ 
          status, 
          reviewer_notes: reviewerNotes,
          reviewed_at: new Date().toISOString(),
        })
        .eq('id', id);
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['bug-reports'] });
      toast.success('Bug report updated');
      setSelectedBug(null);
      setReviewNotes('');
    },
    onError: (error: Error) => {
      toast.error(`Failed to update: ${error.message}`);
    },
  });

  const getStatusBadge = (status: string | null) => {
    switch (status) {
      case 'resolved':
        return <Badge className="bg-green-500/20 text-green-400 border-green-500/30"><CheckCircle className="h-3 w-3 mr-1" />Resolved</Badge>;
      case 'in-progress':
        return <Badge className="bg-blue-500/20 text-blue-400 border-blue-500/30"><Clock className="h-3 w-3 mr-1" />In Progress</Badge>;
      case 'rejected':
        return <Badge className="bg-red-500/20 text-red-400 border-red-500/30"><XCircle className="h-3 w-3 mr-1" />Rejected</Badge>;
      default:
        return <Badge variant="secondary"><AlertTriangle className="h-3 w-3 mr-1" />Pending</Badge>;
    }
  };

  const getSeverityBadge = (severity: string | null) => {
    switch (severity) {
      case 'critical':
        return <Badge variant="destructive">Critical</Badge>;
      case 'high':
        return <Badge className="bg-orange-500/20 text-orange-400 border-orange-500/30">High</Badge>;
      case 'medium':
        return <Badge className="bg-yellow-500/20 text-yellow-400 border-yellow-500/30">Medium</Badge>;
      default:
        return <Badge variant="outline">Low</Badge>;
    }
  };

  const filteredBugs = bugReports?.filter(bug => {
    const matchesSearch = bug.title.toLowerCase().includes(searchTerm.toLowerCase()) ||
                         bug.description.toLowerCase().includes(searchTerm.toLowerCase());
    const matchesStatus = statusFilter === 'all' || bug.status === statusFilter;
    const matchesSeverity = severityFilter === 'all' || bug.severity === severityFilter;
    return matchesSearch && matchesStatus && matchesSeverity;
  }) || [];

  const statusCounts = {
    pending: bugReports?.filter(b => !b.status || b.status === 'pending').length || 0,
    inProgress: bugReports?.filter(b => b.status === 'in-progress').length || 0,
    resolved: bugReports?.filter(b => b.status === 'resolved').length || 0,
    rejected: bugReports?.filter(b => b.status === 'rejected').length || 0,
  };

  return (
    <div className="min-h-screen bg-background">
      <div className="container mx-auto px-4 py-8">
        <AdminBreadcrumb 
          items={[
            { label: 'Admin', href: '/admin' },
            { label: 'Bug Review' },
          ]} 
        />

        <div className="flex items-center gap-4 mb-8">
          <Button variant="ghost" size="icon" asChild>
            <Link to="/admin"><ArrowLeft className="h-4 w-4" /></Link>
          </Button>
          <div>
            <h1 className="text-3xl font-bold flex items-center gap-2">
              <Bug className="h-8 w-8" />
              Bug Review
            </h1>
            <p className="text-muted-foreground">Review and manage bug reports from testers</p>
          </div>
        </div>

        {/* Stats */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-8">
          <Card>
            <CardContent className="pt-6">
              <p className="text-2xl font-bold text-yellow-400">{statusCounts.pending}</p>
              <p className="text-sm text-muted-foreground">Pending</p>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="pt-6">
              <p className="text-2xl font-bold text-blue-400">{statusCounts.inProgress}</p>
              <p className="text-sm text-muted-foreground">In Progress</p>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="pt-6">
              <p className="text-2xl font-bold text-green-400">{statusCounts.resolved}</p>
              <p className="text-sm text-muted-foreground">Resolved</p>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="pt-6">
              <p className="text-2xl font-bold text-red-400">{statusCounts.rejected}</p>
              <p className="text-sm text-muted-foreground">Rejected</p>
            </CardContent>
          </Card>
        </div>

        {/* Filters */}
        <div className="flex flex-wrap gap-4 mb-6">
          <div className="relative flex-1 min-w-[200px]">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
            <Input
              placeholder="Search bugs..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="pl-10"
            />
          </div>
          <Select value={statusFilter} onValueChange={setStatusFilter}>
            <SelectTrigger className="w-40">
              <SelectValue placeholder="Status" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All Status</SelectItem>
              <SelectItem value="pending">Pending</SelectItem>
              <SelectItem value="in-progress">In Progress</SelectItem>
              <SelectItem value="resolved">Resolved</SelectItem>
              <SelectItem value="rejected">Rejected</SelectItem>
            </SelectContent>
          </Select>
          <Select value={severityFilter} onValueChange={setSeverityFilter}>
            <SelectTrigger className="w-40">
              <SelectValue placeholder="Severity" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All Severity</SelectItem>
              <SelectItem value="critical">Critical</SelectItem>
              <SelectItem value="high">High</SelectItem>
              <SelectItem value="medium">Medium</SelectItem>
              <SelectItem value="low">Low</SelectItem>
            </SelectContent>
          </Select>
        </div>

        {/* Bug List */}
        <div className="space-y-4">
          {isLoading ? (
            <Card>
              <CardContent className="py-8 text-center">
                Loading bug reports...
              </CardContent>
            </Card>
          ) : filteredBugs.length === 0 ? (
            <Card>
              <CardContent className="py-8 text-center text-muted-foreground">
                No bug reports found
              </CardContent>
            </Card>
          ) : (
            filteredBugs.map((bug) => (
              <Card 
                key={bug.id} 
                className="cursor-pointer hover:border-primary/50 transition-colors"
                onClick={() => {
                  setSelectedBug(bug);
                  setReviewNotes(bug.reviewer_notes || '');
                }}
              >
                <CardContent className="pt-6">
                  <div className="flex items-start justify-between gap-4">
                    <div className="flex-1">
                      <div className="flex items-center gap-2 mb-2">
                        {getSeverityBadge(bug.severity)}
                        {getStatusBadge(bug.status)}
                        {bug.affected_area && (
                          <Badge variant="outline">{bug.affected_area}</Badge>
                        )}
                      </div>
                      <h3 className="font-semibold text-lg">{bug.title}</h3>
                      <p className="text-muted-foreground text-sm line-clamp-2 mt-1">
                        {bug.description}
                      </p>
                      <p className="text-xs text-muted-foreground mt-2">
                        Reported {format(new Date(bug.created_at), 'MMM d, yyyy h:mm a')}
                      </p>
                    </div>
                    {bug.screenshot_url && (
                      <img 
                        src={bug.screenshot_url} 
                        alt="Bug screenshot" 
                        className="w-20 h-20 object-cover rounded border"
                      />
                    )}
                  </div>
                </CardContent>
              </Card>
            ))
          )}
        </div>

        {/* Bug Detail Dialog */}
        <Dialog open={!!selectedBug} onOpenChange={() => setSelectedBug(null)}>
          <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
            {selectedBug && (
              <>
                <DialogHeader>
                  <DialogTitle className="flex items-center gap-2">
                    {getSeverityBadge(selectedBug.severity)}
                    {selectedBug.title}
                  </DialogTitle>
                  <DialogDescription>
                    Reported on {format(new Date(selectedBug.created_at), 'MMMM d, yyyy h:mm a')}
                  </DialogDescription>
                </DialogHeader>

                <div className="space-y-4">
                  <div>
                    <h4 className="font-medium mb-1">Description</h4>
                    <p className="text-muted-foreground">{selectedBug.description}</p>
                  </div>

                  {selectedBug.steps_to_reproduce && (
                    <div>
                      <h4 className="font-medium mb-1">Steps to Reproduce</h4>
                      <p className="text-muted-foreground whitespace-pre-wrap">{selectedBug.steps_to_reproduce}</p>
                    </div>
                  )}

                  {selectedBug.expected_behavior && (
                    <div>
                      <h4 className="font-medium mb-1">Expected Behavior</h4>
                      <p className="text-muted-foreground">{selectedBug.expected_behavior}</p>
                    </div>
                  )}

                  {selectedBug.actual_behavior && (
                    <div>
                      <h4 className="font-medium mb-1">Actual Behavior</h4>
                      <p className="text-muted-foreground">{selectedBug.actual_behavior}</p>
                    </div>
                  )}

                  {selectedBug.screenshot_url && (
                    <div>
                      <h4 className="font-medium mb-1">Screenshot</h4>
                      <a href={selectedBug.screenshot_url} target="_blank" rel="noopener noreferrer">
                        <img 
                          src={selectedBug.screenshot_url} 
                          alt="Bug screenshot" 
                          className="max-w-full rounded border hover:opacity-80 transition-opacity"
                        />
                      </a>
                    </div>
                  )}

                  <div>
                    <h4 className="font-medium mb-1">Reviewer Notes</h4>
                    <Textarea
                      placeholder="Add notes about this bug report..."
                      value={reviewNotes}
                      onChange={(e) => setReviewNotes(e.target.value)}
                      rows={3}
                    />
                  </div>

                  <div className="flex gap-2 pt-4">
                    <Button
                      variant="outline"
                      onClick={() => updateBugMutation.mutate({ 
                        id: selectedBug.id, 
                        status: 'in-progress',
                        reviewerNotes: reviewNotes,
                      })}
                      disabled={updateBugMutation.isPending}
                    >
                      <Clock className="h-4 w-4 mr-2" />
                      Mark In Progress
                    </Button>
                    <Button
                      onClick={() => updateBugMutation.mutate({ 
                        id: selectedBug.id, 
                        status: 'resolved',
                        reviewerNotes: reviewNotes,
                      })}
                      disabled={updateBugMutation.isPending}
                      className="bg-green-600 hover:bg-green-700"
                    >
                      <CheckCircle className="h-4 w-4 mr-2" />
                      Resolve
                    </Button>
                    <Button
                      variant="destructive"
                      onClick={() => updateBugMutation.mutate({ 
                        id: selectedBug.id, 
                        status: 'rejected',
                        reviewerNotes: reviewNotes,
                      })}
                      disabled={updateBugMutation.isPending}
                    >
                      <XCircle className="h-4 w-4 mr-2" />
                      Reject
                    </Button>
                  </div>
                </div>
              </>
            )}
          </DialogContent>
        </Dialog>
      </div>
    </div>
  );
}
