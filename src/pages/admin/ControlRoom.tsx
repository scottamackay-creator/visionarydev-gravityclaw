import { useState, useEffect, useRef } from 'react';
import { Link } from 'react-router-dom';
import { ArrowLeft, Terminal, Shield, Sparkles } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { PanicButton } from '@/components/admin/PanicButton';
import { useSiteComponents, type SiteComponent } from '@/hooks/useSiteComponents';
import { useControlRoomChanges } from '@/hooks/useControlRoomChanges';
import { useChangeValidation } from '@/hooks/useChangeValidation';
import { useRealComponentContent } from '@/hooks/useRealComponentContent';
import { useToast } from '@/hooks/use-toast';
import {
  ControlRoomWorkspaceProvider,
  useControlRoomWorkspace,
  ControlRoomPanel,
  ControlRoomChatPanel,
  ControlRoomPreviewPanel,
  NavigatorPanel,
  DeployPanel,
  LogsPanel,
  ControlRoomLayoutPresets,
  ControlRoomSidebar,
  useControlRoomSidebar,
} from '@/components/admin/control-room';

type DeploymentStatus = 'idle' | 'validating' | 'staged' | 'deploying' | 'deployed' | 'failed';

function ControlRoomContent() {
  const { groupedComponents, components, loading: componentsLoading } = useSiteComponents();
  const { changes, createChange, updateChangeStatus, rollbackChange, fetchChanges, loading: changesLoading } = useControlRoomChanges();
  const { validate, validating, result: validationResult, reset: resetValidation } = useChangeValidation();
  const { content: componentContent, fetchComponentContent, saveComponentContent, loading: contentLoading } = useRealComponentContent();
  const { toast } = useToast();
  const { isPanelVisible, setCanvasSize } = useControlRoomWorkspace();
  const { open: sidebarOpen, setOpen: setSidebarOpen, width: sidebarWidth } = useControlRoomSidebar();
  const canvasRef = useRef<HTMLDivElement>(null);

  const [selectedComponent, setSelectedComponent] = useState<SiteComponent | null>(null);
  const [originalCode, setOriginalCode] = useState<string | null>(null);
  const [modifiedCode, setModifiedCode] = useState<string | null>(null);
  const [currentPrompt, setCurrentPrompt] = useState<string>('');
  const [currentReasoning, setCurrentReasoning] = useState<string>('');
  const [deploymentStatus, setDeploymentStatus] = useState<DeploymentStatus>('idle');
  const [currentChangeId, setCurrentChangeId] = useState<string | null>(null);
  const [isStreaming, setIsStreaming] = useState(false);
  const [logs, setLogs] = useState<Array<{ timestamp: Date; level: 'info' | 'warn' | 'error' | 'success'; message: string }>>([]);

  // Track canvas size for workspace
  useEffect(() => {
    if (!canvasRef.current) return;

    const updateSize = () => {
      if (canvasRef.current) {
        setCanvasSize(canvasRef.current.offsetWidth, canvasRef.current.offsetHeight);
      }
    };

    const observer = new ResizeObserver(updateSize);
    observer.observe(canvasRef.current);
    updateSize();

    return () => observer.disconnect();
  }, [setCanvasSize]);

  // Load real component content when selected
  useEffect(() => {
    if (selectedComponent) {
      addLog('info', `Loading component: ${selectedComponent.component_name}`);
      fetchComponentContent(selectedComponent).then((result) => {
        if (result) {
          setOriginalCode(result.content);
          setModifiedCode(null);
          resetValidation();
          setDeploymentStatus('idle');
          setCurrentChangeId(null);
          addLog('success', `Loaded ${selectedComponent.component_name}`);
        }
      });
    } else {
      setOriginalCode(null);
      setModifiedCode(null);
    }
  }, [selectedComponent, fetchComponentContent, resetValidation]);

  const addLog = (level: 'info' | 'warn' | 'error' | 'success', message: string) => {
    setLogs(prev => [...prev.slice(-99), { timestamp: new Date(), level, message }]);
  };

  const handleCodeChange = (newCode: string, prompt: string, reasoning: string) => {
    setModifiedCode(newCode);
    setCurrentPrompt(prompt);
    setCurrentReasoning(reasoning);
    setDeploymentStatus('idle');
    addLog('info', 'Code modified by AI');
  };

  const handleVisualEdit = (selector: string, description: string) => {
    toast({
      title: 'Element Selected',
      description: `${selector}: ${description}`,
    });
    addLog('info', `Visual edit: ${selector}`);
  };

  const handleValidate = async () => {
    if (!modifiedCode || !selectedComponent) return;
    
    setDeploymentStatus('validating');
    addLog('info', 'Starting validation...');
    await validate(
      modifiedCode,
      selectedComponent.component_path,
      components.map(c => ({ component_path: c.component_path, dependencies: c.dependencies }))
    );
    setDeploymentStatus('idle');
    addLog('success', 'Validation complete');
  };

  const handleStage = async () => {
    if (!selectedComponent || !modifiedCode || !validationResult?.overall) return;

    addLog('info', 'Staging changes...');
    const change = await createChange({
      component_id: selectedComponent.id,
      component_path: selectedComponent.component_path,
      change_type: 'modify',
      before_content: originalCode || undefined,
      after_content: modifiedCode,
      grok_prompt: currentPrompt,
      grok_reasoning: currentReasoning,
    });

    if (change) {
      setCurrentChangeId(change.id);
      await updateChangeStatus(change.id, 'staged', { validation_results: validationResult });
      setDeploymentStatus('staged');
      addLog('success', 'Changes staged successfully');
      toast({
        title: 'Changes Staged',
        description: 'Changes are ready for deployment.',
      });
    }
  };

  const handleDeploy = async () => {
    if (!currentChangeId || !selectedComponent || !modifiedCode) return;

    setDeploymentStatus('deploying');
    addLog('info', 'Deploying changes...');

    try {
      const saved = await saveComponentContent(selectedComponent, modifiedCode);
      
      if (!saved) {
        throw new Error('Failed to save file content');
      }

      await updateChangeStatus(currentChangeId, 'deployed');
      setDeploymentStatus('deployed');
      setOriginalCode(modifiedCode);
      setModifiedCode(null);
      
      addLog('success', 'Deployment successful!');
      toast({
        title: 'Deployed Successfully',
        description: 'Changes have been saved and applied.',
      });
    } catch (err) {
      await updateChangeStatus(currentChangeId, 'failed', {
        error_message: err instanceof Error ? err.message : 'Deployment failed',
      });
      setDeploymentStatus('failed');
      addLog('error', `Deployment failed: ${err instanceof Error ? err.message : 'Unknown error'}`);
      toast({
        title: 'Deployment Failed',
        description: 'Check the error details and try again.',
        variant: 'destructive',
      });
    }
  };

  const handleReset = () => {
    setModifiedCode(null);
    setCurrentPrompt('');
    setCurrentReasoning('');
    resetValidation();
    setDeploymentStatus('idle');
    setCurrentChangeId(null);
    addLog('info', 'Changes reset');
  };

  const handleRollback = async (changeId: string) => {
    addLog('info', 'Rolling back changes...');
    const result = await rollbackChange(changeId);
    if (result) {
      addLog('success', 'Rollback complete');
      toast({
        title: 'Rolled Back',
        description: 'Changes have been reverted.',
      });
    }
  };

  // Status indicator
  const getStatusColor = () => {
    switch (deploymentStatus) {
      case 'deploying': return 'bg-amber-500 animate-pulse';
      case 'deployed': return 'bg-green-500';
      case 'failed': return 'bg-destructive';
      case 'staged': return 'bg-blue-500';
      case 'validating': return 'bg-amber-500 animate-pulse';
      default: return modifiedCode ? 'bg-amber-500' : 'bg-green-500';
    }
  };

  return (
    <div className="h-screen bg-background flex flex-col overflow-hidden">
      {/* Header - Lovable style */}
      <header className="shrink-0 h-12 border-b border-border/50 bg-card/50 backdrop-blur-sm">
        <div className="h-full px-3 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <Button variant="ghost" size="sm" className="h-7 px-2" asChild>
              <Link to="/admin">
                <ArrowLeft className="h-3.5 w-3.5" />
              </Link>
            </Button>
            
            <div className="flex items-center gap-2">
              <div className="p-1.5 rounded-md bg-primary/10">
                <Terminal className="h-3.5 w-3.5 text-primary" />
              </div>
              <span className="font-medium text-sm">Control Room</span>
              <div className={`h-2 w-2 rounded-full ${getStatusColor()}`} />
            </div>

            <div className="h-4 w-px bg-border/50" />
            
            <ControlRoomLayoutPresets />
          </div>

          <div className="flex items-center gap-3">
            <div className="flex items-center gap-1.5 text-xs text-muted-foreground">
              <Shield className="h-3 w-3" />
              <span className="hidden sm:inline">Protected</span>
            </div>
            
            {selectedComponent && (
              <div className="flex items-center gap-1.5 px-2 py-1 rounded-md bg-muted/50 text-xs">
                <Sparkles className="h-3 w-3 text-primary" />
                <span className="max-w-32 truncate">{selectedComponent.component_name}</span>
              </div>
            )}

            <PanicButton 
              onPanicComplete={() => {
                fetchChanges();
                addLog('warn', 'Panic button activated - all changes reverted');
                toast({
                  title: 'Changes Reverted',
                  description: 'Refresh the page to see updated state.',
                });
              }}
            />
          </div>
        </div>
      </header>

      {/* Main Content - Sidebar + Canvas */}
      <div className="flex-1 flex overflow-hidden">
        {/* Collapsible Sidebar - Navigator */}
        <ControlRoomSidebar
          open={sidebarOpen}
          onOpenChange={setSidebarOpen}
        >
          <NavigatorPanel
            groupedComponents={groupedComponents}
            selectedComponent={selectedComponent}
            onSelectComponent={setSelectedComponent}
            loading={componentsLoading}
          />
        </ControlRoomSidebar>

        {/* Main Canvas - Freeform Panels */}
        <main 
          ref={canvasRef}
          className="flex-1 relative overflow-hidden bg-muted/20"
        >
          {/* Chat Panel */}
          {isPanelVisible('chat') && (
            <ControlRoomPanel panelId="chat" title="Grok Ultra" icon="bot">
              <ControlRoomChatPanel
                selectedComponent={selectedComponent}
                componentCode={originalCode}
                onCodeChange={handleCodeChange}
                isProcessing={deploymentStatus === 'deploying' || validating}
              />
            </ControlRoomPanel>
          )}

          {/* Preview Panel */}
          {isPanelVisible('preview') && (
            <ControlRoomPanel panelId="preview" title="Preview" icon="eye">
              <ControlRoomPreviewPanel
                beforeCode={originalCode}
                afterCode={modifiedCode}
                componentName={selectedComponent?.component_name || null}
                componentPath={selectedComponent?.component_path}
                validationResult={validationResult}
                isValidating={validating}
                isStreaming={isStreaming}
                onVisualEdit={handleVisualEdit}
              />
            </ControlRoomPanel>
          )}

          {/* Code Panel */}
          {isPanelVisible('code') && (
            <ControlRoomPanel panelId="code" title="Code" icon="code">
              <div className="h-full flex items-center justify-center text-muted-foreground text-sm">
                Code diff view
              </div>
            </ControlRoomPanel>
          )}

          {/* Deploy Panel */}
          {isPanelVisible('deploy') && (
            <ControlRoomPanel panelId="deploy" title="Deploy" icon="rocket">
              <DeployPanel
                hasChanges={!!modifiedCode}
                validationResult={validationResult}
                isValidating={validating}
                componentName={selectedComponent?.component_name || null}
                isCritical={selectedComponent?.is_critical || false}
                onValidate={handleValidate}
                onStage={handleStage}
                onDeploy={handleDeploy}
                onReset={handleReset}
                status={deploymentStatus}
                changes={changes}
                onRollback={handleRollback}
              />
            </ControlRoomPanel>
          )}

          {/* Logs Panel */}
          {isPanelVisible('logs') && (
            <ControlRoomPanel panelId="logs" title="Logs" icon="terminal">
              <LogsPanel
                logs={logs.map((l, i) => ({ ...l, id: String(i), type: l.level }))}
                onClear={() => setLogs([])}
              />
            </ControlRoomPanel>
          )}

          {/* Empty state when no component selected */}
          {!selectedComponent && (
            <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
              <div className="text-center space-y-3 opacity-50">
                <Terminal className="h-12 w-12 mx-auto text-muted-foreground" />
                <div>
                  <p className="text-sm font-medium">Select a component to begin</p>
                  <p className="text-xs text-muted-foreground">
                    Use the sidebar to browse site components
                  </p>
                </div>
              </div>
            </div>
          )}
        </main>
      </div>
    </div>
  );
}

export default function ControlRoom() {
  return (
    <ControlRoomWorkspaceProvider>
      <ControlRoomContent />
    </ControlRoomWorkspaceProvider>
  );
}
