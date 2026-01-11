import { useState, useCallback, useEffect, useRef } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useWorkspace } from "./WorkspaceProvider";
import { PanelToolbar } from "./PanelToolbar";
import { LayoutPresets } from "./LayoutPresets";
import { DraggablePanel } from "./DraggablePanel";
import { DropZone } from "./DropZone";
import { DragOverlay } from "./DragOverlay";
import { ChatPanel } from "./panels/ChatPanel";
import { PreviewPanelView } from "./panels/PreviewPanelView";
import { CodePanel } from "./panels/CodePanel";
import { ComponentsPanel } from "./panels/ComponentsPanel";
import { ConsolePanel } from "./panels/ConsolePanel";
import {
  ResizableHandle,
  ResizablePanel,
  ResizablePanelGroup,
} from "@/components/ui/resizable";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useAuth } from "@/contexts/AuthContext";
import { useProjectGrokChat } from "@/hooks/useProjectGrokChat";
import { useProjectHealth } from "@/hooks/useProjectHealth";
import { useBackgroundHealthScan } from "@/hooks/useBackgroundHealthScan";
import { useGrokProfile } from "@/hooks/useGrokProfile";
import { useTutorialProgress } from "@/hooks/useTutorialProgress";
import { useAutoErrorRecovery } from "@/hooks/useAutoErrorRecovery";
import { SkillModeSelector, type SkillMode } from "@/components/chat/SkillModeSelector";
import { UserPreferencesPanel } from "@/components/chat/UserPreferencesPanel";
import { TutorialTrackSelector } from "@/components/chat/TutorialTrackSelector";
import { TutorialCelebration } from "@/components/chat/TutorialCelebration";
import { StatusOrb } from "@/components/dashboard/StatusOrb";
import { VersionHistoryPanel } from "@/components/dashboard/VersionHistoryPanel";
import {
  ArrowLeft,
  Sparkles,
  Cloud,
  CloudOff,
  Loader2,
  Check,
  ExternalLink,
  Eye,
  MessageSquare,
  Code,
  Puzzle,
  Terminal,
} from "lucide-react";
import { toast } from "sonner";
import { type TutorialType, TUTORIAL_TRACKS } from "@/data/tutorialContent";
import { extractPreviewContent, needsPreviewReprompt, detectApiKeyRequest } from "@/utils/codeBuilder";
import { cn } from "@/lib/utils";
import type { PanelType } from "./WorkspaceProvider";

const PANEL_INFO: Record<PanelType, { title: string; icon: React.ReactNode }> = {
  preview: { title: 'Preview', icon: <Eye className="w-4 h-4" /> },
  chat: { title: 'Chat', icon: <MessageSquare className="w-4 h-4" /> },
  code: { title: 'Code', icon: <Code className="w-4 h-4" /> },
  components: { title: 'Components', icon: <Puzzle className="w-4 h-4" /> },
  console: { title: 'Console', icon: <Terminal className="w-4 h-4" /> },
};

interface WorkbenchProps {
  projectId?: string;
}

export function Workbench({ projectId }: WorkbenchProps) {
  const { user } = useAuth();
  const navigate = useNavigate();
  const { getVisiblePanels, layout } = useWorkspace();
  
  const [skillMode, setSkillMode] = useState<SkillMode>("tutorial");
  const [historyOpen, setHistoryOpen] = useState(false);
  const [previewCode, setPreviewCode] = useState<string | undefined>();
  const [projectTitle, setProjectTitle] = useState("");
  const [editingTitle, setEditingTitle] = useState(false);
  const [greetingSent, setGreetingSent] = useState(false);
  const [consoleMessages, setConsoleMessages] = useState<Array<{type: string; message: string; timestamp: Date}>>([]);
  const messagesEndRef = useRef<HTMLDivElement>(null);
  
  // Auto-reprompt state
  const [repromptAttempts, setRepromptAttempts] = useState(0);
  const [showRepromptBanner, setShowRepromptBanner] = useState(false);
  const [apiKeyNeeded, setApiKeyNeeded] = useState<{ needed: boolean; service?: string }>({ needed: false });
  const lastProcessedMessageId = useRef<string | null>(null);
  
  // Tutorial state
  const [showTutorialSelector, setShowTutorialSelector] = useState(false);
  const [showCelebration, setShowCelebration] = useState(false);
  const [celebrationMessage, setCelebrationMessage] = useState("");
  const [tutorialSkipped, setTutorialSkipped] = useState(false);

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

  const {
    progress: tutorialProgress,
    startTutorial,
    nextStep,
    goToStep,
    getCurrentStep,
    getTrack,
    isInTutorial
  } = useTutorialProgress(project?.id);

  const loadSessionsRef = useRef(loadSessions);
  loadSessionsRef.current = loadSessions;

  useEffect(() => {
    if (skillMode === 'tutorial' && !projectId && !tutorialProgress && !tutorialSkipped && user) {
      setShowTutorialSelector(true);
    }
  }, [skillMode, projectId, tutorialProgress, tutorialSkipped, user]);

  useEffect(() => {
    if (user) {
      loadSessionsRef.current();
    }
  }, [user]);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  useEffect(() => {
    if (project) {
      setProjectTitle(project.title);
      if (project.html_content) {
        setPreviewCode(project.html_content);
      }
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

  const [streamingCode, setStreamingCode] = useState<string | undefined>();

  useEffect(() => {
    if (isStreaming && messages.length > 0) {
      const lastMessage = messages[messages.length - 1];
      if (lastMessage.role === "assistant") {
        const { hasValidPreview, combinedHtml } = extractPreviewContent(lastMessage.content);
        if (hasValidPreview && combinedHtml) {
          setStreamingCode(combinedHtml);
        }
      }
    } else {
      setStreamingCode(undefined);
    }
  }, [isStreaming, messages]);

  useEffect(() => {
    if (isStreaming) return;
    for (let i = messages.length - 1; i >= 0; i--) {
      const message = messages[i];
      if (message.role === "assistant") {
        const { hasValidPreview, combinedHtml } = extractPreviewContent(message.content);
        if (hasValidPreview && combinedHtml) {
          setPreviewCode(combinedHtml);
          return;
        }
      }
    }
  }, [messages, isStreaming]);

  useEffect(() => {
    if (isStreaming || isLoading || messages.length === 0) return;
    const lastMessage = messages[messages.length - 1];
    if (lastMessage.role !== "assistant") return;
    if (lastProcessedMessageId.current === lastMessage.id) return;
    lastProcessedMessageId.current = lastMessage.id;
    const { hasValidPreview, combinedHtml } = extractPreviewContent(lastMessage.content);
    const apiCheck = detectApiKeyRequest(lastMessage.content);
    if (apiCheck.needed) {
      setApiKeyNeeded(apiCheck);
      toast.info(`This feature requires a ${apiCheck.service || 'API'} key.`);
    }
    if (hasValidPreview && combinedHtml) {
      setRepromptAttempts(0);
      setShowRepromptBanner(false);
      return;
    }
    if (needsPreviewReprompt(lastMessage.content, hasValidPreview)) {
      if (repromptAttempts < 1) {
        setRepromptAttempts(prev => prev + 1);
        sendMessageRef.current("Please output the complete HTML in a single ```html code block.", skillMode);
      } else {
        setShowRepromptBanner(true);
      }
    }
  }, [isStreaming, isLoading, messages, skillMode, repromptAttempts]);

  const displayCode = isStreaming && streamingCode ? streamingCode : previewCode;

  const handleRegeneratePreview = useCallback(() => {
    setShowRepromptBanner(false);
    setRepromptAttempts(0);
    sendMessage("Generate a complete visual HTML preview. Output ONLY the ```html code block first.", skillMode);
  }, [sendMessage, skillMode]);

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

  const handleSelectTutorialTrack = async (track: TutorialType) => {
    setShowTutorialSelector(false);
    const trackData = TUTORIAL_TRACKS[track];
    const newProjectId = await createProject(`${trackData.name} Tutorial`, `Building a ${trackData.name.toLowerCase()}`);
    if (newProjectId) {
      await startTutorial(track, newProjectId);
      navigate(`/chat/${newProjectId}`, { replace: true });
    }
  };

  const handleSkipTutorial = () => {
    setShowTutorialSelector(false);
    setTutorialSkipped(true);
  };

  const handleTutorialNextStep = async () => {
    const step = getCurrentStep();
    if (step?.celebration) {
      setCelebrationMessage(step.celebration);
      setShowCelebration(true);
    }
    await nextStep();
  };

  const handleTutorialPrevStep = async () => {
    if (tutorialProgress && tutorialProgress.currentStep > 1) {
      await goToStep(tutorialProgress.currentStep - 1);
    }
  };

  const handleCelebrationContinue = () => {
    setShowCelebration(false);
    if (tutorialProgress?.completed) navigate('/dashboard');
  };

  const handleCelebrationClose = () => {
    setShowCelebration(false);
    navigate('/dashboard');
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
    const url = await publishProject(previewCode);
    if (url) {
      navigator.clipboard.writeText(url);
      toast.success("Published! URL copied");
    }
  };

  const handleUnpublish = async () => {
    await unpublishProject();
  };

  const handleConsoleLog = useCallback((type: string, message: string) => {
    setConsoleMessages(prev => [...prev.slice(-99), { type, message, timestamp: new Date() }]);
  }, []);

  if (loadingProject) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background">
        <Loader2 className="w-8 h-8 animate-spin text-primary" />
      </div>
    );
  }

  const currentTutorialStep = getCurrentStep();
  const currentTrack = getTrack();
  const visiblePanels = getVisiblePanels();

  const renderPanel = (panelId: string) => {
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
            isInTutorial={isInTutorial}
            tutorialProgress={tutorialProgress}
            currentTutorialStep={currentTutorialStep}
            currentTrack={currentTrack}
            onTutorialNextStep={handleTutorialNextStep}
            onTutorialPrevStep={handleTutorialPrevStep}
            onTutorialExit={() => navigate('/dashboard')}
          />
        );
      case 'code':
        return <CodePanel code={displayCode} />;
      case 'components':
        return <ComponentsPanel onAddComponent={handleSend} />;
      case 'console':
        return <ConsolePanel logs={consoleMessages} onClear={() => setConsoleMessages([])} />;
      default:
        return null;
    }
  };

  return (
    <div className="flex flex-col h-screen w-full bg-background overflow-hidden">
      {/* Tutorial Modals */}
      {showTutorialSelector && (
        <TutorialTrackSelector onSelectTrack={handleSelectTutorialTrack} onSkip={handleSkipTutorial} />
      )}
      {showCelebration && (
        <TutorialCelebration
          message={celebrationMessage}
          badgeName={tutorialProgress?.completed ? currentTrack?.badge : undefined}
          isComplete={tutorialProgress?.completed}
          onContinue={handleCelebrationContinue}
          onClose={handleCelebrationClose}
        />
      )}

      {/* Header */}
      <header className="flex items-center justify-between h-14 px-2 sm:px-4 border-b border-border bg-card/50 backdrop-blur-sm shrink-0 gap-2">
        <div className="flex items-center gap-2 min-w-0 flex-shrink">
          <Button variant="ghost" size="icon" asChild className="shrink-0 h-10 w-10">
            <Link to="/dashboard"><ArrowLeft className="w-5 h-5" /></Link>
          </Button>
          <div className="h-6 w-px bg-border hidden sm:block" />
          
          {project ? (
            editingTitle ? (
              <Input
                value={projectTitle}
                onChange={(e) => setProjectTitle(e.target.value)}
                className="h-9 w-32 sm:w-48"
                onBlur={handleSaveTitle}
                onKeyDown={(e) => e.key === "Enter" && handleSaveTitle()}
                autoFocus
              />
            ) : (
              <button
                onClick={() => setEditingTitle(true)}
                className="flex items-center gap-2 hover:bg-muted/50 px-2 py-1 rounded transition-colors min-w-0"
              >
                <Sparkles className="w-5 h-5 text-primary shrink-0" />
                <span className="font-semibold truncate max-w-[200px]">{project.title}</span>
              </button>
            )
          ) : (
            <div className="flex items-center gap-2">
              <Sparkles className="w-5 h-5 text-primary" />
              <span className="font-semibold">VisionaryDev</span>
            </div>
          )}
        </div>

        <div className="flex items-center gap-2">
          {/* Layout Presets */}
          <LayoutPresets />
          
          {/* Panel Toolbar */}
          <PanelToolbar />
          
          <div className="h-6 w-px bg-border hidden sm:block" />
          
          {/* Health Status */}
          {project && (
            <div className="hidden md:block">
              <StatusOrb
                status={health.status}
                performanceScore={health.performanceScore}
                securityScore={health.securityScore}
                accessibilityScore={health.accessibilityScore}
                seoScore={health.seoScore}
                size="md"
              />
            </div>
          )}

          {/* Save Status */}
          {project && (
            <div className="flex items-center text-sm text-muted-foreground">
              {saving ? <Loader2 className="w-4 h-4 animate-spin" /> : lastSaved ? <Check className="w-4 h-4 text-green-500" /> : null}
            </div>
          )}

          {/* Version History */}
          {project && (
            <div className="hidden sm:block">
              <VersionHistoryPanel projectId={project.id} currentHtml={previewCode} onRestore={handleVersionRestore} />
            </div>
          )}

          {/* Publish Button */}
          {project && (
            <>
              {project.is_published ? (
                <div className="flex items-center gap-1">
                  <Button variant="outline" size="icon" className="h-10 w-10" onClick={() => window.open(project.published_url!, "_blank")}>
                    <ExternalLink className="w-4 h-4" />
                  </Button>
                  <Button variant="ghost" size="icon" className="h-10 w-10 hidden sm:flex" onClick={handleUnpublish} disabled={publishing}>
                    <CloudOff className="w-4 h-4" />
                  </Button>
                </div>
              ) : (
                <Button
                  variant="default"
                  size="icon"
                  className="h-10 w-10 bg-gradient-to-r from-primary to-secondary"
                  onClick={handlePublish}
                  disabled={publishing || !previewCode}
                >
                  {publishing ? <Loader2 className="w-4 h-4 animate-spin" /> : <Cloud className="w-4 h-4" />}
                </Button>
              )}
            </>
          )}

          <div className="h-6 w-px bg-border hidden sm:block" />
          <div className="hidden sm:block"><UserPreferencesPanel /></div>
          <SkillModeSelector selected={skillMode} onSelect={setSkillMode} />
        </div>
      </header>

      {/* Workspace Panels */}
      {visiblePanels.length === 0 ? (
        <div className="flex-1 flex items-center justify-center text-muted-foreground">
          <p>No panels visible. Use the panel toolbar to show panels.</p>
        </div>
      ) : (
        <>
          <DragOverlay />
          <ResizablePanelGroup direction="horizontal" className="flex-1 min-h-0 min-w-0 relative">
            {/* First drop zone */}
            <DropZone index={0} className="left-0" />
            
            {visiblePanels.map((panel, index) => {
              const info = PANEL_INFO[panel.id];
              return (
                <div key={panel.id} className="contents">
                  {index > 0 && <ResizableHandle withHandle />}
                  <ResizablePanel defaultSize={panel.size} minSize={panel.minSize} className="min-w-0 relative">
                    <DraggablePanel 
                      panelId={panel.id} 
                      title={info.title} 
                      icon={info.icon}
                    >
                      {renderPanel(panel.id)}
                    </DraggablePanel>
                    {/* Drop zone after each panel */}
                    <DropZone index={index + 1} className="right-0" />
                  </ResizablePanel>
                </div>
              );
            })}
          </ResizablePanelGroup>
        </>
      )}
    </div>
  );
}