import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { ArrowLeft, Terminal, Shield, Zap, Smartphone, Tablet, Monitor } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { ResizableHandle, ResizablePanel, ResizablePanelGroup } from '@/components/ui/resizable';
import { SiteNavigator } from '@/components/admin/SiteNavigator';
import { ControlRoomChat } from '@/components/admin/ControlRoomChat';
import { ControlRoomPreview } from '@/components/admin/ControlRoomPreview';
import { ControlRoomBottomDrawer } from '@/components/admin/ControlRoomBottomDrawer';
import { PanicButton } from '@/components/admin/PanicButton';
import { useSiteComponents, SiteComponent } from '@/hooks/useSiteComponents';
import { useControlRoomChanges } from '@/hooks/useControlRoomChanges';
import { useChangeValidation } from '@/hooks/useChangeValidation';
import { useRealComponentContent } from '@/hooks/useRealComponentContent';
import { useToast } from '@/hooks/use-toast';

type DeploymentStatus = 'idle' | 'validating' | 'staged' | 'deploying' | 'deployed' | 'failed';

export default function ControlRoom() {
  const { groupedComponents, components, loading: componentsLoading } = useSiteComponents();
  const { changes, createChange, updateChangeStatus, rollbackChange, fetchChanges, loading: changesLoading } = useControlRoomChanges();
  const { validate, validating, result: validationResult, reset: resetValidation } = useChangeValidation();
  const { content: componentContent, fetchComponentContent, saveComponentContent, loading: contentLoading } = useRealComponentContent();
  const { toast } = useToast();

  const [selectedComponent, setSelectedComponent] = useState<SiteComponent | null>(null);
  const [originalCode, setOriginalCode] = useState<string | null>(null);
  const [modifiedCode, setModifiedCode] = useState<string | null>(null);
  const [currentPrompt, setCurrentPrompt] = useState<string>('');
  const [currentReasoning, setCurrentReasoning] = useState<string>('');
  const [deploymentStatus, setDeploymentStatus] = useState<DeploymentStatus>('idle');
  const [currentChangeId, setCurrentChangeId] = useState<string | null>(null);
  const [isStreaming, setIsStreaming] = useState(false);

  // Load real component content when selected
  useEffect(() => {
    if (selectedComponent) {
      fetchComponentContent(selectedComponent).then((result) => {
        if (result) {
          setOriginalCode(result.content);
          setModifiedCode(null);
          resetValidation();
          setDeploymentStatus('idle');
          setCurrentChangeId(null);
        }
      });
    } else {
      setOriginalCode(null);
      setModifiedCode(null);
    }
  }, [selectedComponent, fetchComponentContent, resetValidation]);

  const handleCodeChange = (newCode: string, prompt: string, reasoning: string) => {
    setModifiedCode(newCode);
    setCurrentPrompt(prompt);
    setCurrentReasoning(reasoning);
    setDeploymentStatus('idle');
  };

  const handleVisualEdit = (selector: string, description: string) => {
    // This could be used to populate the chat with an edit request
    toast({
      title: 'Element Selected',
      description: `${selector}: ${description}`,
    });
  };

  const handleValidate = async () => {
    if (!modifiedCode || !selectedComponent) return;
    
    setDeploymentStatus('validating');
    await validate(
      modifiedCode,
      selectedComponent.component_path,
      components.map(c => ({ component_path: c.component_path, dependencies: c.dependencies }))
    );
    setDeploymentStatus('idle');
  };

  const handleStage = async () => {
    if (!selectedComponent || !modifiedCode || !validationResult?.overall) return;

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
      toast({
        title: 'Changes Staged',
        description: 'Changes are ready for deployment.',
      });
    }
  };

  const handleDeploy = async () => {
    if (!currentChangeId || !selectedComponent || !modifiedCode) return;

    setDeploymentStatus('deploying');

    try {
      // Save the actual file content
      const saved = await saveComponentContent(selectedComponent, modifiedCode);
      
      if (!saved) {
        throw new Error('Failed to save file content');
      }

      await updateChangeStatus(currentChangeId, 'deployed');
      setDeploymentStatus('deployed');
      setOriginalCode(modifiedCode);
      setModifiedCode(null);
      
      toast({
        title: 'Deployed Successfully',
        description: 'Changes have been saved and applied.',
      });
    } catch (err) {
      await updateChangeStatus(currentChangeId, 'failed', {
        error_message: err instanceof Error ? err.message : 'Deployment failed',
      });
      setDeploymentStatus('failed');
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
  };

  const handleRollback = async (changeId: string) => {
    const result = await rollbackChange(changeId);
    if (result) {
      toast({
        title: 'Rolled Back',
        description: 'Changes have been reverted.',
      });
    }
  };

  return (
    <div className="h-screen bg-background flex flex-col overflow-hidden">
      {/* Header */}
      <header className="shrink-0 border-b border-border bg-card">
        <div className="px-4 py-2 flex items-center justify-between">
          <div className="flex items-center gap-4">
            <Button variant="ghost" size="sm" asChild>
              <Link to="/admin">
                <ArrowLeft className="h-4 w-4 mr-2" />
                Back
              </Link>
            </Button>
            <div className="flex items-center gap-2">
              <div className="p-1.5 rounded-lg bg-primary/10">
                <Terminal className="h-4 w-4 text-primary" />
              </div>
              <div>
                <h1 className="font-semibold text-sm">Control Room</h1>
                <p className="text-[10px] text-muted-foreground">Safe site modifications with AI</p>
              </div>
            </div>
          </div>
          <div className="flex items-center gap-4">
            <div className="flex items-center gap-2 text-xs text-muted-foreground">
              <Shield className="h-3.5 w-3.5" />
              <span>Protected Environment</span>
            </div>
            <PanicButton 
              onPanicComplete={() => {
                fetchChanges();
                toast({
                  title: 'Changes Reverted',
                  description: 'Refresh the page to see updated state.',
                });
              }}
            />
          </div>
        </div>
      </header>

      {/* Main Content - Lovable-style layout */}
      <main className="flex-1 flex flex-col overflow-hidden">
        <ResizablePanelGroup direction="horizontal" className="flex-1">
          {/* Left Panel - Site Navigator (narrower) */}
          <ResizablePanel defaultSize={15} minSize={12} maxSize={20}>
            <div className="h-full bg-card border-r border-border">
              <div className="p-2 border-b border-border flex items-center gap-2">
                <Zap className="h-3.5 w-3.5 text-primary" />
                <span className="font-medium text-xs">Components</span>
              </div>
              <SiteNavigator
                groupedComponents={groupedComponents}
                selectedComponent={selectedComponent}
                onSelectComponent={setSelectedComponent}
                loading={componentsLoading}
              />
            </div>
          </ResizablePanel>

          <ResizableHandle withHandle />

          {/* Center Panel - Chat (narrower) */}
          <ResizablePanel defaultSize={30} minSize={20} maxSize={40}>
            <div className="h-full bg-card border-r border-border">
              <ControlRoomChat
                selectedComponent={selectedComponent}
                componentCode={originalCode}
                onCodeChange={handleCodeChange}
                isProcessing={deploymentStatus === 'deploying'}
              />
            </div>
          </ResizablePanel>

          <ResizableHandle withHandle />

          {/* Right Panel - Live Preview (larger, main focus) */}
          <ResizablePanel defaultSize={55} minSize={40}>
            <div className="h-full flex flex-col bg-background">
              {/* Preview takes most of the space */}
              <div className="flex-1 overflow-hidden">
                <ControlRoomPreview
                  beforeCode={originalCode}
                  afterCode={modifiedCode}
                  componentName={selectedComponent?.component_name || null}
                  componentPath={selectedComponent?.component_path}
                  validationResult={validationResult}
                  isValidating={validating}
                  isStreaming={isStreaming}
                  onRealtimeUpdate={(content) => {
                    setOriginalCode(content);
                  }}
                  onVisualEdit={handleVisualEdit}
                />
              </div>

              {/* Collapsible Deployment Drawer */}
              <ControlRoomBottomDrawer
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
                changesLoading={changesLoading}
              />
            </div>
          </ResizablePanel>
        </ResizablePanelGroup>
      </main>
    </div>
  );
}
