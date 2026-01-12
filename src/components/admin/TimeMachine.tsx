import { useState, useEffect } from 'react';
import { Clock, GitCommit, RotateCcw, Eye, Search, Calendar, Loader2 } from 'lucide-react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import { ScrollArea } from '@/components/ui/scroll-area';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { supabase } from '@/integrations/supabase/client';
import { toast } from 'sonner';
import { formatDistanceToNow, format } from 'date-fns';

interface TimelineEntry {
  id: string;
  component_path: string;
  change_type: string;
  before_content: string | null;
  after_content: string | null;
  grok_prompt: string | null;
  status: string;
  created_at: string;
  deployed_at: string | null;
}

export function TimeMachine() {
  const [entries, setEntries] = useState<TimelineEntry[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedEntry, setSelectedEntry] = useState<TimelineEntry | null>(null);
  const [previewOpen, setPreviewOpen] = useState(false);
  const [restoring, setRestoring] = useState(false);

  useEffect(() => {
    fetchTimeline();
  }, []);

  const fetchTimeline = async () => {
    setLoading(true);
    try {
      const { data, error } = await supabase
        .from('control_room_changes')
        .select('*')
        .order('created_at', { ascending: false })
        .limit(100);

      if (error) throw error;
      setEntries(data || []);
    } catch (err) {
      console.error('Failed to fetch timeline:', err);
      toast.error('Failed to load timeline');
    } finally {
      setLoading(false);
    }
  };

  const handleRestore = async (entry: TimelineEntry) => {
    if (!entry.before_content) {
      toast.error('No previous content to restore');
      return;
    }

    setRestoring(true);
    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) throw new Error('Not authenticated');

      // Create a new change entry for the restore
      const { error } = await supabase.from('control_room_changes').insert({
        admin_id: user.id,
        component_path: entry.component_path,
        change_type: 'restore',
        before_content: entry.after_content,
        after_content: entry.before_content,
        status: 'deployed',
        grok_prompt: `Restored to version from ${format(new Date(entry.created_at), 'PPpp')}`,
        grok_reasoning: 'Time Machine restore operation',
        deployed_at: new Date().toISOString(),
      });

      if (error) throw error;

      toast.success('Restored successfully!', {
        description: `Reverted to version from ${formatDistanceToNow(new Date(entry.created_at), { addSuffix: true })}`,
      });

      fetchTimeline();
      setPreviewOpen(false);
    } catch (err) {
      toast.error('Restore failed', { description: String(err) });
    } finally {
      setRestoring(false);
    }
  };

  const filteredEntries = entries.filter((entry) =>
    entry.component_path.toLowerCase().includes(searchQuery.toLowerCase()) ||
    entry.grok_prompt?.toLowerCase().includes(searchQuery.toLowerCase())
  );

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'deployed':
        return 'bg-green-500/10 text-green-500 border-green-500/20';
      case 'pending':
        return 'bg-yellow-500/10 text-yellow-500 border-yellow-500/20';
      case 'failed':
        return 'bg-destructive/10 text-destructive border-destructive/20';
      case 'rolled_back':
        return 'bg-blue-500/10 text-blue-500 border-blue-500/20';
      default:
        return 'bg-muted text-muted-foreground';
    }
  };

  const getChangeIcon = (type: string) => {
    switch (type) {
      case 'restore':
        return <RotateCcw className="h-4 w-4" />;
      default:
        return <GitCommit className="h-4 w-4" />;
    }
  };

  return (
    <Card className="border-border bg-card">
      <CardHeader>
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Clock className="h-5 w-5 text-primary" />
            <CardTitle>Time Machine</CardTitle>
          </div>
          <Button variant="outline" size="sm" onClick={fetchTimeline}>
            Refresh
          </Button>
        </div>
        <CardDescription>
          Travel through your site's history. View and restore any previous version.
        </CardDescription>
      </CardHeader>

      <CardContent className="space-y-4">
        {/* Search */}
        <div className="relative">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
          <Input
            placeholder="Search changes..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="pl-9"
          />
        </div>

        {/* Timeline */}
        <ScrollArea className="h-[400px] pr-4">
          {loading ? (
            <div className="flex items-center justify-center py-12">
              <Loader2 className="h-8 w-8 animate-spin text-primary" />
            </div>
          ) : filteredEntries.length === 0 ? (
            <div className="text-center py-12 text-muted-foreground">
              <Clock className="h-12 w-12 mx-auto mb-4 opacity-50" />
              <p>No changes found</p>
            </div>
          ) : (
            <div className="relative">
              {/* Timeline line */}
              <div className="absolute left-4 top-2 bottom-2 w-px bg-border" />

              <div className="space-y-4">
                {filteredEntries.map((entry, index) => (
                  <div key={entry.id} className="relative pl-10">
                    {/* Timeline dot */}
                    <div className="absolute left-2.5 top-2 w-3 h-3 rounded-full bg-primary border-2 border-background" />

                    <div 
                      className="p-3 rounded-lg bg-muted/50 hover:bg-muted transition-colors cursor-pointer"
                      onClick={() => {
                        setSelectedEntry(entry);
                        setPreviewOpen(true);
                      }}
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div className="flex-1 min-w-0">
                          <div className="flex items-center gap-2 mb-1">
                            {getChangeIcon(entry.change_type)}
                            <span className="font-mono text-sm truncate">
                              {entry.component_path}
                            </span>
                          </div>
                          {entry.grok_prompt && (
                            <p className="text-sm text-muted-foreground truncate">
                              {entry.grok_prompt}
                            </p>
                          )}
                        </div>
                        <div className="flex flex-col items-end gap-1">
                          <Badge variant="outline" className={getStatusColor(entry.status)}>
                            {entry.status}
                          </Badge>
                          <span className="text-xs text-muted-foreground whitespace-nowrap">
                            {formatDistanceToNow(new Date(entry.created_at), { addSuffix: true })}
                          </span>
                        </div>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </ScrollArea>
      </CardContent>

      {/* Preview Dialog */}
      <Dialog open={previewOpen} onOpenChange={setPreviewOpen}>
        <DialogContent className="max-w-4xl max-h-[80vh] overflow-hidden flex flex-col">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <Calendar className="h-5 w-5" />
              Change Details
            </DialogTitle>
            <DialogDescription>
              {selectedEntry && (
                <>
                  {selectedEntry.component_path} • {format(new Date(selectedEntry.created_at), 'PPpp')}
                </>
              )}
            </DialogDescription>
          </DialogHeader>

          <div className="flex-1 overflow-auto space-y-4 py-4">
            {selectedEntry && (
              <>
                {selectedEntry.grok_prompt && (
                  <div className="p-3 rounded-lg bg-muted">
                    <p className="text-sm font-medium mb-1">Prompt</p>
                    <p className="text-sm text-muted-foreground">{selectedEntry.grok_prompt}</p>
                  </div>
                )}

                <div className="grid md:grid-cols-2 gap-4">
                  {/* Before */}
                  <div className="space-y-2">
                    <div className="flex items-center gap-2">
                      <Badge variant="outline" className="bg-red-500/10 text-red-500">Before</Badge>
                    </div>
                    <pre className="p-3 rounded-lg bg-muted text-xs overflow-auto max-h-[300px] font-mono">
                      {selectedEntry.before_content || '(No previous content)'}
                    </pre>
                  </div>

                  {/* After */}
                  <div className="space-y-2">
                    <div className="flex items-center gap-2">
                      <Badge variant="outline" className="bg-green-500/10 text-green-500">After</Badge>
                    </div>
                    <pre className="p-3 rounded-lg bg-muted text-xs overflow-auto max-h-[300px] font-mono">
                      {selectedEntry.after_content || '(No content)'}
                    </pre>
                  </div>
                </div>
              </>
            )}
          </div>

          <DialogFooter>
            <Button variant="outline" onClick={() => setPreviewOpen(false)}>
              Close
            </Button>
            {selectedEntry?.before_content && (
              <Button
                onClick={() => selectedEntry && handleRestore(selectedEntry)}
                disabled={restoring}
                className="bg-primary"
              >
                {restoring ? (
                  <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                ) : (
                  <RotateCcw className="h-4 w-4 mr-2" />
                )}
                Restore This Version
              </Button>
            )}
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </Card>
  );
}
