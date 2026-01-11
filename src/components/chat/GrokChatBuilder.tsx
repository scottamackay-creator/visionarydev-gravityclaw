import { useEffect, useRef, useState, useCallback } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useAuth } from "@/contexts/AuthContext";
import { useProjectGrokChat } from "@/hooks/useProjectGrokChat";
import { useProjectHealth } from "@/hooks/useProjectHealth";
import { useBackgroundHealthScan } from "@/hooks/useBackgroundHealthScan";
import { useGrokProfile } from "@/hooks/useGrokProfile";
import { useTutorialProgress } from "@/hooks/useTutorialProgress";
import { useAutoErrorRecovery } from "@/hooks/useAutoErrorRecovery";
import { SkillModeSelector, type SkillMode } from "./SkillModeSelector";
import { GrokChatMessage } from "./GrokChatMessage";
import { GrokChatInput } from "./GrokChatInput";
import { PreviewPanel } from "./PreviewPanel";
import { UserPreferencesPanel } from "./UserPreferencesPanel";
import { TutorialTrackSelector } from "./TutorialTrackSelector";
import { TutorialOverlay } from "./TutorialOverlay";
import { TutorialAvatar } from "./TutorialAvatar";
import { TutorialCelebration } from "./TutorialCelebration";
import { ActionSuggestionBar } from "./ActionSuggestionBar";
import { StatusOrb } from "@/components/dashboard/StatusOrb";
import { VersionHistoryPanel } from "@/components/dashboard/VersionHistoryPanel";
import { Button } from "@/components/ui/button";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Input } from "@/components/ui/input";
import {
  ResizableHandle,
  ResizablePanel,
  ResizablePanelGroup,
} from "@/components/ui/resizable";
import { 
  Plus, 
  MessageSquare, 
  Trash2, 
  Sparkles,
  Lightbulb,
  Search,
  Globe,
  ArrowLeft,
  ChevronDown,
  ChevronUp,
  Cloud,
  CloudOff,
  Loader2,
  Check,
  ExternalLink,
  AlertTriangle,
  RefreshCw,
  Zap
} from "lucide-react";
import { cn } from "@/lib/utils";
import { ChatThreadList } from "./ChatThreadList";
import { toast } from "sonner";
import { type TutorialType, TUTORIAL_TRACKS } from "@/data/tutorialContent";
import { extractPreviewContent, needsPreviewReprompt, detectApiKeyRequest } from "@/utils/codeBuilder";

const TOOL_HINTS = [
  { icon: Search, text: "Ask me to search the web for trends" },
  { icon: Globe, text: "I can help with any web technology" },
  { icon: Lightbulb, text: "Describe your idea and I'll help build it" },
];

const QUICK_PROMPTS = [
  "Build a dashboard",
  "Create a landing page",
  "Design auth flow",
  "Generate API structure",
];

interface GrokChatBuilderProps {
  className?: string;
  fullScreen?: boolean;
  projectId?: string;
}

export function GrokChatBuilder({ className, fullScreen = true, projectId }: GrokChatBuilderProps) {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [skillMode, setSkillMode] = useState<SkillMode>("tutorial");
  const [historyOpen, setHistoryOpen] = useState(false);
  const [mobileView, setMobileView] = useState<'chat' | 'preview'>('chat');
  const [previewCode, setPreviewCode] = useState<string | undefined>();
  const [projectTitle, setProjectTitle] = useState("");
  const [editingTitle, setEditingTitle] = useState(false);
  const [greetingSent, setGreetingSent] = useState(false);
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
    // Project state
    project,
    loadingProject,
    saving,
    publishing,
    lastSaved,
    
    // Project actions
    createProject,
    saveProject,
    updateProjectTitle,
    publishProject,
    unpublishProject,
    
    // Chat state
    messages,
    isLoading,
    isStreaming,
    currentSession,
    sessions,
    
    // Chat actions
    sendMessage,
    loadSessions,
    loadSession,
    clearChat,
    deleteSession,
  } = useProjectGrokChat({ projectId });

  // Project health monitoring
  const healthAnalysis = useProjectHealth(messages);
  
  // Background health scanning
  const { health, debouncedScan } = useBackgroundHealthScan(project?.id);
  
  // Grok profile for auto-learning
  const { learnFromMessages } = useGrokProfile();
  
  // Auto error recovery
  const handleRecoveryAttempt = useCallback((prompt: string) => {
    sendMessage(prompt, skillMode);
  }, [sendMessage, skillMode]);
  
  const {
    isRecovering,
    autoFixAvailable,
    handlePreviewError,
    attemptRecovery,
    recoveryComplete,
    resetRecovery,
  } = useAutoErrorRecovery({
    onRecoveryAttempt: handleRecoveryAttempt,
    enabled: true,
  });
  
  // Tutorial progress
  const { 
    progress: tutorialProgress, 
    startTutorial, 
    nextStep, 
    goToStep,
    getCurrentStep, 
    getTrack,
    isInTutorial 
  } = useTutorialProgress(project?.id);

  // Use refs to avoid infinite loops
  const loadSessionsRef = useRef(loadSessions);
  loadSessionsRef.current = loadSessions;
  
  // Show tutorial selector for new users in tutorial mode
  useEffect(() => {
    if (skillMode === 'tutorial' && !projectId && !tutorialProgress && !tutorialSkipped && user) {
      setShowTutorialSelector(true);
    }
  }, [skillMode, projectId, tutorialProgress, tutorialSkipped, user]);

  // Load sessions on mount
  useEffect(() => {
    if (user) {
      loadSessionsRef.current();
    }
  }, [user]);

  // Auto-scroll to bottom
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  // Set project title when loaded
  useEffect(() => {
    if (project) {
      setProjectTitle(project.title);
      // Load existing HTML content into preview
      if (project.html_content) {
        setPreviewCode(project.html_content);
      }
    }
  }, [project]);

  // Auto-greeting for new projects with context
  const sendMessageRef = useRef(sendMessage);
  sendMessageRef.current = sendMessage;
  
  useEffect(() => {
    const triggerGreeting = async () => {
      if (!project || greetingSent || loadingProject || isLoading) return;
      if (messages.length > 0) return; // Already has messages
      
      // Check if this project has context that should trigger a greeting
      const projectContext = (project as any).project_context;
      
      if (projectContext) {
        setGreetingSent(true);
        // Send an initial greeting request based on project context
        const greetingPrompt = `[NEW PROJECT CONTEXT]\nProject Name: ${project.title}\nUser's Vision: ${projectContext}\n\n[INSTRUCTIONS]\nGreet me warmly, acknowledge my project vision, and ask what I'd like to build first. Provide 3-4 specific suggestions based on my context. Be enthusiastic!`;
        sendMessageRef.current(greetingPrompt, skillMode);
      }
    };
    
    triggerGreeting();
  }, [project, greetingSent, loadingProject, isLoading, messages.length, skillMode]);

  // Track streaming code for real-time preview updates
  const [streamingCode, setStreamingCode] = useState<string | undefined>();

  // Extract HTML from streaming message for real-time preview using codeBuilder utility
  useEffect(() => {
    if (isStreaming && messages.length > 0) {
      const lastMessage = messages[messages.length - 1];
      if (lastMessage.role === "assistant") {
        // Use the utility to extract content during streaming
        const { hasValidPreview, combinedHtml } = extractPreviewContent(lastMessage.content);
        if (hasValidPreview && combinedHtml) {
          setStreamingCode(combinedHtml);
        }
      }
    } else {
      setStreamingCode(undefined);
    }
  }, [isStreaming, messages]);

  // Extract code blocks from messages for preview - search all messages for latest HTML
  useEffect(() => {
    if (isStreaming) return; // Don't update during streaming - use streamingCode instead
    
    // Iterate backwards through all messages to find the latest HTML block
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

  // Auto-reprompt when AI response completes without valid preview
  useEffect(() => {
    if (isStreaming || isLoading || messages.length === 0) return;
    
    const lastMessage = messages[messages.length - 1];
    if (lastMessage.role !== "assistant") return;
    
    // Avoid processing the same message twice
    if (lastProcessedMessageId.current === lastMessage.id) return;
    lastProcessedMessageId.current = lastMessage.id;
    
    const { hasValidPreview, combinedHtml } = extractPreviewContent(lastMessage.content);
    
    // Check for API key requests
    const apiCheck = detectApiKeyRequest(lastMessage.content);
    if (apiCheck.needed) {
      setApiKeyNeeded(apiCheck);
      toast.info(`This feature requires a ${apiCheck.service || 'API'} key. Add it in project settings.`);
    }
    
    // If we got valid preview, reset reprompt state
    if (hasValidPreview && combinedHtml) {
      setRepromptAttempts(0);
      setShowRepromptBanner(false);
      return;
    }
    
    // Check if the response seems like it should have had code
    if (needsPreviewReprompt(lastMessage.content, hasValidPreview)) {
      if (repromptAttempts < 1) {
        // Auto-reprompt once
        setRepromptAttempts(prev => prev + 1);
        console.log("[GrokChatBuilder] Auto-reprompting for preview...");
        sendMessageRef.current(
          "Please output the complete HTML in a single ```html code block. Start your response with the code block, then add any explanations after.",
          skillMode
        );
      } else {
        // Show banner after one failed reprompt
        setShowRepromptBanner(true);
      }
    }
  }, [isStreaming, isLoading, messages, skillMode, repromptAttempts]);

  // Compute display code - use streaming code during streaming, otherwise final preview
  const displayCode = isStreaming && streamingCode ? streamingCode : previewCode;

  // Manual regenerate handler
  const handleRegeneratePreview = useCallback(() => {
    setShowRepromptBanner(false);
    setRepromptAttempts(0);
    sendMessage(
      "Generate a complete visual HTML preview of everything we've discussed. Output ONLY the ```html code block first, then any explanation.",
      skillMode
    );
  }, [sendMessage, skillMode]);

  // Use ref for saveProject to avoid infinite loops
  const saveProjectRef = useRef(saveProject);
  saveProjectRef.current = saveProject;
  
  // Use ref for learnFromMessages
  const learnFromMessagesRef = useRef(learnFromMessages);
  learnFromMessagesRef.current = learnFromMessages;

  // Auto-save when preview code changes
  useEffect(() => {
    if (previewCode && project?.id) {
      const timeoutId = setTimeout(() => {
        saveProjectRef.current(previewCode);
      }, 2000);
      // Trigger health scan when code changes
      debouncedScan(previewCode);
      return () => clearTimeout(timeoutId);
    }
  }, [previewCode, project?.id, debouncedScan]);
  
  // Auto-learn from messages when conversation ends (streaming stops)
  useEffect(() => {
    if (!isStreaming && messages.length >= 2) {
      // Learn from the conversation after AI finishes responding
      const timer = setTimeout(() => {
        learnFromMessagesRef.current(messages);
      }, 1000);
      return () => clearTimeout(timer);
    }
  }, [isStreaming, messages]);
  
  // Handle version restore
  const handleVersionRestore = (html: string) => {
    setPreviewCode(html);
    toast.success("Version restored successfully");
  };
  
  // Tutorial handlers
  const handleSelectTutorialTrack = async (track: TutorialType) => {
    setShowTutorialSelector(false);
    const trackData = TUTORIAL_TRACKS[track];
    // Create a project for the tutorial
    const newProjectId = await createProject(`${trackData.name} Tutorial`, `Building a ${trackData.name.toLowerCase()} with Grok Guide`);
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
    if (tutorialProgress?.completed) {
      navigate('/dashboard');
    }
  };
  
  const handleCelebrationClose = () => {
    setShowCelebration(false);
    navigate('/dashboard');
  };

  const handleSend = async (content: string) => {
    // If no project exists yet, create one first
    if (!project) {
      const title = content.slice(0, 50) + (content.length > 50 ? "..." : "");
      const newProjectId = await createProject(title, content);
      if (newProjectId) {
        // Navigate to the project URL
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
    if (session && session.persona) {
      setSkillMode(session.persona as SkillMode);
    }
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
      toast.error("Nothing to publish - generate some code first!");
      return;
    }
    const url = await publishProject(previewCode);
    if (url) {
      // Copy to clipboard
      navigator.clipboard.writeText(url);
      toast.success("Published! URL copied to clipboard");
    }
  };

  const handleUnpublish = async () => {
    await unpublishProject();
  };

  if (loadingProject) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background">
        <Loader2 className="w-8 h-8 animate-spin text-primary" />
      </div>
    );
  }

  const currentTutorialStep = getCurrentStep();
  const currentTrack = getTrack();

  return (
    <div className={cn(
      "flex w-full min-w-0 overflow-hidden flex-col bg-background",
      fullScreen ? "h-screen" : "h-[600px]",
      className
    )}>
      {/* Tutorial Track Selector Modal */}
      {showTutorialSelector && (
        <TutorialTrackSelector
          onSelectTrack={handleSelectTutorialTrack}
          onSkip={handleSkipTutorial}
        />
      )}
      
      {/* Tutorial Celebration Modal */}
      {showCelebration && (
        <TutorialCelebration
          message={celebrationMessage}
          badgeName={tutorialProgress?.completed ? currentTrack?.badge : undefined}
          isComplete={tutorialProgress?.completed}
          onContinue={handleCelebrationContinue}
          onClose={handleCelebrationClose}
        />
      )}
      {/* Top Header - Mobile optimized */}
      <header className="flex items-center justify-between h-14 px-2 sm:px-4 border-b border-border bg-card/50 backdrop-blur-sm shrink-0 gap-2">
        <div className="flex items-center gap-1 sm:gap-3 min-w-0 flex-shrink">
          <Button variant="ghost" size="icon" asChild className="shrink-0 h-10 w-10">
            <Link to="/dashboard">
              <ArrowLeft className="w-5 h-5" />
            </Link>
          </Button>
          <div className="h-6 w-px bg-border hidden sm:block" />
          
          {/* Project Title - truncated on mobile */}
          {project ? (
            editingTitle ? (
              <div className="flex items-center gap-2">
                <Input
                  value={projectTitle}
                  onChange={(e) => setProjectTitle(e.target.value)}
                  className="h-9 w-32 sm:w-48"
                  onBlur={handleSaveTitle}
                  onKeyDown={(e) => e.key === "Enter" && handleSaveTitle()}
                  autoFocus
                />
              </div>
            ) : (
              <button
                onClick={() => setEditingTitle(true)}
                className="flex items-center gap-1.5 sm:gap-2 hover:bg-muted/50 px-1.5 sm:px-2 py-1 rounded transition-colors min-w-0 touch-manipulation"
              >
                <Sparkles className="w-4 h-4 sm:w-5 sm:h-5 text-primary shrink-0" />
                <span className="font-semibold text-foreground text-sm sm:text-base truncate max-w-[100px] sm:max-w-[200px]">{project.title}</span>
              </button>
            )
          ) : (
            <div className="flex items-center gap-1.5 sm:gap-2 min-w-0">
              <Sparkles className="w-4 h-4 sm:w-5 sm:h-5 text-primary shrink-0" />
              <span className="font-semibold text-foreground text-sm sm:text-base truncate">Grok AI</span>
            </div>
          )}
        </div>

        <div className="flex items-center gap-1 sm:gap-2 shrink-0">
          {/* Health Status Orb - hidden on small screens */}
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

          {/* Save Status - simplified on mobile */}
          {project && (
            <div className="flex items-center text-xs sm:text-sm text-muted-foreground">
              {saving ? (
                <Loader2 className="w-4 h-4 animate-spin" />
              ) : lastSaved ? (
                <Check className="w-4 h-4 text-green-500" />
              ) : null}
            </div>
          )}
          
          {/* Version History - hidden on mobile */}
          <div className="hidden sm:block">
            {project && (
              <VersionHistoryPanel
                projectId={project.id}
                currentHtml={previewCode}
                onRestore={handleVersionRestore}
              />
            )}
          </div>

          {/* Publish Button */}
          {project && (
            <>
              {project.is_published ? (
                <div className="flex items-center gap-1">
                  <Button
                    variant="outline"
                    size="icon"
                    className="h-10 w-10"
                    onClick={() => window.open(project.published_url!, "_blank")}
                  >
                    <ExternalLink className="w-4 h-4" />
                  </Button>
                  <Button
                    variant="ghost"
                    size="icon"
                    className="h-10 w-10 text-muted-foreground hidden sm:flex"
                    onClick={handleUnpublish}
                    disabled={publishing}
                  >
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
                  {publishing ? (
                    <Loader2 className="w-4 h-4 animate-spin" />
                  ) : (
                    <Cloud className="w-4 h-4" />
                  )}
                </Button>
              )}
            </>
          )}

          <div className="h-6 w-px bg-border hidden sm:block" />
          
          {/* User Preferences Panel - hidden on mobile */}
          <div className="hidden sm:block">
            <UserPreferencesPanel />
          </div>

          <SkillModeSelector
            selected={skillMode}
            onSelect={setSkillMode}
          />
        </div>
      </header>

      {/* Desktop Layout - Resizable Panels (hidden on mobile) */}
      <ResizablePanelGroup
        direction="horizontal"
        className="flex-1 min-h-0 min-w-0 overflow-hidden hidden lg:flex"
      >
        {/* Preview Panel - Left Side */}
        <ResizablePanel defaultSize={60} minSize={30} className="min-w-0">
          <div className="h-full w-full min-w-0 overflow-hidden">
            <PreviewPanel 
              code={displayCode} 
              onFeedback={(message) => handleSend(message)}
              onPublish={handlePublish}
              isPublished={project?.is_published}
              publishedUrl={project?.published_url}
              publishing={publishing}
              isStreaming={isStreaming}
              onGeneratePreview={() => handleSend("Generate a complete visual HTML preview of everything we've discussed. Include all elements in a single, beautiful, self-contained HTML document.")}
              onError={handlePreviewError}
            />
          </div>
        </ResizablePanel>

        <ResizableHandle withHandle />

        {/* Chat Panel - Right Side (Desktop) */}
        <ResizablePanel defaultSize={40} minSize={25} className="min-w-0">
          <div className="flex flex-col h-full min-h-0 w-full min-w-0 overflow-hidden border-l border-border">
            {/* Chat Header with History Toggle */}
            <div className="shrink-0 border-b border-border bg-card/50">
              <div className="flex items-center justify-between px-4 py-2">
                <div className="flex items-center gap-2">
                  <Button
                    onClick={handleNewChat}
                    size="sm"
                    variant="outline"
                    className="gap-2"
                  >
                    <Plus className="w-4 h-4" />
                    New Chat
                  </Button>
                </div>

                <Button 
                  variant="ghost" 
                  size="sm" 
                  className="gap-2"
                  onClick={() => setHistoryOpen(true)}
                >
                  <MessageSquare className="w-4 h-4" />
                  History
                </Button>
              </div>
            </div>
            
            {/* Slide-out Chat Thread List */}
            <ChatThreadList
              sessions={sessions}
              currentSessionId={currentSession?.id}
              onSelectSession={handleSelectSession}
              onDeleteSession={deleteSession}
              open={historyOpen}
              onOpenChange={setHistoryOpen}
            />
            
            {/* Tutorial Overlay */}
            {isInTutorial && currentTrack && currentTutorialStep && tutorialProgress && (
              <TutorialOverlay
                track={currentTrack}
                currentStep={tutorialProgress.currentStep}
                totalSteps={tutorialProgress.totalSteps}
                stepData={currentTutorialStep}
                onNextStep={handleTutorialNextStep}
                onPrevStep={handleTutorialPrevStep}
                onExit={() => navigate('/dashboard')}
              />
            )}

            {/* Session Title */}
            {currentSession && !isInTutorial && (
              <div className="px-4 py-2 border-b border-border/50 bg-muted/20 shrink-0">
                <p className="text-sm text-muted-foreground truncate">
                  {currentSession.title}
                </p>
              </div>
            )}

            {/* Auto-Recovery Banner */}
            {isRecovering && (
              <div className="px-4 py-2 bg-primary/10 border-b border-primary/30 shrink-0">
                <div className="flex items-center gap-2 text-sm text-primary">
                  <Loader2 className="w-4 h-4 animate-spin" />
                  <span>Auto-fixing detected issue...</span>
                </div>
              </div>
            )}

            {autoFixAvailable && !isRecovering && (
              <div className="px-4 py-2 bg-amber-500/10 border-b border-amber-500/30 shrink-0">
                <div className="flex items-center justify-between text-sm">
                  <div className="flex items-center gap-2 text-amber-600 dark:text-amber-400">
                    <Zap className="w-4 h-4" />
                    <span>Issue detected</span>
                  </div>
                  <Button
                    variant="outline"
                    size="sm"
                    className="h-7 gap-1.5 text-xs border-amber-500/30"
                    onClick={attemptRecovery}
                  >
                    <Zap className="w-3 h-3" />
                    Auto-fix
                  </Button>
                </div>
              </div>
            )}

            {/* Banners */}
            {showRepromptBanner && (
              <div className="px-4 py-2 bg-blue-500/10 border-b border-blue-500/30 shrink-0">
                <div className="flex items-center justify-between text-sm">
                  <div className="flex items-center gap-2 text-blue-600 dark:text-blue-400">
                    <RefreshCw className="w-4 h-4 shrink-0" />
                    <span>Preview not detected.</span>
                  </div>
                  <Button
                    variant="outline"
                    size="sm"
                    className="gap-2 border-blue-500/30 text-blue-600 dark:text-blue-400 hover:bg-blue-500/10"
                    onClick={handleRegeneratePreview}
                    disabled={isLoading}
                  >
                    {isLoading ? <Loader2 className="w-3 h-3 animate-spin" /> : <RefreshCw className="w-3 h-3" />}
                    Generate
                  </Button>
                </div>
              </div>
            )}

            {apiKeyNeeded.needed && (
              <div className="px-4 py-2 bg-purple-500/10 border-b border-purple-500/30 shrink-0">
                <div className="flex items-center gap-2 text-sm text-purple-600 dark:text-purple-400">
                  <Sparkles className="w-4 h-4 shrink-0" />
                  <span className="truncate">
                    Requires {apiKeyNeeded.service || 'API'} key.
                  </span>
                </div>
              </div>
            )}

            {healthAnalysis.shouldOfferRecovery && (
              <div className="px-4 py-2 bg-amber-500/10 border-b border-amber-500/30 shrink-0">
                <div className="flex items-center gap-2 text-sm text-amber-600 dark:text-amber-400">
                  <AlertTriangle className="w-4 h-4 shrink-0" />
                  <span>Going in circles?</span>
                  <Button
                    variant="ghost"
                    size="sm"
                    className="h-auto p-0 text-amber-600 dark:text-amber-400 hover:text-amber-700 underline"
                    onClick={() => handleSend("Let's start fresh with a simpler approach")}
                  >
                    Start fresh
                  </Button>
                </div>
              </div>
            )}

            {/* Messages Area */}
            <ScrollArea className="flex-1 min-h-0 w-full overflow-hidden">
              <div className="p-4 space-y-4 w-full max-w-full min-w-0">
                {project?.project_context && messages.length === 0 && (
                  <div className="mb-4 pb-4 border-b border-border/50">
                    <p className="text-xs text-muted-foreground mb-2 font-medium flex items-center gap-1">
                      <Sparkles className="w-3 h-3" />
                      Your project vision
                    </p>
                    <div className="p-3 bg-muted/30 rounded-lg text-sm text-muted-foreground break-words">
                      {project.project_context}
                    </div>
                  </div>
                )}

                {project?.initial_context && project.initial_context.length > 0 && (
                  <div className="mb-4 pb-4 border-b border-border/50">
                    <p className="text-xs text-muted-foreground mb-2 font-medium flex items-center gap-1">
                      <MessageSquare className="w-3 h-3" />
                      How this project started
                    </p>
                    <div className="space-y-2 opacity-70">
                      {project.initial_context.map((msg, idx) => (
                        <div
                          key={idx}
                          className={cn(
                            "flex gap-2",
                            msg.role === "user" ? "justify-end" : "justify-start"
                          )}
                        >
                          <div
                            className={cn(
                              "rounded-lg px-3 py-2 max-w-[85%] text-xs break-words",
                              msg.role === "user"
                                ? "bg-primary/50 text-primary-foreground"
                                : "bg-muted/50"
                            )}
                          >
                            {msg.content}
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {messages.length === 0 && !project?.initial_context?.length && !project?.project_context ? (
                  <div className="flex flex-col items-center justify-center py-8 text-center">
                    <div className="w-16 h-16 rounded-2xl bg-gradient-to-br from-primary/20 to-secondary/20 flex items-center justify-center mb-4">
                      <Sparkles className="w-8 h-8 text-primary" />
                    </div>
                    <h2 className="text-lg font-bold mb-2">Start Building</h2>
                    <p className="text-sm text-muted-foreground max-w-xs mb-6">
                      Describe what you want to build.
                    </p>
                    <div className="grid grid-cols-1 gap-2 w-full max-w-xs">
                      {QUICK_PROMPTS.map((prompt, index) => (
                        <Button
                          key={index}
                          variant="outline"
                          size="sm"
                          className="h-auto py-2 px-3 text-left justify-start text-xs"
                          onClick={() => handleSend(prompt)}
                        >
                          {prompt}
                        </Button>
                      ))}
                    </div>
                    <div className="mt-6 pt-4 border-t border-border w-full max-w-xs">
                      <p className="text-xs text-muted-foreground mb-2 font-medium">Pro Tips</p>
                      <div className="space-y-2">
                        {TOOL_HINTS.map((hint, index) => (
                          <div key={index} className="flex items-center gap-2 text-xs text-muted-foreground">
                            <hint.icon className="w-3 h-3 shrink-0" />
                            <span>{hint.text}</span>
                          </div>
                        ))}
                      </div>
                    </div>
                  </div>
                ) : messages.length === 0 && project?.project_context && !greetingSent ? (
                  <div className="flex flex-col items-center justify-center py-8 text-center">
                    <Loader2 className="w-8 h-8 animate-spin text-primary mb-4" />
                    <p className="text-sm text-muted-foreground">Grok is reading your project vision...</p>
                  </div>
                ) : (
                  messages.map((message, index) => (
                    <GrokChatMessage
                      key={message.id || index}
                      role={message.role}
                      content={message.content}
                      persona={skillMode}
                      isStreaming={isStreaming && index === messages.length - 1 && message.role === "assistant"}
                      onActionSelect={(action) => handleSend(action)}
                    />
                  ))
                )}
                <div ref={messagesEndRef} />
              </div>
            </ScrollArea>

            {/* Input Area */}
            <div className="shrink-0">
              <GrokChatInput
                onSend={handleSend}
                isLoading={isLoading}
                placeholder={`Ask ${skillMode === "tutorial" ? "Grok Guide" : skillMode === "beginner" ? "Creative Mentor" : skillMode === "pro" ? "Pro Builder" : "Mad Scientist"} to help you build...`}
              />
            </div>
          </div>
        </ResizablePanel>
      </ResizablePanelGroup>

      {/* Mobile Layout - Toggle between Chat and Preview (visible only on mobile) */}
      <div className="flex-1 min-h-0 w-full max-w-full overflow-hidden flex flex-col lg:hidden">
        {/* Mobile View Toggle Header */}
        <div className="shrink-0 border-b border-border bg-card/50">
          <div className="flex items-center justify-between px-3 py-2">
            {/* Left side: New/History buttons */}
            <div className="flex items-center gap-1">
              <Button
                onClick={handleNewChat}
                size="sm"
                variant="outline"
                className="gap-1.5 h-9"
              >
                <Plus className="w-4 h-4" />
              </Button>

              <Button 
                variant="ghost" 
                size="sm" 
                className="gap-1.5 h-9"
                onClick={() => setHistoryOpen(true)}
              >
                <MessageSquare className="w-4 h-4" />
              </Button>
            </div>

            {/* Center: Chat/Preview Toggle */}
            <div className="flex items-center bg-muted rounded-lg p-1">
              <Button
                variant={mobileView === 'chat' ? 'default' : 'ghost'}
                size="sm"
                className="h-7 px-3 text-xs"
                onClick={() => setMobileView('chat')}
              >
                Chat
              </Button>
              <Button
                variant={mobileView === 'preview' ? 'default' : 'ghost'}
                size="sm"
                className="h-7 px-3 text-xs"
                onClick={() => setMobileView('preview')}
              >
                Preview
              </Button>
            </div>

            {/* Right side: Placeholder for balance */}
            <div className="w-[72px]" />
          </div>
        </div>
        
        {/* Mobile Chat Thread List */}
        <ChatThreadList
          sessions={sessions}
          currentSessionId={currentSession?.id}
          onSelectSession={handleSelectSession}
          onDeleteSession={deleteSession}
          open={historyOpen}
          onOpenChange={setHistoryOpen}
        />

        {/* Mobile Preview View */}
        {mobileView === 'preview' ? (
          <div className="flex-1 min-h-0 w-full overflow-hidden">
            <PreviewPanel 
              code={displayCode} 
              onFeedback={(message) => {
                setMobileView('chat');
                handleSend(message);
              }}
              onPublish={handlePublish}
              isPublished={project?.is_published}
              publishedUrl={project?.published_url}
              publishing={publishing}
              isStreaming={isStreaming}
              onGeneratePreview={() => {
                setMobileView('chat');
                handleSend("Generate a complete visual HTML preview of everything we've discussed. Include all elements in a single, beautiful, self-contained HTML document.");
              }}
            />
          </div>
        ) : (
          <>
            {/* Mobile Tutorial Overlay */}
            {isInTutorial && currentTrack && currentTutorialStep && tutorialProgress && (
              <TutorialOverlay
                track={currentTrack}
                currentStep={tutorialProgress.currentStep}
                totalSteps={tutorialProgress.totalSteps}
                stepData={currentTutorialStep}
                onNextStep={handleTutorialNextStep}
                onPrevStep={handleTutorialPrevStep}
                onExit={() => navigate('/dashboard')}
              />
            )}

            {/* Mobile Session Title */}
            {currentSession && !isInTutorial && (
              <div className="px-3 py-1.5 border-b border-border/50 bg-muted/20 shrink-0">
                <p className="text-xs text-muted-foreground truncate">
                  {currentSession.title}
                </p>
              </div>
            )}

            {/* Mobile Banners - Compact */}
            {showRepromptBanner && (
              <div className="px-3 py-1.5 bg-blue-500/10 border-b border-blue-500/30 shrink-0">
                <div className="flex items-center justify-between text-xs">
                  <span className="text-blue-600 dark:text-blue-400 truncate">Preview not detected</span>
                  <Button
                    variant="outline"
                    size="sm"
                    className="h-7 px-2 text-xs border-blue-500/30 text-blue-600 dark:text-blue-400"
                    onClick={handleRegeneratePreview}
                    disabled={isLoading}
                  >
                    {isLoading ? <Loader2 className="w-3 h-3 animate-spin" /> : "Generate"}
                  </Button>
                </div>
              </div>
            )}

            {apiKeyNeeded.needed && (
              <div className="px-3 py-1.5 bg-purple-500/10 border-b border-purple-500/30 shrink-0">
                <div className="flex items-center gap-2 text-xs text-purple-600 dark:text-purple-400">
                  <Sparkles className="w-3 h-3 shrink-0" />
                  <span className="truncate">Requires {apiKeyNeeded.service || 'API'} key</span>
                </div>
              </div>
            )}

            {healthAnalysis.shouldOfferRecovery && (
              <div className="px-3 py-1.5 bg-amber-500/10 border-b border-amber-500/30 shrink-0">
                <button
                  onClick={() => handleSend("Let's start fresh with a simpler approach")}
                  className="text-xs text-amber-600 dark:text-amber-400 underline"
                >
                  Going in circles? Start fresh
                </button>
              </div>
            )}

            {/* Mobile Messages Area - fills remaining space */}
            <ScrollArea className="flex-1 min-h-0 w-full overflow-hidden">
              <div className="p-3 space-y-3 w-full max-w-full min-w-0">
                {project?.project_context && messages.length === 0 && (
                  <div className="mb-3 pb-3 border-b border-border/50">
                    <p className="text-xs text-muted-foreground mb-1.5 font-medium flex items-center gap-1">
                      <Sparkles className="w-3 h-3" />
                      Your vision
                    </p>
                    <div className="p-2 bg-muted/30 rounded-lg text-xs text-muted-foreground break-words">
                      {project.project_context}
                    </div>
                  </div>
                )}

                {project?.initial_context && project.initial_context.length > 0 && (
                  <div className="mb-3 pb-3 border-b border-border/50">
                    <p className="text-xs text-muted-foreground mb-1.5 font-medium flex items-center gap-1">
                      <MessageSquare className="w-3 h-3" />
                      How it started
                    </p>
                    <div className="space-y-1.5 opacity-70">
                      {project.initial_context.map((msg, idx) => (
                        <div
                          key={idx}
                          className={cn(
                            "flex gap-1.5",
                            msg.role === "user" ? "justify-end" : "justify-start"
                          )}
                        >
                          <div
                            className={cn(
                              "rounded-lg px-2 py-1.5 max-w-[85%] text-xs break-words",
                              msg.role === "user"
                                ? "bg-primary/50 text-primary-foreground"
                                : "bg-muted/50"
                            )}
                          >
                            {msg.content}
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {messages.length === 0 && !project?.initial_context?.length && !project?.project_context ? (
                  <div className="flex flex-col items-center justify-center py-6 text-center">
                    <div className="w-14 h-14 rounded-2xl bg-gradient-to-br from-primary/20 to-secondary/20 flex items-center justify-center mb-3">
                      <Sparkles className="w-7 h-7 text-primary" />
                    </div>
                    <h2 className="text-base font-bold mb-1.5">Start Building</h2>
                    <p className="text-xs text-muted-foreground max-w-[250px] mb-4">
                      Describe what you want to build.
                    </p>
                    <div className="grid grid-cols-2 gap-2 w-full max-w-xs">
                      {QUICK_PROMPTS.map((prompt, index) => (
                        <Button
                          key={index}
                          variant="outline"
                          size="sm"
                          className="h-auto py-2 px-2 text-left justify-start text-xs"
                          onClick={() => handleSend(prompt)}
                        >
                          {prompt}
                        </Button>
                      ))}
                    </div>
                  </div>
                ) : messages.length === 0 && project?.project_context && !greetingSent ? (
                  <div className="flex flex-col items-center justify-center py-6 text-center">
                    <Loader2 className="w-6 h-6 animate-spin text-primary mb-3" />
                    <p className="text-xs text-muted-foreground">Reading your vision...</p>
                  </div>
                ) : (
                  messages.map((message, index) => (
                    <GrokChatMessage
                      key={message.id || index}
                      role={message.role}
                      content={message.content}
                      persona={skillMode}
                      isStreaming={isStreaming && index === messages.length - 1 && message.role === "assistant"}
                      onActionSelect={(action) => handleSend(action)}
                    />
                  ))
                )}
                <div ref={messagesEndRef} />
              </div>
            </ScrollArea>

            {/* Mobile Input Area - pinned to bottom */}
            <div className="shrink-0">
              <GrokChatInput
                onSend={handleSend}
                isLoading={isLoading}
                placeholder="Ask Grok to help you build..."
              />
            </div>
          </>
        )}
      </div>
      
      {/* Tutorial Avatar - floating helper */}
      {isInTutorial && currentTutorialStep && (
        <TutorialAvatar
          step={currentTutorialStep}
          onSendPrompt={handleSend}
        />
      )}
    </div>
  );
}
