import { useEffect, useState, useCallback } from "react";
import { Link } from "react-router-dom";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { GrokChatMessage } from "@/components/chat/GrokChatMessage";
import { GrokChatInput } from "@/components/chat/GrokChatInput";
import { ChatThreadList } from "@/components/chat/ChatThreadList";
import { UndoTimeline } from "@/components/chat/UndoTimeline";
import { CheckpointIndicator } from "@/components/chat/CheckpointIndicator";
import { ChatModeToggle, type ChatMode } from "@/components/chat/ChatModeToggle";
import { QuickPlanGenerator } from "@/components/chat/QuickPlanGenerator";
import { ModeSpecificActions } from "@/components/chat/ModeSpecificActions";
import { GrokRewindPanel } from "@/components/chat/GrokRewindPanel";
import { GrokThinkingIndicator } from "@/components/chat/GrokThinkingIndicator";
import { GrokWelcome } from "@/components/admin/GrokWelcome";
import { useAutoCheckpoint } from "@/hooks/useAutoCheckpoint";
import { useProjectVersions } from "@/hooks/useProjectVersions";
import { useChatModeShortcuts } from "@/hooks/useChatModeShortcuts";
import { useCommandHistory } from "@/hooks/useCommandHistory";
import { useGrokThinking } from "@/hooks/useGrokThinking";
import { useGrokPresence } from "@/hooks/useGrokPresence";
import { useSkillLevel } from "@/hooks/useSkillLevel";
import { useAutoScroll } from "@/hooks/useAutoScroll";
import { toast } from "sonner";
import { 
  Plus, 
  Sparkles, 
  Loader2,
  RefreshCw,
  AlertTriangle,
  Zap,
  MoreHorizontal,
  History,
  Undo2,
  RotateCcw,
  PlayCircle,
} from "lucide-react";
import type { SkillMode } from "@/components/chat/SkillModeSelector";

interface ChatPanelProps {
  messages: Array<{ id?: string; role: 'user' | 'assistant'; content: string }>;
  isLoading: boolean;
  isStreaming: boolean;
  skillMode: SkillMode;
  sessions: any[];
  currentSession?: any;
  historyOpen: boolean;
  onHistoryOpenChange: (open: boolean) => void;
  onSend: (content: string) => void;
  onNewChat: () => void;
  onSelectSession: (sessionId: string) => void;
  onDeleteSession: (sessionId: string) => void;
  project?: any;
  greetingSent?: boolean;
  showRepromptBanner?: boolean;
  onRegeneratePreview?: () => void;
  apiKeyNeeded?: { needed: boolean; service?: string };
  healthAnalysis?: { shouldOfferRecovery?: boolean };
  isRecovering?: boolean;
  autoFixAvailable?: boolean;
  onAttemptRecovery?: () => void;
  currentContent?: string;
  projectId?: string;
  onContentRestore?: (html: string) => void;
}

const QUICK_PROMPTS = ["Build a dashboard", "Create a landing page", "Design auth flow", "Generate API structure"];

export function ChatPanel({
  messages, isLoading, isStreaming, skillMode, sessions, currentSession,
  historyOpen, onHistoryOpenChange, onSend, onNewChat, onSelectSession, onDeleteSession,
  project, greetingSent = true, showRepromptBanner, onRegeneratePreview,
  healthAnalysis, isRecovering, autoFixAvailable, onAttemptRecovery,
  currentContent = "", projectId, onContentRestore,
}: ChatPanelProps) {
  const [showUndoTimeline, setShowUndoTimeline] = useState(false);
  const [chatMode, setChatMode] = useState<ChatMode>("create");
  const [showRewindPanel, setShowRewindPanel] = useState(false);
  const [showWelcome, setShowWelcome] = useState(true);

  // Grok thinking indicator
  const thinking = useGrokThinking();
  
  // Grok presence for personalized welcome
  const presence = useGrokPresence();
  
  // Skill level for beginner mode
  const { isBeginnerMode } = useSkillLevel();

  // Unified auto-scroll
  const { scrollRef, scrollToBottom } = useAutoScroll({
    behavior: 'auto',
    isStreaming,
  });

  // Auto-checkpoint hook for event-based saves
  const { 
    status: checkpointStatus, 
    updateContent, 
    createBeforeChangeCheckpoint,
    triggerManualSave,
    recentCheckpoints 
  } = useAutoCheckpoint({ projectId });

  // Version management for reverting
  const { restoreVersion, versions } = useProjectVersions(projectId);

  // Command history for rewind panel
  const { history: commandHistory, loading: historyLoading, loadHistory, undo: undoCommand, clearHistory } = useCommandHistory({ projectId });

  // Mode keyboard shortcuts
  const { pulseToggle } = useChatModeShortcuts({
    mode: chatMode,
    onModeChange: setChatMode,
    onOpenRewind: () => setShowRewindPanel(true),
  });
  
  // Update thinking state based on loading
  useEffect(() => {
    if (isLoading && !isStreaming) {
      thinking.startPhase('analyzing');
    } else if (isStreaming) {
      thinking.startPhase('building');
    } else if (!isLoading && !isStreaming) {
      thinking.complete();
    }
  }, [isLoading, isStreaming]);

  // Update checkpoint content when preview changes
  useEffect(() => {
    if (currentContent) {
      updateContent(currentContent);
    }
  }, [currentContent, updateContent]);

  // Auto-scroll when messages change
  useEffect(() => {
    scrollToBottom();
  }, [messages, scrollToBottom]);

  // Handle reverting to a checkpoint
  const handleRevert = useCallback(async (checkpointId?: string) => {
    let version;
    if (checkpointId) {
      version = versions.find(v => v.id === checkpointId);
    } else if (versions.length > 0) {
      // Revert to most recent
      version = versions[0];
    }
    
    if (version?.html_content) {
      await restoreVersion(version);
      // Also update the preview immediately
      onContentRestore?.(version.html_content);
      toast.success("Reverted to checkpoint");
    }
  }, [versions, restoreVersion, onContentRestore]);

  // Wrap onSend to create checkpoint before AI changes
  const handleSendWithCheckpoint = useCallback(async (content: string) => {
    // Create checkpoint before AI makes changes (if not first message and we have content)
    if (currentContent && messages.length > 0) {
      await createBeforeChangeCheckpoint(`AI: ${content.substring(0, 30)}...`);
    }
    onSend(content);
  }, [currentContent, messages.length, createBeforeChangeCheckpoint, onSend]);

  return (
    <div className="flex flex-col h-full min-h-0 w-full min-w-0 overflow-hidden bg-background">
      {/* Header - Streamlined */}
      <div className="shrink-0 border-b border-border/50 bg-card/30">
        <div className="flex items-center justify-between px-3 py-1.5">
          <div className="flex items-center gap-1">
            <Button onClick={onNewChat} size="sm" variant="ghost" className="gap-1.5 h-7 text-xs px-2">
              <Plus className="w-3.5 h-3.5" />
              New
            </Button>
            {projectId && (
              <Button 
                onClick={() => setShowRewindPanel(true)} 
                size="sm" 
                variant="ghost" 
                className="gap-1.5 h-7 text-xs px-2"
                title="Smart Undo (Ctrl+Shift+R)"
              >
                <RotateCcw className="w-3.5 h-3.5" />
              </Button>
            )}
            {projectId && (
              <Button 
                onClick={() => setShowUndoTimeline(!showUndoTimeline)} 
                size="sm" 
                variant={showUndoTimeline ? "secondary" : "ghost"} 
                className="gap-1.5 h-7 text-xs px-2"
                title="Undo/Redo Timeline"
              >
                <Undo2 className="w-3.5 h-3.5" />
              </Button>
            )}
          </div>
          
          <div className="flex items-center gap-1">
            {/* Chat Mode Toggle */}
            <ChatModeToggle 
              mode={chatMode} 
              onModeChange={setChatMode}
              pulse={pulseToggle}
              showShortcutHint={false}
            />
            {/* Auto-save checkpoint indicator */}
            {projectId && (
              <CheckpointIndicator 
                status={checkpointStatus}
                onRevert={handleRevert}
                onManualSave={triggerManualSave}
                recentCheckpoints={recentCheckpoints}
              />
            )}
            
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button variant="ghost" size="icon" className="h-7 w-7">
                  <MoreHorizontal className="w-3.5 h-3.5" />
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end" className="w-40 bg-popover">
                <DropdownMenuItem onClick={() => onHistoryOpenChange(true)} className="gap-2 text-xs">
                  <History className="w-3.5 h-3.5" />
                  Chat History
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          </div>
        </div>

        {/* Undo Timeline */}
        {showUndoTimeline && projectId && (
          <div className="px-3 py-2 border-t border-border/30">
            <UndoTimeline projectId={projectId} />
          </div>
        )}
      </div>
      
      <ChatThreadList
        sessions={sessions}
        currentSessionId={currentSession?.id}
        onSelectSession={onSelectSession}
        onDeleteSession={onDeleteSession}
        open={historyOpen}
        onOpenChange={onHistoryOpenChange}
      />

      {currentSession && (
        <div className="px-3 py-1.5 border-b border-border/30 bg-muted/10 shrink-0">
          <p className="text-xs text-muted-foreground truncate">{currentSession.title}</p>
        </div>
      )}

      {/* Status Banners - Compact */}
      {isRecovering && (
        <div className="px-3 py-1.5 bg-primary/10 border-b border-primary/20 shrink-0">
          <div className="flex items-center gap-2 text-xs text-primary">
            <Loader2 className="w-3.5 h-3.5 animate-spin" /><span>Auto-fixing...</span>
          </div>
        </div>
      )}

      {autoFixAvailable && !isRecovering && (
        <div className="px-3 py-1.5 bg-amber-500/10 border-b border-amber-500/20 shrink-0">
          <div className="flex items-center justify-between text-xs">
            <div className="flex items-center gap-1.5 text-amber-600 dark:text-amber-400">
              <Zap className="w-3.5 h-3.5" /><span>Issue detected</span>
            </div>
            <Button variant="outline" size="sm" className="h-6 gap-1 text-[10px] px-2" onClick={onAttemptRecovery}>
              <Zap className="w-3 h-3" />Auto-fix
            </Button>
          </div>
        </div>
      )}

      {showRepromptBanner && (
        <div className="px-3 py-1.5 bg-blue-500/10 border-b border-blue-500/20 shrink-0">
          <div className="flex items-center justify-between text-xs">
            <div className="flex items-center gap-1.5 text-blue-600 dark:text-blue-400">
              <RefreshCw className="w-3.5 h-3.5" /><span>Preview not detected</span>
            </div>
            <Button variant="outline" size="sm" className="h-6 gap-1 text-[10px] px-2" onClick={onRegeneratePreview} disabled={isLoading}>
              {isLoading ? <Loader2 className="w-3 h-3 animate-spin" /> : <RefreshCw className="w-3 h-3" />}Generate
            </Button>
          </div>
        </div>
      )}

      {healthAnalysis?.shouldOfferRecovery && (
        <div className="px-3 py-1.5 bg-amber-500/10 border-b border-amber-500/20 shrink-0">
          <div className="flex items-center gap-2 text-xs text-amber-600 dark:text-amber-400">
            <AlertTriangle className="w-3.5 h-3.5" /><span>Going in circles?</span>
            <Button variant="ghost" size="sm" className="h-auto p-0 underline text-xs" onClick={() => handleSendWithCheckpoint("Let's start fresh")}>
              Start fresh
            </Button>
          </div>
        </div>
      )}

      {/* Grok Welcome Message */}
      {showWelcome && messages.length === 0 && presence.welcomeContext && (
        <GrokWelcome 
          context={presence.welcomeContext}
          onDismiss={() => setShowWelcome(false)}
          onAcknowledgeObservation={presence.acknowledgeObservation}
          onContinueToChat={() => setShowWelcome(false)}
        />
      )}

      {/* Mode-specific actions */}
      <ModeSpecificActions mode={chatMode} onActionSelect={(action) => handleSendWithCheckpoint(action)} />
      
      {/* Grok Thinking Indicator */}
      {thinking.isThinking && (
        <div className="px-3 py-2 shrink-0">
          <GrokThinkingIndicator 
            phase={thinking.phase}
            progress={thinking.progress}
            thoughts={thinking.thoughts}
            showThinking={isBeginnerMode}
          />
        </div>
      )}

      {/* Quick Plan Generator (Chat mode only) */}
      {chatMode === "chat" && messages.length === 0 && (
        <QuickPlanGenerator onSelectTemplate={(prompt) => handleSendWithCheckpoint(prompt)} />
      )}

      {/* Messages */}
      <ScrollArea className="chat-scrollarea flex-1 min-h-0 min-w-0 overflow-hidden" ref={scrollRef}>
        <div className="px-2 py-2 space-y-2 min-w-0 w-full max-w-full overflow-hidden">
          {messages.length === 0 && chatMode === "create" ? (
            <div className="flex flex-col items-center justify-center py-6 text-center">
              <div className="w-12 h-12 rounded-xl bg-gradient-to-br from-primary/20 to-secondary/20 flex items-center justify-center mb-3">
                <Sparkles className="w-6 h-6 text-primary" />
              </div>
              <h2 className="text-sm font-bold mb-1">Start Building</h2>
              <p className="text-xs text-muted-foreground max-w-xs mb-4">Describe what you want to build.</p>
              <div className="grid grid-cols-1 gap-1.5 w-full max-w-xs mb-4">
                {QUICK_PROMPTS.map((prompt, index) => (
                  <Button key={index} variant="outline" size="sm" className="h-auto py-1.5 px-2 text-left justify-start text-[11px]" onClick={() => handleSendWithCheckpoint(prompt)}>
                    {prompt}
                  </Button>
                ))}
              </div>
              <Link 
                to="/tutorials" 
                className="flex items-center gap-1.5 text-xs text-muted-foreground hover:text-primary transition-colors"
              >
                <PlayCircle className="w-4 h-4" />
                Watch a quick tutorial
              </Link>
            </div>
          ) : (
            messages.map((message, index) => (
              <GrokChatMessage
                key={message.id || index}
                role={message.role}
                content={message.content}
                persona={skillMode}
                isStreaming={isStreaming && index === messages.length - 1 && message.role === "assistant"}
                onActionSelect={handleSendWithCheckpoint}
              />
            ))
          )}
        </div>
      </ScrollArea>

      {/* Grok Rewind Panel */}
      {projectId && (
        <GrokRewindPanel
          open={showRewindPanel}
          onOpenChange={setShowRewindPanel}
          projectId={projectId}
        />
      )}

      <div className="shrink-0">
        <GrokChatInput 
          onSend={handleSendWithCheckpoint} 
          isLoading={isLoading} 
          placeholder={chatMode === "chat" ? "Let's brainstorm ideas..." : "Ask Gabriel to help you build..."} 
          currentContent={currentContent}
          showInlineSuggestions={messages.length > 0}
        />
      </div>
    </div>
  );
}