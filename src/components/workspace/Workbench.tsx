import { useState, useCallback, useEffect, useRef } from "react";
import { Link, useNavigate } from "react-router-dom";
import { FreeformWorkspaceProvider, useFreeformWorkspace, type PanelType } from "./FreeformWorkspaceProvider";
import { FreeformLayoutPresets } from "./FreeformLayoutPresets";
import { SettingsDropdown } from "./SettingsDropdown";
import { FreeformPanel } from "./FreeformPanel";
import { CanvasWorkspace } from "./CanvasWorkspace";
import { ChatPanel } from "./panels/ChatPanel";
import { PreviewPanelView } from "./panels/PreviewPanelView";
import { CodePanel } from "./panels/CodePanel";
import { CodeEditorPanel } from "@/components/editor/CodeEditorPanel";
import { ComponentsPanel } from "./panels/ComponentsPanel";
import { ConsolePanel } from "./panels/ConsolePanel";
import { ProjectSettingsDialog } from "@/components/settings/ProjectSettingsDialog";
import { CollaboratorAvatars } from "@/components/editor/CollaboratorAvatars";
import { CanvasEditor, type CanvasElement } from "@/components/visual-editor/CanvasEditor";
import { LiveCursors, useCursorBroadcast } from "@/components/collaboration/LiveCursors";
import { MobileExportWizard } from "@/components/export/MobileExportWizard";
import { Button } from "@/components/ui/button";
import { QuickTopUpButton } from "@/components/credits/QuickTopUpButton";
import { Input } from "@/components/ui/input";
import { useAuth } from "@/contexts/AuthContext";
import { useProjectGrokChat } from "@/hooks/useProjectGrokChat";
import { useProjectHealth } from "@/hooks/useProjectHealth";
import { useBackgroundHealthScan } from "@/hooks/useBackgroundHealthScan";
import { useGrokProfile } from "@/hooks/useGrokProfile";
import { useAutoErrorRecovery } from "@/hooks/useAutoErrorRecovery";
import { useRealtimePresence } from "@/hooks/useRealtimePresence";
import { SkillModeSelector, type SkillMode } from "@/components/chat/SkillModeSelector";
import { StatusOrb } from "@/components/dashboard/StatusOrb";
import { VersionHistoryPanel } from "@/components/dashboard/VersionHistoryPanel";
import {
  ArrowLeft,
  Sparkles,
  Cloud,
  Loader2,
  ExternalLink,
  Eye,
  MessageSquare,
  Code,
  Puzzle,
  Terminal,
  Settings,
  FileCode,
  Users,
  Palette,
  MousePointer2,
  Smartphone,
  PenTool,
  Gauge,
} from "lucide-react";
import { EnhancedThemeEditor } from "@/components/theme/EnhancedThemeEditor";
import { DeviceSelector, type DeviceType } from "@/components/preview/DeviceFrame";
import { toast } from "sonner";
import { usePreviewCode } from "@/hooks/usePreviewCode";
import { supabase } from "@/integrations/supabase/client";
import { PublishSuccessModal } from "@/components/publish/PublishSuccessModal";
import { BuildProgressStepper } from "@/components/chat/BuildProgressStepper";
import { useAutoScroll } from "@/hooks/useAutoScroll";
import { PerformanceAnalyzer } from "@/components/chat/PerformanceAnalyzer";

const PANEL_INFO: Record<PanelType, { title: string; icon: React.ReactNode }> = {
  preview: { title: 'Preview', icon: <Eye className="w-3.5 h-3.5" /> },
  chat: { title: 'Chat', icon: <MessageSquare className="w-3.5 h-3.5" /> },
  code: { title: 'Code', icon: <Code className="w-3.5 h-3.5" /> },
  editor: { title: 'Editor', icon: <FileCode className="w-3.5 h-3.5" /> },
  components: { title: 'Components', icon: <Puzzle className="w-3.5 h-3.5" /> },
  console: { title: 'Console', icon: <Terminal className="w-3.5 h-3.5" /> },
  canvas: { title: 'Canvas', icon: <PenTool className="w-3.5 h-3.5" /> },
};

interface WorkbenchProps {
  projectId?: string;
}

function WorkbenchContent({ projectId }: WorkbenchProps) {
  const { user } = useAuth();
  const navigate = useNavigate();
  const { getVisiblePanels } = useFreeformWorkspace();
  
  const [skillMode, setSkillMode] = useState<SkillMode>("beginner");
  const [historyOpen, setHistoryOpen] = useState(false);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [themeEditorOpen, setThemeEditorOpen] = useState(false);
  const [previewDevice, setPreviewDevice] = useState<DeviceType>("desktop");
  const [visualEditMode, setVisualEditMode] = useState(false);
  const [projectTitle, setProjectTitle] = useState("");
  const [editingTitle, setEditingTitle] = useState(false);
  const [greetingSent, setGreetingSent] = useState(false);
  const [consoleMessages, setConsoleMessages] = useState<Array<{type: string; message: string; timestamp: Date}>>([]);
  const [useMonacoEditor, setUseMonacoEditor] = useState(true);
  const [exportWizardOpen, setExportWizardOpen] = useState(false);
  const [canvasElements, setCanvasElements] = useState<CanvasElement[]>([]);
  const [selectedCanvasElement, setSelectedCanvasElement] = useState<string | null>(null);
  const [showPublishSuccess, setShowPublishSuccess] = useState(false);
  const [isFirstPublish, setIsFirstPublish] = useState(false);
  const [showPerformanceAnalyzer, setShowPerformanceAnalyzer] = useState(false);

  const {
    project,
    loadingProject,
    saving,
    publishing,
    lastSaved,
    createProject,
    saveProject,
    updateProjectTitle,
    publishProject,
    unpublishProject,
    messages,
    isLoading,
    isStreaming,
    currentSession,
    sessions,
    sendMessage,
    loadSessions,
    loadSession,
    clearChat,
    deleteSession,
  } = useProjectGrokChat({ projectId });

  const healthAnalysis = useProjectHealth(messages);
  const { health, debouncedScan } = useBackgroundHealthScan(project?.id);
  const { learnFromMessages } = useGrokProfile();

  // Use the new preview code hook for smooth streaming transitions
  const handleRepromptNeeded = useCallback(() => {
    sendMessage("Please output the complete HTML in a single ```html code block.", skillMode);
  }, [sendMessage, skillMode]);

  const handleApiKeyNeeded = useCallback((service?: string) => {
    toast.info(`This feature requires a ${service || 'API'} key.`);
  }, []);

  const {
    previewCode,
    displayCode,
    hasValidPreview,
    setPreviewCode,
    showRepromptBanner,
    setShowRepromptBanner,
    apiKeyNeeded,
    resetRepromptAttempts,
  } = usePreviewCode({
    messages,
    isStreaming,
    isLoading,
    initialCode: project?.html_content || undefined,
    onRepromptNeeded: handleRepromptNeeded,
    onApiKeyNeeded: handleApiKeyNeeded,
  });

  const handleRecoveryAttempt = useCallback((prompt: string) => {
    sendMessage(prompt, skillMode);
  }, [sendMessage, skillMode]);

  const {
    isRecovering,
    autoFixAvailable,
    handlePreviewError,
    attemptRecovery,
  } = useAutoErrorRecovery({
    onRecoveryAttempt: handleRecoveryAttempt,
    enabled: true,
  });

  // Real-time collaboration
  const { collaborators, isConnected, updateCursor } = useRealtimePresence({
    projectId: project?.id || null,
    enabled: !!project?.id,
  });

  // Broadcast cursor position
  useCursorBroadcast((pos) => updateCursor(pos), 50);

  // Convert collaborators to cursor format for LiveCursors
  const cursors = collaborators.map(c => ({
    id: c.id,
    name: c.displayName || c.email?.split('@')[0] || 'User',
    color: c.color,
    x: c.cursor?.x || 0,
    y: c.cursor?.y || 0,
    lastSeen: c.lastSeen,
  }));

  const loadSessionsRef = useRef(loadSessions);
  loadSessionsRef.current = loadSessions;

  useEffect(() => {
    if (user) {
      loadSessionsRef.current();
    }
  }, [user]);

  // Auto-scroll handled by ChatPanel component

  useEffect(() => {
    if (project) {
      setProjectTitle(project.title);
    }
  }, [project]);

  const sendMessageRef = useRef(sendMessage);
  sendMessageRef.current = sendMessage;

  useEffect(() => {
    const triggerGreeting = async () => {
      if (!project || greetingSent || loadingProject || isLoading) return;
      if (messages.length > 0) return;
      const projectContext = (project as any).project_context;
      if (projectContext) {
        setGreetingSent(true);
        const greetingPrompt = `[NEW PROJECT CONTEXT]\nProject Name: ${project.title}\nUser's Vision: ${projectContext}\n\n[INSTRUCTIONS]\nGreet me warmly, acknowledge my project vision, and ask what I'd like to build first.`;
        sendMessageRef.current(greetingPrompt, skillMode);
      }
    };
    triggerGreeting();
  }, [project, greetingSent, loadingProject, isLoading, messages.length, skillMode]);

  const handleRegeneratePreview = useCallback(() => {
    setShowRepromptBanner(false);
    resetRepromptAttempts();
    sendMessage("Generate a complete visual HTML preview. Output ONLY the ```html code block first.", skillMode);
  }, [sendMessage, skillMode, setShowRepromptBanner, resetRepromptAttempts]);

  const saveProjectRef = useRef(saveProject);
  saveProjectRef.current = saveProject;
  const learnFromMessagesRef = useRef(learnFromMessages);
  learnFromMessagesRef.current = learnFromMessages;

  useEffect(() => {
    if (previewCode && project?.id) {
      const timeoutId = setTimeout(() => saveProjectRef.current(previewCode), 2000);
      debouncedScan(previewCode);
      return () => clearTimeout(timeoutId);
    }
  }, [previewCode, project?.id, debouncedScan]);

  useEffect(() => {
    if (!isStreaming && messages.length >= 2) {
      const timer = setTimeout(() => learnFromMessagesRef.current(messages), 1000);
      return () => clearTimeout(timer);
    }
  }, [isStreaming, messages]);

  const handleVersionRestore = (html: string) => {
    setPreviewCode(html);
    toast.success("Version restored");
  };

  const handleSend = async (content: string) => {
    if (!project) {
      const title = content.slice(0, 50) + (content.length > 50 ? "..." : "");
      const newProjectId = await createProject(title, content);
      if (newProjectId) {
        navigate(`/chat/${newProjectId}`, { replace: true });
      }
    }
    sendMessage(content, skillMode);
  };

  const handleNewChat = () => {
    clearChat();
    setPreviewCode(undefined);
    navigate("/chat");
  };

  const handleSelectSession = (sessionId: string) => {
    loadSession(sessionId);
    const session = sessions.find((s) => s.id === sessionId);
    if (session && session.persona) setSkillMode(session.persona as SkillMode);
    setHistoryOpen(false);
  };

  const handleSaveTitle = async () => {
    if (projectTitle.trim() && project) {
      await updateProjectTitle(projectTitle.trim());
      setEditingTitle(false);
    }
  };

  const handlePublish = async () => {
    if (!previewCode) {
      toast.error("Nothing to publish");
      return;
    }
    
    // Check if this is first publish
    const wasPublishedBefore = project?.is_published || project?.published_url;
    
    const url = await publishProject(previewCode);
    if (url) {
      navigator.clipboard.writeText(url);
      setIsFirstPublish(!wasPublishedBefore);
      setShowPublishSuccess(true);
    }
  };

  const handleUnpublish = async () => {
    await unpublishProject();
  };

  const handleConsoleLog = useCallback((type: string, message: string) => {
    setConsoleMessages(prev => [...prev.slice(-99), { type, message, timestamp: new Date() }]);
  }, []);

  const handleMobileExport = async (config: any, target: string) => {
    const response = await supabase.functions.invoke('export-platform', {
      body: { projectId: project?.id, config, target }
    });
    if (response.error) {
      toast.error(`Export failed: ${response.error.message}`);
      throw response.error;
    }
    toast.success(`${target.toUpperCase()} export complete!`);
  };

  if (loadingProject) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background">
        <Loader2 className="w-8 h-8 animate-spin text-primary" />
      </div>
    );
  }

  const visiblePanels = getVisiblePanels();

  const renderPanelContent = (panelId: PanelType) => {
    switch (panelId) {
      case 'preview':
        return (
          <PreviewPanelView
            code={displayCode}
            isStreaming={isStreaming}
            isPublished={project?.is_published}
            publishedUrl={project?.published_url}
            publishing={publishing}
            onFeedback={handleSend}
            onPublish={handlePublish}
            onGeneratePreview={() => handleSend("Generate a complete visual HTML preview")}
            onError={handlePreviewError}
            onConsoleLog={handleConsoleLog}
            device={previewDevice}
            visualEditMode={visualEditMode}
            onVisualEdit={handleSend}
          />
        );
      case 'chat':
        return (
          <ChatPanel
            messages={messages}
            isLoading={isLoading}
            isStreaming={isStreaming}
            skillMode={skillMode}
            sessions={sessions}
            currentSession={currentSession}
            historyOpen={historyOpen}
            onHistoryOpenChange={setHistoryOpen}
            onSend={handleSend}
            onNewChat={handleNewChat}
            onSelectSession={handleSelectSession}
            onDeleteSession={deleteSession}
            project={project}
            greetingSent={greetingSent}
            showRepromptBanner={showRepromptBanner}
            onRegeneratePreview={handleRegeneratePreview}
            apiKeyNeeded={apiKeyNeeded}
            healthAnalysis={healthAnalysis}
            isRecovering={isRecovering}
            autoFixAvailable={autoFixAvailable}
            onAttemptRecovery={attemptRecovery}
            currentContent={previewCode}
            projectId={project?.id}
            onContentRestore={(html) => setPreviewCode(html)}
          />
        );
      case 'code':
        return <CodePanel code={displayCode} />;
      case 'editor':
        return (
          <CodeEditorPanel 
            projectId={project?.id || null}
            onPreviewUpdate={(html, css, js) => {
              // Combine into single preview
              const combined = `${html}<style>${css}</style><script>${js}</script>`;
              setPreviewCode(combined);
            }}
          />
        );
      case 'components':
        return <ComponentsPanel onAddComponent={handleSend} />;
      case 'console':
        return <ConsolePanel logs={consoleMessages} onClear={() => setConsoleMessages([])} />;
      case 'canvas':
        return (
          <CanvasEditor
            elements={canvasElements}
            onElementsChange={setCanvasElements}
            selectedId={selectedCanvasElement}
            onSelectElement={setSelectedCanvasElement}
          />
        );
      default:
        return null;
    }
  };

  return (
    <div className="flex flex-col h-screen w-full bg-background overflow-hidden">
      {/* Header - Streamlined */}
      <header className="flex items-center justify-between h-12 px-2 sm:px-3 border-b border-border/50 bg-card/30 backdrop-blur-sm shrink-0 gap-2">
        <div className="flex items-center gap-2 min-w-0 flex-shrink">
          <Button variant="ghost" size="icon" asChild className="shrink-0 h-8 w-8">
            <Link to="/dashboard"><ArrowLeft className="w-4 h-4" /></Link>
          </Button>
          
          {project ? (
            editingTitle ? (
              <Input
                value={projectTitle}
                onChange={(e) => setProjectTitle(e.target.value)}
                className="h-8 w-32 sm:w-40 text-sm"
                onBlur={handleSaveTitle}
                onKeyDown={(e) => e.key === "Enter" && handleSaveTitle()}
                autoFocus
              />
            ) : (
              <button
                onClick={() => setEditingTitle(true)}
                className="flex items-center gap-1.5 hover:bg-muted/30 px-2 py-1 rounded transition-colors min-w-0"
              >
                <Sparkles className="w-4 h-4 text-primary shrink-0" />
                <span className="font-medium text-sm truncate max-w-[160px]">{project.title}</span>
              </button>
            )
          ) : (
            <div className="flex items-center gap-1.5">
              <Sparkles className="w-4 h-4 text-primary" />
              <span className="font-medium text-sm">VisionaryDev</span>
            </div>
          )}
        </div>

        {/* Build Progress Stepper - Show for first-time projects */}
        {project && !project.is_published && (
          <div className="hidden md:flex">
            <BuildProgressStepper
              hasMessages={messages.length > 0}
              hasPreview={hasValidPreview}
              isPublished={project.is_published}
            />
          </div>
        )}

        <div className="flex items-center gap-1.5">
          {/* Collaborators */}
          {collaborators.length > 0 && (
            <div className="hidden sm:flex items-center gap-2 mr-2 pr-2 border-r border-border/50">
              <CollaboratorAvatars collaborators={collaborators} />
              {isConnected && (
                <span className="text-[10px] text-green-500 flex items-center gap-1">
                  <span className="w-1.5 h-1.5 rounded-full bg-green-500 animate-pulse" />
                  Live
                </span>
              )}
            </div>
          )}
          
          {/* Layout Presets */}
          <FreeformLayoutPresets />

          {/* Device Preview Selector */}
          <DeviceSelector 
            value={previewDevice} 
            onChange={setPreviewDevice}
            className="hidden md:flex"
          />

          {/* Visual Edit Toggle */}
          <Button 
            variant={visualEditMode ? "secondary" : "ghost"}
            size="sm" 
            className="h-8 gap-1.5 text-xs"
            onClick={() => setVisualEditMode(!visualEditMode)}
            aria-label={visualEditMode ? "Disable visual editing" : "Enable visual editing"}
          >
            <MousePointer2 className="w-4 h-4" />
            <span className="hidden sm:inline">Edit</span>
          </Button>

          {/* Theme Editor */}
          <Button 
            variant="ghost" 
            size="sm" 
            className="h-8 gap-1.5 text-xs"
            onClick={() => setThemeEditorOpen(true)}
            aria-label="Open theme editor"
          >
            <Palette className="w-4 h-4" />
            <span className="hidden sm:inline">Theme</span>
          </Button>

          {/* Mobile Export */}
          {project && (
            <Button 
              variant="outline" 
              size="sm" 
              className="h-8 gap-1.5 text-xs"
              onClick={() => setExportWizardOpen(true)}
              aria-label="Export to mobile"
            >
              <Smartphone className="w-3.5 h-3.5" />
              <span className="hidden lg:inline">Export</span>
            </Button>
          )}

          {/* Performance Analyzer */}
          {project && (
            <Button 
              variant="ghost" 
              size="sm" 
              className="h-8 gap-1.5 text-xs"
              onClick={() => setShowPerformanceAnalyzer(true)}
              aria-label="Performance analyzer"
            >
              <Gauge className="w-4 h-4" />
              <span className="hidden lg:inline">Perf</span>
            </Button>
          )}
          
          {/* Health Status */}
          {project && (
            <div className="hidden md:block">
              <StatusOrb
                status={health.status}
                performanceScore={health.performanceScore}
                securityScore={health.securityScore}
                accessibilityScore={health.accessibilityScore}
                seoScore={health.seoScore}
                size="sm"
              />
            </div>
          )}

          {/* Publish Button */}
          {project && (
            project.is_published ? (
              <Button variant="outline" size="sm" className="h-8 gap-1.5 text-xs" onClick={() => window.open(project.published_url!, "_blank")}>
                <ExternalLink className="w-3.5 h-3.5" />
                <span className="hidden sm:inline">Live</span>
              </Button>
            ) : (
              <Button
                size="sm"
                className="h-8 gap-1.5 text-xs bg-gradient-to-r from-primary to-secondary"
                onClick={handlePublish}
                disabled={publishing || !previewCode}
              >
                {publishing ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Cloud className="w-3.5 h-3.5" />}
                <span className="hidden sm:inline">Publish</span>
              </Button>
            )
          )}

          {/* Quick Top-Up */}
          <QuickTopUpButton compact />

          {/* Project Settings */}
          {project && (
            <Button 
              variant="ghost" 
              size="icon" 
              className="h-8 w-8"
              onClick={() => setSettingsOpen(true)}
              aria-label="Project settings"
            >
              <Settings className="w-4 h-4" />
            </Button>
          )}

          {/* Settings Dropdown */}
          <SettingsDropdown />
          
          {/* Skill Mode */}
          <div className="hidden sm:block">
            <SkillModeSelector selected={skillMode} onSelect={setSkillMode} />
          </div>
        </div>
      </header>

      {/* Project Settings Dialog */}
      <ProjectSettingsDialog
        open={settingsOpen}
        onOpenChange={setSettingsOpen}
        projectId={project?.id || null}
        projectTitle={project?.title}
      />

      {/* Theme Editor */}
      <EnhancedThemeEditor 
        open={themeEditorOpen} 
        onOpenChange={setThemeEditorOpen}
        projectPreview={displayCode}
      />

      {/* Mobile Export Wizard */}
      <MobileExportWizard
        open={exportWizardOpen}
        onOpenChange={setExportWizardOpen}
        projectName={project?.title || 'My App'}
        onExport={handleMobileExport}
      />

      {/* Freeform Canvas Workspace */}
      <CanvasWorkspace>
        {visiblePanels.map((panel) => {
          const info = PANEL_INFO[panel.id];
          return (
            <FreeformPanel
              key={panel.id}
              panelId={panel.id}
              title={info.title}
              icon={info.icon}
            >
              {renderPanelContent(panel.id)}
            </FreeformPanel>
          );
        })}
      </CanvasWorkspace>

      {/* Live Cursors for collaboration */}
      {cursors.length > 0 && <LiveCursors cursors={cursors} showLabels />}

      {/* Publish Success Modal */}
      <PublishSuccessModal
        open={showPublishSuccess}
        onOpenChange={setShowPublishSuccess}
        publishedUrl={project?.published_url || ""}
        projectTitle={project?.title || "My Project"}
        isFirstPublish={isFirstPublish}
      />

      {/* Performance Analyzer Overlay */}
      {showPerformanceAnalyzer && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-sm">
          <PerformanceAnalyzer
            html={previewCode}
            css=""
            js=""
            onClose={() => setShowPerformanceAnalyzer(false)}
            onApplyOptimization={(changes) => {
              toast.success("Optimizations applied");
              setShowPerformanceAnalyzer(false);
            }}
          />
        </div>
      )}
    </div>
  );
}

export function Workbench({ projectId }: WorkbenchProps) {
  return (
    <FreeformWorkspaceProvider>
      <WorkbenchContent projectId={projectId} />
    </FreeformWorkspaceProvider>
  );
}
