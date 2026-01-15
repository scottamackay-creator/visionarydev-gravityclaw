import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { ScrollArea } from '@/components/ui/scroll-area';
import { cn } from '@/lib/utils';
import { 
  Check, 
  X, 
  Loader2, 
  Play, 
  Rocket, 
  RotateCcw,
  AlertTriangle,
  CheckCircle2,
  Clock,
} from 'lucide-react';
import { ValidationResult } from '@/hooks/useChangeValidation';
import { format } from 'date-fns';

type DeploymentStatus = 'idle' | 'validating' | 'staged' | 'deploying' | 'deployed' | 'failed';

interface Change {
  id: string;
  component_path: string;
  status: string;
  created_at: string;
  deployed_at?: string | null;
  rolled_back_at?: string | null;
}

interface DeployPanelProps {
  hasChanges: boolean;
  validationResult: ValidationResult | null;
  isValidating?: boolean;
  componentName: string | null;
  isCritical: boolean;
  onValidate: () => void;
  onStage: () => void;
  onDeploy: () => void;
  onReset: () => void;
  status: DeploymentStatus;
  changes: Change[];
  onRollback: (changeId: string) => void;
  changesLoading?: boolean;
}

const STATUS_CONFIG: Record<DeploymentStatus, { label: string; color: string; icon: React.ReactNode }> = {
  idle: { label: 'Ready', color: 'bg-muted', icon: <Clock className="h-3 w-3" /> },
  validating: { label: 'Validating', color: 'bg-blue-500', icon: <Loader2 className="h-3 w-3 animate-spin" /> },
  staged: { label: 'Staged', color: 'bg-amber-500', icon: <CheckCircle2 className="h-3 w-3" /> },
  deploying: { label: 'Deploying', color: 'bg-primary', icon: <Loader2 className="h-3 w-3 animate-spin" /> },
  deployed: { label: 'Deployed', color: 'bg-green-500', icon: <Check className="h-3 w-3" /> },
  failed: { label: 'Failed', color: 'bg-destructive', icon: <X className="h-3 w-3" /> },
};

export function DeployPanel({
  hasChanges,
  validationResult,
  isValidating,
  componentName,
  isCritical,
  onValidate,
  onStage,
  onDeploy,
  onReset,
  status,
  changes,
  onRollback,
  changesLoading,
}: DeployPanelProps) {
  const statusConfig = STATUS_CONFIG[status];
  const recentChanges = changes.slice(0, 5);

  return (
    <div className="h-full flex flex-col bg-background">
      {/* Status Header */}
      <div className="p-3 border-b border-border/50 shrink-0">
        <div className="flex items-center justify-between mb-2">
          <div className="flex items-center gap-2">
            <div className={cn("h-2 w-2 rounded-full", statusConfig.color)} />
            <span className="text-sm font-medium">{statusConfig.label}</span>
          </div>
          {componentName && (
            <Badge variant="secondary" className="text-[10px]">
              {componentName}
              {isCritical && <AlertTriangle className="h-2.5 w-2.5 ml-1 text-amber-500" />}
            </Badge>
          )}
        </div>

        {/* Pipeline */}
        <div className="flex items-center gap-1 text-[10px]">
          <div className={cn(
            "flex items-center gap-1 px-2 py-1 rounded",
            hasChanges ? "bg-primary/10 text-primary" : "bg-muted text-muted-foreground"
          )}>
            <span>Changes</span>
            {hasChanges && <Check className="h-2.5 w-2.5" />}
          </div>
          <span className="text-muted-foreground">→</span>
          <div className={cn(
            "flex items-center gap-1 px-2 py-1 rounded",
            validationResult?.overall ? "bg-green-500/10 text-green-600" : 
            validationResult ? "bg-destructive/10 text-destructive" : "bg-muted text-muted-foreground"
          )}>
            <span>Validate</span>
            {validationResult?.overall && <Check className="h-2.5 w-2.5" />}
          </div>
          <span className="text-muted-foreground">→</span>
          <div className={cn(
            "flex items-center gap-1 px-2 py-1 rounded",
            status === 'staged' || status === 'deployed' ? "bg-amber-500/10 text-amber-600" : "bg-muted text-muted-foreground"
          )}>
            <span>Stage</span>
            {(status === 'staged' || status === 'deployed') && <Check className="h-2.5 w-2.5" />}
          </div>
          <span className="text-muted-foreground">→</span>
          <div className={cn(
            "flex items-center gap-1 px-2 py-1 rounded",
            status === 'deployed' ? "bg-green-500/10 text-green-600" : "bg-muted text-muted-foreground"
          )}>
            <span>Deploy</span>
            {status === 'deployed' && <Check className="h-2.5 w-2.5" />}
          </div>
        </div>
      </div>

      {/* Actions */}
      <div className="p-3 border-b border-border/50 shrink-0 space-y-2">
        {/* Validation Result */}
        {validationResult && (
          <div className={cn(
            "p-2 rounded text-xs",
            validationResult.overall ? "bg-green-500/10 text-green-600" : "bg-destructive/10 text-destructive"
          )}>
            {validationResult.overall ? (
              <div className="flex items-center gap-1">
                <CheckCircle2 className="h-3 w-3" />
                Validation passed
              </div>
            ) : (
              <div>
                <div className="flex items-center gap-1 font-medium">
                  <X className="h-3 w-3" />
                  Validation failed
                </div>
              </div>
            )}
          </div>
        )}

        {/* Action Buttons */}
        <div className="flex gap-2">
          <Button
            onClick={onValidate}
            disabled={!hasChanges || isValidating || status === 'deploying'}
            size="sm"
            variant="outline"
            className="flex-1 h-8 text-xs gap-1"
          >
            {isValidating ? <Loader2 className="h-3 w-3 animate-spin" /> : <Play className="h-3 w-3" />}
            Validate
          </Button>
          <Button
            onClick={onStage}
            disabled={!validationResult?.overall || status === 'staged' || status === 'deploying'}
            size="sm"
            variant="outline"
            className="flex-1 h-8 text-xs gap-1"
          >
            <CheckCircle2 className="h-3 w-3" />
            Stage
          </Button>
          <Button
            onClick={onDeploy}
            disabled={status !== 'staged'}
            size="sm"
            className="flex-1 h-8 text-xs gap-1"
          >
            {status === 'deploying' ? <Loader2 className="h-3 w-3 animate-spin" /> : <Rocket className="h-3 w-3" />}
            Deploy
          </Button>
        </div>

        {hasChanges && (
          <Button onClick={onReset} variant="ghost" size="sm" className="w-full h-7 text-xs text-muted-foreground">
            <RotateCcw className="h-3 w-3 mr-1" />
            Reset changes
          </Button>
        )}
      </div>

      {/* Recent Changes */}
      <div className="flex-1 min-h-0">
        <div className="px-3 py-2 text-xs font-medium text-muted-foreground border-b border-border/50">
          Recent Deployments
        </div>
        <ScrollArea className="h-full">
          <div className="p-2 space-y-1">
            {changesLoading ? (
              <div className="py-4 text-center text-muted-foreground text-xs">Loading...</div>
            ) : recentChanges.length > 0 ? (
              recentChanges.map((change) => (
                <div
                  key={change.id}
                  className="p-2 rounded bg-muted/30 border border-border/50 text-xs"
                >
                  <div className="flex items-center justify-between mb-1">
                    <span className="font-medium truncate">{change.component_path.split('/').pop()}</span>
                    <Badge 
                      variant="outline" 
                      className={cn(
                        "text-[9px]",
                        change.status === 'deployed' ? 'text-green-600 border-green-600' :
                        change.status === 'rolled_back' ? 'text-amber-600 border-amber-600' :
                        change.status === 'failed' ? 'text-destructive border-destructive' :
                        'text-muted-foreground'
                      )}
                    >
                      {change.status}
                    </Badge>
                  </div>
                  <div className="flex items-center justify-between text-[10px] text-muted-foreground">
                    <span>{format(new Date(change.created_at), 'MMM d, HH:mm')}</span>
                    {change.status === 'deployed' && !change.rolled_back_at && (
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => onRollback(change.id)}
                        className="h-5 px-1.5 text-[9px] text-amber-600 hover:text-amber-700"
                      >
                        <RotateCcw className="h-2.5 w-2.5 mr-1" />
                        Rollback
                      </Button>
                    )}
                  </div>
                </div>
              ))
            ) : (
              <div className="py-4 text-center text-muted-foreground text-xs">No recent changes</div>
            )}
          </div>
        </ScrollArea>
      </div>
    </div>
  );
}
