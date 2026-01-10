import { useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { useAuth } from "@/contexts/AuthContext";
import { useGrokChat } from "@/hooks/useGrokChat";
import { PersonaSelector, type Persona } from "./PersonaSelector";
import { GrokChatMessage } from "./GrokChatMessage";
import { GrokChatInput } from "./GrokChatInput";
import { PreviewPanel } from "./PreviewPanel";
import { Button } from "@/components/ui/button";
import { ScrollArea } from "@/components/ui/scroll-area";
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
  PanelRightClose,
  PanelRight,
  ChevronDown,
  ChevronUp
} from "lucide-react";
import { cn } from "@/lib/utils";
import {
  Collapsible,
  CollapsibleContent,
  CollapsibleTrigger,
} from "@/components/ui/collapsible";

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
}

export function GrokChatBuilder({ className, fullScreen = true }: GrokChatBuilderProps) {
  const { user } = useAuth();
  const [persona, setPersona] = useState<Persona>("friendly");
  const [historyOpen, setHistoryOpen] = useState(false);
  const [previewCode, setPreviewCode] = useState<string | undefined>();
  const messagesEndRef = useRef<HTMLDivElement>(null);

  const {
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
  } = useGrokChat();

  // Load sessions on mount
  useEffect(() => {
    if (user) {
      loadSessions();
    }
  }, [user, loadSessions]);

  // Auto-scroll to bottom
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  // Extract code blocks from messages for preview - search all messages for latest HTML
  useEffect(() => {
    // Iterate backwards through all messages to find the latest HTML block
    for (let i = messages.length - 1; i >= 0; i--) {
      const message = messages[i];
      if (message.role === "assistant") {
        // First try to match explicit html code blocks
        const htmlMatch = message.content.match(/```html\s*([\s\S]*?)```/);
        if (htmlMatch) {
          const code = htmlMatch[1].trim();
          // Only set if it looks like a complete HTML document or has content
          if (code.includes('<!DOCTYPE') || code.includes('<html') || code.includes('<body') || code.length > 50) {
            setPreviewCode(code);
            return;
          }
        }
        // Fallback: try any code block that looks like HTML
        const genericMatch = message.content.match(/```\s*([\s\S]*?)```/);
        if (genericMatch) {
          const code = genericMatch[1].trim();
          if (code.includes('<!DOCTYPE') || code.includes('<html') || (code.includes('<') && code.includes('>'))) {
            setPreviewCode(code);
            return;
          }
        }
      }
    }
  }, [messages]);

  const handleSend = (content: string) => {
    sendMessage(content, persona);
  };

  const handleNewChat = () => {
    clearChat();
    setPreviewCode(undefined);
  };

  const handleSelectSession = (sessionId: string) => {
    loadSession(sessionId);
    const session = sessions.find((s) => s.id === sessionId);
    if (session) {
      setPersona(session.persona);
    }
    setHistoryOpen(false);
  };

  return (
    <div className={cn(
      "flex flex-col bg-background",
      fullScreen ? "h-screen" : "h-[600px]",
      className
    )}>
      {/* Top Header */}
      <header className="flex items-center justify-between h-14 px-4 border-b border-border bg-card/50 backdrop-blur-sm shrink-0">
        <div className="flex items-center gap-3">
          <Button variant="ghost" size="sm" asChild className="gap-2">
            <Link to="/dashboard">
              <ArrowLeft className="w-4 h-4" />
              <span className="hidden sm:inline">Dashboard</span>
            </Link>
          </Button>
          <div className="h-6 w-px bg-border" />
          <div className="flex items-center gap-2">
            <Sparkles className="w-5 h-5 text-primary" />
            <span className="font-semibold text-foreground">Grok AI Builder</span>
          </div>
        </div>

        <PersonaSelector
          selected={persona}
          onSelect={setPersona}
        />
      </header>

      {/* Main Content - Resizable Panels */}
      <ResizablePanelGroup
        direction="horizontal"
        className="flex-1"
      >
        {/* Preview Panel - Left Side (Large) */}
        <ResizablePanel defaultSize={60} minSize={30}>
          <PreviewPanel 
            code={previewCode} 
            onFeedback={(message) => sendMessage(message, persona)}
          />
        </ResizablePanel>

        <ResizableHandle withHandle />

        {/* Chat Panel - Right Side */}
        <ResizablePanel defaultSize={40} minSize={25}>
          <div className="flex flex-col h-full border-l border-border">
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

                <Collapsible open={historyOpen} onOpenChange={setHistoryOpen}>
                  <CollapsibleTrigger asChild>
                    <Button variant="ghost" size="sm" className="gap-2">
                      <MessageSquare className="w-4 h-4" />
                      History
                      {historyOpen ? (
                        <ChevronUp className="w-4 h-4" />
                      ) : (
                        <ChevronDown className="w-4 h-4" />
                      )}
                    </Button>
                  </CollapsibleTrigger>
                </Collapsible>
              </div>

              {/* Collapsible History */}
              <Collapsible open={historyOpen} onOpenChange={setHistoryOpen}>
                <CollapsibleContent>
                  <div className="border-t border-border bg-muted/30 max-h-48 overflow-auto">
                    <div className="p-2 space-y-1">
                      {sessions.length === 0 ? (
                        <p className="text-sm text-muted-foreground text-center py-3">
                          No chat history yet
                        </p>
                      ) : (
                        sessions.map((session) => (
                          <div
                            key={session.id}
                            className={cn(
                              "group flex items-center gap-2 p-2 rounded-lg cursor-pointer transition-colors",
                              currentSession?.id === session.id
                                ? "bg-primary/10 border border-primary/20"
                                : "hover:bg-muted/50"
                            )}
                            onClick={() => handleSelectSession(session.id)}
                          >
                            <MessageSquare className="w-4 h-4 text-muted-foreground shrink-0" />
                            <span className="flex-1 text-sm truncate">{session.title}</span>
                            <Button
                              variant="ghost"
                              size="sm"
                              className="opacity-0 group-hover:opacity-100 h-6 w-6 p-0"
                              onClick={(e) => {
                                e.stopPropagation();
                                deleteSession(session.id);
                              }}
                            >
                              <Trash2 className="w-3 h-3 text-muted-foreground" />
                            </Button>
                          </div>
                        ))
                      )}
                    </div>
                  </div>
                </CollapsibleContent>
              </Collapsible>
            </div>

            {/* Session Title */}
            {currentSession && (
              <div className="px-4 py-2 border-b border-border/50 bg-muted/20 shrink-0">
                <p className="text-sm text-muted-foreground truncate">
                  {currentSession.title}
                </p>
              </div>
            )}

            {/* Messages Area */}
            <ScrollArea className="flex-1">
              <div className="p-4 space-y-4">
                {messages.length === 0 ? (
                  /* Empty State */
                  <div className="flex flex-col items-center justify-center py-8 text-center">
                    <div className="w-16 h-16 rounded-2xl bg-gradient-to-br from-primary/20 to-secondary/20 flex items-center justify-center mb-4">
                      <Sparkles className="w-8 h-8 text-primary" />
                    </div>
                    <h2 className="text-lg font-bold mb-2">
                      Start Building
                    </h2>
                    <p className="text-sm text-muted-foreground max-w-xs mb-6">
                      Describe what you want to build and watch it come to life in the preview.
                    </p>

                    {/* Quick Prompts */}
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

                    {/* Tool Hints */}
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
                ) : (
                  /* Messages */
                  messages.map((message, index) => (
                    <GrokChatMessage
                      key={message.id}
                      role={message.role}
                      content={message.content}
                      persona={persona}
                      isStreaming={isStreaming && index === messages.length - 1 && message.role === "assistant"}
                    />
                  ))
                )}
                <div ref={messagesEndRef} />
              </div>
            </ScrollArea>

            {/* Input Area */}
            <GrokChatInput
              onSend={handleSend}
              isLoading={isLoading}
              placeholder={`Ask ${persona === "safe" ? "Security Pro" : persona === "friendly" ? "Friendly Helper" : "Mad Scientist"} to help you build...`}
            />
          </div>
        </ResizablePanel>
      </ResizablePanelGroup>
    </div>
  );
}
