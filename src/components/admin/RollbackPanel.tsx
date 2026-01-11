import { useState } from 'react';
import { History, RotateCcw, Check, X, Clock, User, ChevronDown, ChevronUp } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { ScrollArea } from '@/components/ui/scroll-area';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from '@/components/ui/alert-dialog';
import {
  Collapsible,
  CollapsibleContent,
  CollapsibleTrigger,
} from '@/components/ui/collapsible';
import { cn } from '@/lib/utils';
import { ControlRoomChange } from '@/hooks/useControlRoomChanges';
import { formatDistanceToNow } from 'date-fns';

interface RollbackPanelProps {
  changes: ControlRoomChange[];
  onRollback: (changeId: string) => Promise<void>;
  loading?: boolean;
}

const statusConfig: Record<ControlRoomChange['status'], { label: string; variant: 'default' | 'secondary' | 'destructive' | 'outline'; icon: React.ElementType }> = {
  pending: { label: 'Pending', variant: 'secondary', icon: Clock },
  validating: { label: 'Validating', variant: 'secondary', icon: Clock },
  staged: { label: 'Staged', variant: 'outline', icon: Clock },
  deployed: { label: 'Deployed', variant: 'default', icon: Check },
  rolled_back: { label: 'Rolled Back', variant: 'destructive', icon: RotateCcw },
  failed: { label: 'Failed', variant: 'destructive', icon: X },
};

function ChangeItem({ change, onRollback }: { change: ControlRoomChange; onRollback: () => void }) {
  const [isOpen, setIsOpen] = useState(false);
  const status = statusConfig[change.status];
  const StatusIcon = status.icon;

  const canRollback = change.status === 'deployed' && change.before_content;

  return (
    <Collapsible open={isOpen} onOpenChange={setIsOpen}>
      <div className="border border-border rounded-lg overflow-hidden">
        <CollapsibleTrigger asChild>
          <button className="w-full p-3 flex items-center gap-3 hover:bg-muted/50 transition-colors text-left">
            <StatusIcon className={cn(
              'h-4 w-4 shrink-0',
              change.status === 'deployed' ? 'text-green-500' :
              change.status === 'failed' || change.status === 'rolled_back' ? 'text-destructive' :
              'text-muted-foreground'
            )} />
            <div className="flex-1 min-w-0">
              <div className="flex items-center gap-2">
                <span className="font-medium truncate">
                  {change.component_path.split('/').pop()}
                </span>
                <Badge variant={status.variant} className="text-xs">
                  {status.label}
                </Badge>
              </div>
              <div className="flex items-center gap-2 text-xs text-muted-foreground mt-0.5">
                <Clock className="h-3 w-3" />
                {formatDistanceToNow(new Date(change.created_at), { addSuffix: true })}
                <span>•</span>
                <span className="capitalize">{change.change_type}</span>
              </div>
            </div>
            {isOpen ? <ChevronUp className="h-4 w-4 shrink-0" /> : <ChevronDown className="h-4 w-4 shrink-0" />}
          </button>
        </CollapsibleTrigger>

        <CollapsibleContent>
          <div className="p-3 pt-0 border-t border-border bg-muted/20 space-y-3">
            {/* Prompt */}
            {change.grok_prompt && (
              <div>
                <div className="text-xs font-medium text-muted-foreground mb-1">Prompt</div>
                <p className="text-sm">{change.grok_prompt}</p>
              </div>
            )}

            {/* Reasoning */}
            {change.grok_reasoning && (
              <div>
                <div className="text-xs font-medium text-muted-foreground mb-1">Reasoning</div>
                <p className="text-sm">{change.grok_reasoning}</p>
              </div>
            )}

            {/* Error */}
            {change.error_message && (
              <div className="p-2 bg-destructive/10 rounded border border-destructive/30">
                <div className="text-xs font-medium text-destructive mb-1">Error</div>
                <p className="text-sm text-destructive">{change.error_message}</p>
              </div>
            )}

            {/* Timestamps */}
            <div className="flex gap-4 text-xs text-muted-foreground">
              {change.deployed_at && (
                <span>Deployed: {new Date(change.deployed_at).toLocaleString()}</span>
              )}
              {change.rolled_back_at && (
                <span>Rolled back: {new Date(change.rolled_back_at).toLocaleString()}</span>
              )}
            </div>

            {/* Rollback Button */}
            {canRollback && (
              <AlertDialog>
                <AlertDialogTrigger asChild>
                  <Button variant="outline" size="sm" className="w-full">
                    <RotateCcw className="h-4 w-4 mr-2" />
                    Rollback to Previous Version
                  </Button>
                </AlertDialogTrigger>
                <AlertDialogContent>
                  <AlertDialogHeader>
                    <AlertDialogTitle>Rollback Changes?</AlertDialogTitle>
                    <AlertDialogDescription>
                      This will revert {change.component_path.split('/').pop()} to its previous state before this change was deployed.
                      This action will be logged and can be undone.
                    </AlertDialogDescription>
                  </AlertDialogHeader>
                  <AlertDialogFooter>
                    <AlertDialogCancel>Cancel</AlertDialogCancel>
                    <AlertDialogAction onClick={onRollback}>
                      Rollback
                    </AlertDialogAction>
                  </AlertDialogFooter>
                </AlertDialogContent>
              </AlertDialog>
            )}
          </div>
        </CollapsibleContent>
      </div>
    </Collapsible>
  );
}

export function RollbackPanel({ changes, onRollback, loading }: RollbackPanelProps) {
  if (loading) {
    return (
      <Card>
        <CardHeader>
          <CardTitle className="text-base flex items-center gap-2">
            <History className="h-4 w-4" />
            Change History
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="space-y-2">
            {[1, 2, 3].map(i => (
              <div key={i} className="h-16 bg-muted animate-pulse rounded" />
            ))}
          </div>
        </CardContent>
      </Card>
    );
  }

  if (changes.length === 0) {
    return (
      <Card>
        <CardHeader>
          <CardTitle className="text-base flex items-center gap-2">
            <History className="h-4 w-4" />
            Change History
          </CardTitle>
          <CardDescription>No changes have been made via Control Room yet.</CardDescription>
        </CardHeader>
      </Card>
    );
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-base flex items-center gap-2">
          <History className="h-4 w-4" />
          Change History
        </CardTitle>
        <CardDescription>
          {changes.length} change{changes.length !== 1 ? 's' : ''} recorded
        </CardDescription>
      </CardHeader>
      <CardContent>
        <ScrollArea className="h-[400px] pr-4">
          <div className="space-y-2">
            {changes.map(change => (
              <ChangeItem
                key={change.id}
                change={change}
                onRollback={() => onRollback(change.id)}
              />
            ))}
          </div>
        </ScrollArea>
      </CardContent>
    </Card>
  );
}
