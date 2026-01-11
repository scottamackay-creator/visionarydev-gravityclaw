import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { ArrowLeft, Terminal, Shield, Zap } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { ResizableHandle, ResizablePanel, ResizablePanelGroup } from '@/components/ui/resizable';
import { SiteNavigator } from '@/components/admin/SiteNavigator';
import { ControlRoomChat } from '@/components/admin/ControlRoomChat';
import { SandboxPreview } from '@/components/admin/SandboxPreview';
import { DeploymentControls } from '@/components/admin/DeploymentControls';
import { RollbackPanel } from '@/components/admin/RollbackPanel';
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
    <div className="min-h-screen bg-background flex flex-col">
      {/* Header */}
      <header className="border-b border-border bg-card">
        <div className="container mx-auto px-4 py-3 flex items-center justify-between">
          <div className="flex items-center gap-4">
            <Button variant="ghost" size="sm" asChild>
              <Link to="/admin">
                <ArrowLeft className="h-4 w-4 mr-2" />
                Back
              </Link>
            </Button>
            <div className="flex items-center gap-2">
              <div className="p-2 rounded-lg bg-primary/10">
                <Terminal className="h-5 w-5 text-primary" />
              </div>
              <div>
                <h1 className="font-semibold">Control Room</h1>
                <p className="text-xs text-muted-foreground">Safe site modifications with AI</p>
              </div>
            </div>
        </div>
          <div className="flex items-center gap-4">
            <div className="flex items-center gap-2 text-sm text-muted-foreground">
              <Shield className="h-4 w-4" />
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

      {/* Main Content */}
      <main className="flex-1 container mx-auto p-4">
        <ResizablePanelGroup direction="horizontal" className="min-h-[calc(100vh-12rem)] rounded-lg border border-border">
          {/* Left Panel - Site Navigator */}
          <ResizablePanel defaultSize={20} minSize={15} maxSize={30}>
            <div className="h-full bg-card">
              <div className="p-3 border-b border-border flex items-center gap-2">
                <Zap className="h-4 w-4 text-primary" />
                <span className="font-medium text-sm">Site Components</span>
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

          {/* Center Panel - Chat */}
          <ResizablePanel defaultSize={35} minSize={25}>
            <div className="h-full bg-card border-x border-border">
              <ControlRoomChat
                selectedComponent={selectedComponent}
                componentCode={originalCode}
                onCodeChange={handleCodeChange}
                isProcessing={deploymentStatus === 'deploying'}
              />
            </div>
          </ResizablePanel>

          <ResizableHandle withHandle />

          {/* Right Panel - Preview & Deployment */}
          <ResizablePanel defaultSize={45} minSize={30}>
            <div className="h-full bg-card flex flex-col">
              {/* Preview */}
              <div className="flex-1 border-b border-border">
                <SandboxPreview
                  beforeCode={originalCode}
                  afterCode={modifiedCode}
                  componentName={selectedComponent?.component_name || null}
                  componentPath={selectedComponent?.component_path}
                  validationResult={validationResult}
                  isValidating={validating}
                  onRealtimeUpdate={(content) => {
                    setOriginalCode(content);
                  }}
                />
              </div>

              {/* Deployment Controls */}
              <div className="p-4 space-y-4">
                <DeploymentControls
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
                />
              </div>
            </div>
          </ResizablePanel>
        </ResizablePanelGroup>

        {/* Change History */}
        <div className="mt-4">
          <RollbackPanel
            changes={changes}
            onRollback={handleRollback}
            loading={changesLoading}
          />
        </div>
      </main>
    </div>
  );
}
