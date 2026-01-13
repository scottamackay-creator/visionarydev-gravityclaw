import { useState } from 'react';
import { ChevronUp, ChevronDown, Rocket, History } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from '@/components/ui/collapsible';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { cn } from '@/lib/utils';
import { DeploymentControls } from './DeploymentControls';
import { ValidationResult } from '@/hooks/useChangeValidation';
import { ControlRoomChange } from '@/hooks/useControlRoomChanges';

type DeploymentStatus = 'idle' | 'validating' | 'staged' | 'deploying' | 'deployed' | 'failed';

interface ControlRoomBottomDrawerProps {
  hasChanges: boolean;
  validationResult: ValidationResult | null;
  isValidating: boolean;
  componentName: string | null;
  isCritical: boolean;
  onValidate: () => void;
  onStage: () => void;
  onDeploy: () => void;
  onReset: () => void;
  status: DeploymentStatus;
  changes: ControlRoomChange[];
  onRollback: (changeId: string) => Promise<void> | void;
  changesLoading: boolean;
}

export function ControlRoomBottomDrawer({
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
}: ControlRoomBottomDrawerProps) {
  const [isOpen, setIsOpen] = useState(true);
  const [activeTab, setActiveTab] = useState<'deploy' | 'history'>('deploy');

  // Auto-expand when there are changes or deployment is in progress
  const shouldHighlight = hasChanges || status !== 'idle';

  return (
    <Collapsible open={isOpen} onOpenChange={setIsOpen}>
      <div className={cn(
        "border-t border-border bg-card transition-colors",
        shouldHighlight && "border-primary/50"
      )}>
        {/* Drawer Header / Toggle */}
        <CollapsibleTrigger asChild>
          <Button
            variant="ghost"
            className="w-full h-10 justify-between px-4 rounded-none hover:bg-muted/50"
          >
            <div className="flex items-center gap-3">
              <Rocket className={cn(
                "h-4 w-4",
                shouldHighlight ? "text-primary" : "text-muted-foreground"
              )} />
              <span className="font-medium text-sm">
                {status === 'idle' && !hasChanges && 'Deployment Controls'}
                {status === 'idle' && hasChanges && 'Ready to Validate'}
                {status === 'validating' && 'Validating...'}
                {status === 'staged' && 'Staged - Ready to Deploy'}
                {status === 'deploying' && 'Deploying...'}
                {status === 'deployed' && 'Deployed Successfully'}
                {status === 'failed' && 'Deployment Failed'}
              </span>
              {componentName && (
                <span className="text-xs text-muted-foreground">
                  • {componentName}
                </span>
              )}
            </div>
            <div className="flex items-center gap-2">
              {changes.length > 0 && (
                <span className="text-xs text-muted-foreground">
                  {changes.filter(c => c.status === 'deployed').length} deployed
                </span>
              )}
              {isOpen ? (
                <ChevronDown className="h-4 w-4 text-muted-foreground" />
              ) : (
                <ChevronUp className="h-4 w-4 text-muted-foreground" />
              )}
            </div>
          </Button>
        </CollapsibleTrigger>

        {/* Drawer Content */}
        <CollapsibleContent>
          <div className="border-t border-border">
            <Tabs value={activeTab} onValueChange={(v) => setActiveTab(v as 'deploy' | 'history')}>
              <div className="px-4 pt-2">
                <TabsList className="h-8">
                  <TabsTrigger value="deploy" className="h-7 text-xs gap-1.5">
                    <Rocket className="h-3 w-3" />
                    Deploy
                  </TabsTrigger>
                  <TabsTrigger value="history" className="h-7 text-xs gap-1.5">
                    <History className="h-3 w-3" />
                    History
                    {changes.length > 0 && (
                      <span className="ml-1 px-1.5 py-0.5 bg-muted rounded text-[10px]">
                        {changes.length}
                      </span>
                    )}
                  </TabsTrigger>
                </TabsList>
              </div>

              <TabsContent value="deploy" className="m-0 p-4 pt-3">
                <DeploymentControls
                  hasChanges={hasChanges}
                  validationResult={validationResult}
                  isValidating={isValidating}
                  componentName={componentName}
                  isCritical={isCritical}
                  onValidate={onValidate}
                  onStage={onStage}
                  onDeploy={onDeploy}
                  onReset={onReset}
                  status={status}
                />
              </TabsContent>

              <TabsContent value="history" className="m-0 max-h-64 overflow-auto">
                <div className="p-4 pt-3">
                  {changesLoading ? (
                    <div className="space-y-2">
                      {[1, 2].map(i => (
                        <div key={i} className="h-12 bg-muted animate-pulse rounded" />
                      ))}
                    </div>
                  ) : changes.length === 0 ? (
                    <p className="text-sm text-muted-foreground text-center py-4">
                      No changes recorded yet
                    </p>
                  ) : (
                    <div className="space-y-2">
                      {changes.slice(0, 5).map(change => (
                        <div 
                          key={change.id}
                          className="flex items-center justify-between p-2 rounded-lg border border-border bg-muted/30"
                        >
                          <div className="flex-1 min-w-0">
                            <div className="flex items-center gap-2">
                              <span className="text-sm font-medium truncate">
                                {change.component_path.split('/').pop()}
                              </span>
                              <span className={cn(
                                "text-xs px-1.5 py-0.5 rounded",
                                change.status === 'deployed' && "bg-green-500/20 text-green-600",
                                change.status === 'failed' && "bg-destructive/20 text-destructive",
                                change.status === 'staged' && "bg-primary/20 text-primary",
                                change.status === 'rolled_back' && "bg-amber-500/20 text-amber-600",
                              )}>
                                {change.status}
                              </span>
                            </div>
                            <p className="text-xs text-muted-foreground truncate">
                              {change.grok_prompt || change.change_type}
                            </p>
                          </div>
                          {change.status === 'deployed' && change.before_content && (
                            <Button
                              variant="ghost"
                              size="sm"
                              onClick={() => onRollback(change.id)}
                              className="h-7 text-xs shrink-0"
                            >
                              <History className="h-3 w-3 mr-1" />
                              Rollback
                            </Button>
                          )}
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </TabsContent>
            </Tabs>
          </div>
        </CollapsibleContent>
      </div>
    </Collapsible>
  );
}
