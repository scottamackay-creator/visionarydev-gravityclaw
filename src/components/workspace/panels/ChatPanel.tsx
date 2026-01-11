import { useRef, useEffect } from "react";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Button } from "@/components/ui/button";
import { GrokChatMessage } from "@/components/chat/GrokChatMessage";
import { GrokChatInput } from "@/components/chat/GrokChatInput";
import { ChatThreadList } from "@/components/chat/ChatThreadList";
import { TutorialOverlay } from "@/components/chat/TutorialOverlay";
import { 
  Plus, 
  MessageSquare, 
  Sparkles, 
  Loader2,
  RefreshCw,
  AlertTriangle,
  Zap
} from "lucide-react";
import { cn } from "@/lib/utils";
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
  isInTutorial?: boolean;
  tutorialProgress?: any;
  currentTutorialStep?: any;
  currentTrack?: any;
  onTutorialNextStep?: () => void;
  onTutorialPrevStep?: () => void;
  onTutorialExit?: () => void;
}

const QUICK_PROMPTS = ["Build a dashboard", "Create a landing page", "Design auth flow", "Generate API structure"];

export function ChatPanel({
  messages, isLoading, isStreaming, skillMode, sessions, currentSession,
  historyOpen, onHistoryOpenChange, onSend, onNewChat, onSelectSession, onDeleteSession,
  project, greetingSent = true, showRepromptBanner, onRegeneratePreview, apiKeyNeeded,
  healthAnalysis, isRecovering, autoFixAvailable, onAttemptRecovery,
  isInTutorial, tutorialProgress, currentTutorialStep, currentTrack,
  onTutorialNextStep, onTutorialPrevStep, onTutorialExit,
}: ChatPanelProps) {
  const messagesEndRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  return (
    <div className="flex flex-col h-full min-h-0 w-full min-w-0 overflow-hidden bg-background">
      <div className="shrink-0 border-b border-border bg-card/50">
        <div className="flex items-center justify-between px-4 py-2">
          <Button onClick={onNewChat} size="sm" variant="outline" className="gap-2">
            <Plus className="w-4 h-4" />New
          </Button>
          <Button variant="ghost" size="sm" className="gap-2" onClick={() => onHistoryOpenChange(true)}>
            <MessageSquare className="w-4 h-4" />History
          </Button>
        </div>
      </div>
      
      <ChatThreadList
        sessions={sessions}
        currentSessionId={currentSession?.id}
        onSelectSession={onSelectSession}
        onDeleteSession={onDeleteSession}
        open={historyOpen}
        onOpenChange={onHistoryOpenChange}
      />
      
      {isInTutorial && currentTrack && currentTutorialStep && tutorialProgress && (
        <TutorialOverlay
          track={currentTrack}
          currentStep={tutorialProgress.currentStep}
          totalSteps={tutorialProgress.totalSteps}
          stepData={currentTutorialStep}
          onNextStep={onTutorialNextStep || (() => {})}
          onPrevStep={onTutorialPrevStep || (() => {})}
          onExit={onTutorialExit || (() => {})}
        />
      )}

      {currentSession && !isInTutorial && (
        <div className="px-4 py-2 border-b border-border/50 bg-muted/20 shrink-0">
          <p className="text-sm text-muted-foreground truncate">{currentSession.title}</p>
        </div>
      )}

      {isRecovering && (
        <div className="px-4 py-2 bg-primary/10 border-b border-primary/30 shrink-0">
          <div className="flex items-center gap-2 text-sm text-primary">
            <Loader2 className="w-4 h-4 animate-spin" /><span>Auto-fixing...</span>
          </div>
        </div>
      )}

      {autoFixAvailable && !isRecovering && (
        <div className="px-4 py-2 bg-amber-500/10 border-b border-amber-500/30 shrink-0">
          <div className="flex items-center justify-between text-sm">
            <div className="flex items-center gap-2 text-amber-600 dark:text-amber-400">
              <Zap className="w-4 h-4" /><span>Issue detected</span>
            </div>
            <Button variant="outline" size="sm" className="h-7 gap-1.5 text-xs" onClick={onAttemptRecovery}>
              <Zap className="w-3 h-3" />Auto-fix
            </Button>
          </div>
        </div>
      )}

      {showRepromptBanner && (
        <div className="px-4 py-2 bg-blue-500/10 border-b border-blue-500/30 shrink-0">
          <div className="flex items-center justify-between text-sm">
            <div className="flex items-center gap-2 text-blue-600 dark:text-blue-400">
              <RefreshCw className="w-4 h-4" /><span>Preview not detected.</span>
            </div>
            <Button variant="outline" size="sm" className="gap-2 border-blue-500/30" onClick={onRegeneratePreview} disabled={isLoading}>
              {isLoading ? <Loader2 className="w-3 h-3 animate-spin" /> : <RefreshCw className="w-3 h-3" />}Generate
            </Button>
          </div>
        </div>
      )}

      {healthAnalysis?.shouldOfferRecovery && (
        <div className="px-4 py-2 bg-amber-500/10 border-b border-amber-500/30 shrink-0">
          <div className="flex items-center gap-2 text-sm text-amber-600 dark:text-amber-400">
            <AlertTriangle className="w-4 h-4" /><span>Going in circles?</span>
            <Button variant="ghost" size="sm" className="h-auto p-0 underline" onClick={() => onSend("Let's start fresh")}>
              Start fresh
            </Button>
          </div>
        </div>
      )}

      <ScrollArea className="flex-1 min-h-0 w-full overflow-hidden">
        <div className="p-4 space-y-4 w-full max-w-full min-w-0">
          {messages.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-8 text-center">
              <div className="w-16 h-16 rounded-2xl bg-gradient-to-br from-primary/20 to-secondary/20 flex items-center justify-center mb-4">
                <Sparkles className="w-8 h-8 text-primary" />
              </div>
              <h2 className="text-lg font-bold mb-2">Start Building</h2>
              <p className="text-sm text-muted-foreground max-w-xs mb-6">Describe what you want to build.</p>
              <div className="grid grid-cols-1 gap-2 w-full max-w-xs">
                {QUICK_PROMPTS.map((prompt, index) => (
                  <Button key={index} variant="outline" size="sm" className="h-auto py-2 px-3 text-left justify-start text-xs" onClick={() => onSend(prompt)}>
                    {prompt}
                  </Button>
                ))}
              </div>
            </div>
          ) : (
            messages.map((message, index) => (
              <GrokChatMessage
                key={message.id || index}
                role={message.role}
                content={message.content}
                persona={skillMode}
                isStreaming={isStreaming && index === messages.length - 1 && message.role === "assistant"}
                onActionSelect={onSend}
              />
            ))
          )}
          <div ref={messagesEndRef} />
        </div>
      </ScrollArea>

      <div className="shrink-0">
        <GrokChatInput onSend={onSend} isLoading={isLoading} placeholder="Ask Grok to help you build..." />
      </div>
    </div>
  );
}
