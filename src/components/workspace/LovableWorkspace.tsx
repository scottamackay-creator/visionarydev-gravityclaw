import { useState, useEffect, useRef, useCallback } from "react";
import { Link } from "react-router-dom";
import { ResizablePanelGroup, ResizablePanel, ResizableHandle } from "@/components/ui/resizable";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Sheet, SheetContent, SheetTrigger } from "@/components/ui/sheet";
import { GrokChatMessage } from "@/components/chat/GrokChatMessage";
import { GrokChatInput } from "@/components/chat/GrokChatInput";
import { GrokThinkingIndicator } from "@/components/chat/GrokThinkingIndicator";
import { DeviceSelector, type DeviceType, DeviceFrame } from "@/components/preview/DeviceFrame";
import { useGrokThinking } from "@/hooks/useGrokThinking";
import { useAutoScroll } from "@/hooks/useAutoScroll";
import { useSkillLevel } from "@/hooks/useSkillLevel";
import { useGrokLearning } from "@/hooks/useGrokLearning";
import { useGrokFeedback } from "@/hooks/useGrokFeedback";
import {
  ArrowLeft,
  Sparkles,
  ExternalLink,
  RefreshCw,
  Cloud,
  Settings,
  MessageSquare,
} from "lucide-react";
import { cn } from "@/lib/utils";

interface Message {
  id?: string;
  role: "user" | "assistant";
  content: string;
}

interface LovableWorkspaceProps {
  // Header
  title: string;
  backTo: string;
  titleIcon?: React.ReactNode;
  onTitleChange?: (title: string) => void;
  headerActions?: React.ReactNode;
  
  // Chat
  messages: Message[];
  isLoading: boolean;
  isStreaming: boolean;
  onSendMessage: (content: string) => void;
  inputPlaceholder?: string;
  emptyStateTitle?: string;
  emptyStateDescription?: string;
  quickPrompts?: string[];
  
  // Preview
  previewUrl?: string;
  previewCode?: string;
  onRefreshPreview?: () => void;
  onOpenExternal?: () => void;
  isPublished?: boolean;
  publishedUrl?: string;
  
  // Status
  statusIndicator?: "idle" | "loading" | "success" | "error";
  statusLabel?: string;
  
  // Optional features
  showSettings?: boolean;
  onSettingsClick?: () => void;
  children?: React.ReactNode;
  onPreviewLoad?: () => void;
  
  // Learning context
  projectId?: string;
  sessionId?: string;
}

const DEFAULT_QUICK_PROMPTS = [
  "Build a landing page",
  "Create a dashboard",
  "Design a contact form",
  "Add authentication",
];

// Acceptance patterns for learning
const ACCEPTANCE_PATTERNS = [
  /^(yes|yeah|yep|yup|y)$/i,
  /^(perfect|love it|great|awesome|excellent|beautiful|amazing)$/i,
  /^(go|do it|proceed|implement|build)$/i,
  /^(👍|✅|🚀|💪|👌|🎉|❤️)$/,
  /^(sure|ok|okay|k|looks good|sounds good)$/i,
];

// Rejection patterns for learning
const REJECTION_PATTERNS = [
  /^(no|nope|wrong|not what|start over)$/i,
  /regenerate|try again|redo|undo/i,
  /that's not|doesn't work|broken/i,
];

// Frustration patterns
const FRUSTRATION_PATTERNS = [
  /^[A-Z\s!]{10,}$/, // ALL CAPS messages
  /ugh|argh|ffs|wtf|omg/i,
  /still wrong|still not|again\?|seriously\?/i,
];

export function LovableWorkspace({
  title,
  backTo,
  titleIcon,
  onTitleChange,
  headerActions,
  messages,
  isLoading,
  isStreaming,
  onSendMessage,
  inputPlaceholder = "Describe what you want to build...",
  emptyStateTitle = "Start Building",
  emptyStateDescription = "Describe what you want to create and watch it come to life.",
  quickPrompts = DEFAULT_QUICK_PROMPTS,
  previewUrl,
  previewCode,
  onRefreshPreview,
  onOpenExternal,
  isPublished,
  publishedUrl,
  statusIndicator = "idle",
  statusLabel,
  showSettings,
  onSettingsClick,
  children,
  onPreviewLoad,
  projectId,
  sessionId,
}: LovableWorkspaceProps) {
  const [editingTitle, setEditingTitle] = useState(false);
  const [titleValue, setTitleValue] = useState(title);
  const [previewDevice, setPreviewDevice] = useState<DeviceType>("desktop");
  const [isMobile, setIsMobile] = useState(false);
  const [chatOpen, setChatOpen] = useState(false);
  const iframeRef = useRef<HTMLIFrameElement>(null);
  const messageTimestamps = useRef<number[]>([]);

  // Mobile detection
  useEffect(() => {
    const checkMobile = () => setIsMobile(window.innerWidth < 768);
    checkMobile();
    window.addEventListener('resize', checkMobile);
    return () => window.removeEventListener('resize', checkMobile);
  }, []);

  // Thinking indicator
  const thinking = useGrokThinking();
  const { isBeginnerMode } = useSkillLevel();
  
  // Learning hooks
  const { 
    startSession: startLearningSession,
    trackAcceptance, 
    trackRejection, 
    trackModification,
    detectPromptCategory,
  } = useGrokLearning();
  
  const { 
    trackGeneration,
    trackFrustration,
    trackPositiveFeedback,
  } = useGrokFeedback();

  // Auto-scroll for chat
  const { scrollRef, scrollToBottom } = useAutoScroll({
    behavior: "auto",
    isStreaming,
  });

  // Start learning session on mount
  useEffect(() => {
    startLearningSession();
  }, [startLearningSession]);
  
  // Track generation completion
  useEffect(() => {
    if (!isLoading && !isStreaming && messages.length > 0) {
      const lastMessage = messages[messages.length - 1];
      if (lastMessage.role === 'assistant' && lastMessage.content.includes('```html')) {
        trackGeneration({
          sessionId,
          messageId: lastMessage.id,
          generatedHtml: lastMessage.content,
        });
      }
    }
  }, [isLoading, isStreaming, messages, sessionId, trackGeneration]);

  // Detect user signals and track learning
  const detectAndTrackSignals = useCallback((content: string) => {
    const lowerContent = content.toLowerCase().trim();
    
    // Check for acceptance
    if (ACCEPTANCE_PATTERNS.some(p => p.test(lowerContent))) {
      const lastAssistantMsg = messages.filter(m => m.role === 'assistant').pop();
      if (lastAssistantMsg?.content.includes('```html')) {
        trackAcceptance(lastAssistantMsg.content, detectPromptCategory(content), projectId);
        trackPositiveFeedback({ sessionId, messageId: lastAssistantMsg.id });
      }
      return;
    }
    
    // Check for rejection
    if (REJECTION_PATTERNS.some(p => p.test(lowerContent))) {
      trackRejection(detectPromptCategory(content), projectId);
      return;
    }
    
    // Check for modification (change X to Y patterns)
    const modificationMatch = content.match(/change (the )?(.*?) to (.*)/i) ||
                              content.match(/make (it |the )?(.*?) (bigger|smaller|darker|lighter)/i);
    if (modificationMatch) {
      const lastAssistantMsg = messages.filter(m => m.role === 'assistant').pop();
      if (lastAssistantMsg) {
        trackModification(
          modificationMatch[2] || 'style',
          lastAssistantMsg.content,
          detectPromptCategory(content),
          projectId
        );
      }
    }
  }, [messages, projectId, sessionId, trackAcceptance, trackRejection, trackModification, trackPositiveFeedback, detectPromptCategory]);

  // Detect frustration
  const detectFrustration = useCallback((content: string) => {
    const now = Date.now();
    messageTimestamps.current.push(now);
    messageTimestamps.current = messageTimestamps.current.slice(-5);
    
    const recentMessages = messageTimestamps.current.filter(t => now - t < 30000);
    const frustrationIndicators: string[] = [];
    
    // Rapid messages (5 within 30 seconds)
    if (recentMessages.length >= 5) {
      frustrationIndicators.push('rapid_messages');
    }
    
    // Frustration language
    if (FRUSTRATION_PATTERNS.some(p => p.test(content))) {
      frustrationIndicators.push('frustration_language');
    }
    
    if (frustrationIndicators.length > 0) {
      trackFrustration({ sessionId }, frustrationIndicators);
    }
  }, [sessionId, trackFrustration]);

  // Enhanced send message handler with learning tracking
  const handleSendMessage = useCallback((content: string) => {
    detectAndTrackSignals(content);
    detectFrustration(content);
    onSendMessage(content);
  }, [detectAndTrackSignals, detectFrustration, onSendMessage]);

  // Update thinking state
  useEffect(() => {
    if (isLoading && !isStreaming) {
      thinking.startPhase("analyzing");
    } else if (isStreaming) {
      thinking.startPhase("building");
    } else {
      thinking.complete();
    }
  }, [isLoading, isStreaming]);

  // Auto-scroll on new messages
  useEffect(() => {
    scrollToBottom();
  }, [messages, scrollToBottom]);

  // Update title value when prop changes
  useEffect(() => {
    setTitleValue(title);
  }, [title]);

  // Update iframe content when previewCode changes
  useEffect(() => {
    if (iframeRef.current && previewCode) {
      iframeRef.current.srcdoc = previewCode;
    }
  }, [previewCode]);

  const handleSaveTitle = () => {
    if (titleValue.trim() && onTitleChange) {
      onTitleChange(titleValue.trim());
    }
    setEditingTitle(false);
  };

  const getStatusColor = () => {
    switch (statusIndicator) {
      case "loading":
        return "bg-amber-500 animate-pulse";
      case "success":
        return "bg-green-500";
      case "error":
        return "bg-destructive";
      default:
        return "bg-green-500";
    }
  };

  return (
    <div className="flex flex-col h-screen w-full bg-background overflow-hidden">
      {/* Header - Minimal Lovable style */}
      <header className="flex items-center justify-between h-12 px-3 border-b border-border/50 bg-card/30 backdrop-blur-sm shrink-0">
        <div className="flex items-center gap-3 min-w-0">
          <Button variant="ghost" size="sm" className="h-8 w-8 p-0" asChild>
            <Link to={backTo}>
              <ArrowLeft className="w-4 h-4" />
            </Link>
          </Button>

          {editingTitle && onTitleChange ? (
            <Input
              value={titleValue}
              onChange={(e) => setTitleValue(e.target.value)}
              className="h-8 w-40 text-sm"
              onBlur={handleSaveTitle}
              onKeyDown={(e) => e.key === "Enter" && handleSaveTitle()}
              autoFocus
            />
          ) : (
            <button
              onClick={() => onTitleChange && setEditingTitle(true)}
              className="flex items-center gap-2 hover:bg-muted/30 px-2 py-1 rounded transition-colors min-w-0"
            >
              {titleIcon || <Sparkles className="w-4 h-4 text-primary shrink-0" />}
              <span className="font-medium text-sm truncate max-w-[200px]">{title}</span>
            </button>
          )}

          <div className={cn("h-2 w-2 rounded-full shrink-0", getStatusColor())} />
          {statusLabel && (
            <span className="text-xs text-muted-foreground hidden sm:inline">{statusLabel}</span>
          )}
        </div>

        <div className="flex items-center gap-2">
          {/* Device Selector - only show on larger screens */}
          <div className="hidden md:block">
            <DeviceSelector value={previewDevice} onChange={setPreviewDevice} />
          </div>

          {headerActions}

          {showSettings && (
            <Button variant="ghost" size="sm" className="h-8 w-8 p-0" onClick={onSettingsClick}>
              <Settings className="w-4 h-4" />
            </Button>
          )}
        </div>
      </header>

      {/* Main Content */}
      {isMobile ? (
        // Mobile: Full preview with slide-up chat sheet
        <div className="flex-1 flex flex-col relative overflow-hidden">
          {/* Preview Content - Full Screen */}
          <div className="flex-1 bg-[#1a1a2e] flex items-center justify-center p-4 overflow-auto">
            {previewUrl || previewCode ? (
              <DeviceFrame device="mobile" className="h-full max-h-full">
                <iframe
                  ref={iframeRef}
                  src={previewUrl}
                  srcDoc={!previewUrl ? previewCode : undefined}
                  title="Preview"
                  className="w-full h-full border-0 bg-white"
                  sandbox="allow-scripts allow-same-origin allow-forms allow-popups"
                  onLoad={onPreviewLoad}
                />
              </DeviceFrame>
            ) : (
              <div className="text-center text-muted-foreground">
                <div className="w-16 h-16 rounded-2xl bg-muted/30 flex items-center justify-center mx-auto mb-4">
                  <Sparkles className="w-8 h-8 opacity-50" />
                </div>
                <p className="text-sm">Your preview will appear here</p>
                <p className="text-xs mt-1 opacity-70">Start a conversation to build something</p>
              </div>
            )}
          </div>

          {/* Optional children (e.g., publish button) */}
          {children}

          {/* Floating Chat Button + Sheet */}
          <Sheet open={chatOpen} onOpenChange={setChatOpen}>
            <SheetTrigger asChild>
              <Button 
                className="fixed bottom-4 right-4 h-14 w-14 rounded-full shadow-lg z-50 bg-primary hover:bg-primary/90"
                size="icon"
              >
                <MessageSquare className="w-6 h-6" />
                {messages.length > 0 && (
                  <span className="absolute -top-1 -right-1 h-5 w-5 rounded-full bg-destructive text-destructive-foreground text-xs flex items-center justify-center">
                    {messages.filter(m => m.role === 'assistant').length}
                  </span>
                )}
              </Button>
            </SheetTrigger>
            <SheetContent side="bottom" className="h-[85vh] p-0 flex flex-col">
              {/* Chat Header */}
              <div className="flex items-center justify-between px-4 py-3 border-b border-border/30 shrink-0">
                <div className="flex items-center gap-2">
                  <Sparkles className="w-4 h-4 text-primary" />
                  <span className="font-medium text-sm">Chat</span>
                </div>
                {thinking.isThinking && (
                  <span className="text-xs text-muted-foreground animate-pulse">Building...</span>
                )}
              </div>

              {/* Thinking indicator */}
              {thinking.isThinking && (
                <div className="px-3 py-2 shrink-0 border-b border-border/30">
                  <GrokThinkingIndicator
                    phase={thinking.phase}
                    progress={thinking.progress}
                    thoughts={thinking.thoughts}
                    showThinking={isBeginnerMode}
                  />
                </div>
              )}

              {/* Messages */}
              <ScrollArea className="flex-1 min-h-0" ref={scrollRef}>
                <div className="px-3 py-3 space-y-3 min-h-full flex flex-col">
                  {messages.length === 0 ? (
                    <div className="flex flex-col items-center justify-center py-6 text-center px-4 flex-1">
                      <div className="w-14 h-14 rounded-2xl bg-gradient-to-br from-primary/20 to-secondary/20 flex items-center justify-center mb-4">
                        <Sparkles className="w-7 h-7 text-primary" />
                      </div>
                      <h2 className="text-base font-semibold mb-1">{emptyStateTitle}</h2>
                      <p className="text-sm text-muted-foreground max-w-xs mb-6">
                        {emptyStateDescription}
                      </p>
                      <div className="grid grid-cols-1 gap-2 w-full max-w-xs">
                        {quickPrompts.map((prompt, index) => (
                          <Button
                            key={index}
                            variant="outline"
                            size="sm"
                            className="h-auto py-2 px-3 text-left justify-start text-xs"
                            onClick={() => {
                              handleSendMessage(prompt);
                            }}
                          >
                            {prompt}
                          </Button>
                        ))}
                      </div>
                    </div>
                  ) : (
                    <div className="flex-1">
                      {messages.map((message, index) => (
                        <GrokChatMessage
                          key={message.id || index}
                          role={message.role}
                          content={message.content}
                          persona="pro"
                          isStreaming={isStreaming && index === messages.length - 1 && message.role === "assistant"}
                          onActionSelect={handleSendMessage}
                        />
                      ))}
                    </div>
                  )}
                </div>
              </ScrollArea>

              {/* Input */}
              <div className="shrink-0 border-t border-border/30">
                <GrokChatInput
                  onSend={handleSendMessage}
                  isLoading={isLoading}
                  placeholder={inputPlaceholder}
                />
              </div>
            </SheetContent>
          </Sheet>
        </div>
      ) : (
        // Desktop: Two Panel Layout
        <ResizablePanelGroup direction="horizontal" className="flex-1">
          {/* Chat Panel - Left */}
          <ResizablePanel defaultSize={35} minSize={25} maxSize={50}>
            <div className="flex flex-col h-full bg-card/20">
              {/* Thinking indicator */}
              {thinking.isThinking && (
                <div className="px-3 py-2 shrink-0 border-b border-border/30">
                  <GrokThinkingIndicator
                    phase={thinking.phase}
                    progress={thinking.progress}
                    thoughts={thinking.thoughts}
                    showThinking={isBeginnerMode}
                  />
                </div>
              )}

              {/* Messages */}
              <ScrollArea className="flex-1 min-h-0" ref={scrollRef}>
                <div className="px-3 py-3 space-y-3 min-h-full flex flex-col">
                  {messages.length === 0 ? (
                    <div className="flex flex-col items-center justify-center py-6 text-center px-4 flex-1">
                      <div className="w-14 h-14 rounded-2xl bg-gradient-to-br from-primary/20 to-secondary/20 flex items-center justify-center mb-4">
                        <Sparkles className="w-7 h-7 text-primary" />
                      </div>
                      <h2 className="text-base font-semibold mb-1">{emptyStateTitle}</h2>
                      <p className="text-sm text-muted-foreground max-w-xs mb-6">
                        {emptyStateDescription}
                      </p>
                      <div className="grid grid-cols-1 gap-2 w-full max-w-xs">
                        {quickPrompts.map((prompt, index) => (
                          <Button
                            key={index}
                            variant="outline"
                            size="sm"
                            className="h-auto py-2 px-3 text-left justify-start text-xs"
                            onClick={() => handleSendMessage(prompt)}
                          >
                            {prompt}
                          </Button>
                        ))}
                      </div>
                    </div>
                  ) : (
                    <div className="flex-1">
                      {messages.map((message, index) => (
                        <GrokChatMessage
                          key={message.id || index}
                          role={message.role}
                          content={message.content}
                          persona="pro"
                          isStreaming={isStreaming && index === messages.length - 1 && message.role === "assistant"}
                          onActionSelect={handleSendMessage}
                        />
                      ))}
                    </div>
                  )}
                </div>
              </ScrollArea>

              {/* Input */}
              <div className="shrink-0 border-t border-border/30">
                <GrokChatInput
                  onSend={handleSendMessage}
                  isLoading={isLoading}
                  placeholder={inputPlaceholder}
                />
              </div>
            </div>
          </ResizablePanel>

          <ResizableHandle withHandle />

          {/* Preview Panel - Right */}
          <ResizablePanel defaultSize={65} minSize={40}>
            <div className="flex flex-col h-full bg-muted/20 relative">
              {/* Preview Header */}
              <div className="flex items-center justify-between px-3 py-2 border-b border-border/30 shrink-0">
                <div className="flex items-center gap-2">
                  <span className="text-xs font-medium text-muted-foreground">Preview</span>
                  {isPublished && publishedUrl && (
                    <a
                      href={publishedUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="flex items-center gap-1 text-xs text-green-600 hover:underline"
                    >
                      <Cloud className="w-3 h-3" />
                      Live
                    </a>
                  )}
                </div>
                <div className="flex items-center gap-1">
                  {onRefreshPreview && (
                    <Button variant="ghost" size="sm" className="h-7 w-7 p-0" onClick={onRefreshPreview}>
                      <RefreshCw className="w-3.5 h-3.5" />
                    </Button>
                  )}
                  {onOpenExternal && (
                    <Button variant="ghost" size="sm" className="h-7 w-7 p-0" onClick={onOpenExternal}>
                      <ExternalLink className="w-3.5 h-3.5" />
                    </Button>
                  )}
                </div>
              </div>

              {/* Preview Content */}
              <div className="flex-1 bg-[#1a1a2e] flex items-center justify-center p-4 overflow-auto">
                {previewUrl || previewCode ? (
                  <DeviceFrame device={previewDevice} className="h-full max-h-full">
                    <iframe
                      ref={iframeRef}
                      src={previewUrl}
                      srcDoc={!previewUrl ? previewCode : undefined}
                      title="Preview"
                      className="w-full h-full border-0 bg-white"
                      sandbox="allow-scripts allow-same-origin allow-forms allow-popups"
                      onLoad={onPreviewLoad}
                    />
                  </DeviceFrame>
                ) : (
                  <div className="text-center text-muted-foreground">
                    <div className="w-16 h-16 rounded-2xl bg-muted/30 flex items-center justify-center mx-auto mb-4">
                      <Sparkles className="w-8 h-8 opacity-50" />
                    </div>
                    <p className="text-sm">Your preview will appear here</p>
                    <p className="text-xs mt-1 opacity-70">Start a conversation to build something</p>
                  </div>
                )}
              </div>

              {/* Optional children (e.g., publish button) */}
              {children}
            </div>
          </ResizablePanel>
        </ResizablePanelGroup>
      )}
    </div>
  );
}
