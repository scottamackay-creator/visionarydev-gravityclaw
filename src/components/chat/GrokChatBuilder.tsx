import { useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { useAuth } from "@/contexts/AuthContext";
import { useGrokChat } from "@/hooks/useGrokChat";
import { PersonaSelector, type Persona } from "./PersonaSelector";
import { GrokChatMessage } from "./GrokChatMessage";
import { GrokChatInput } from "./GrokChatInput";
import { Button } from "@/components/ui/button";
import { ScrollArea } from "@/components/ui/scroll-area";
import { 
  Plus, 
  MessageSquare, 
  Trash2, 
  Sparkles,
  Lightbulb,
  Search,
  Globe,
  ChevronLeft,
  ChevronRight,
  ArrowLeft,
  PanelLeftClose,
  PanelLeft
} from "lucide-react";
import { cn } from "@/lib/utils";

const TOOL_HINTS = [
  { icon: Search, text: "Ask me to search the web for trends" },
  { icon: Globe, text: "I can help with any web technology" },
  { icon: Lightbulb, text: "Describe your idea and I'll help build it" },
];

const QUICK_PROMPTS = [
  "Build a modern dashboard with charts",
  "Create a landing page with animations",
  "Design a user authentication flow",
  "Generate a REST API structure",
];

interface GrokChatBuilderProps {
  className?: string;
  fullScreen?: boolean;
}

export function GrokChatBuilder({ className, fullScreen = true }: GrokChatBuilderProps) {
  const { user } = useAuth();
  const [persona, setPersona] = useState<Persona>("friendly");
  const [sidebarOpen, setSidebarOpen] = useState(true);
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

  const handleSend = (content: string) => {
    sendMessage(content, persona);
  };

  const handleNewChat = () => {
    clearChat();
  };

  const handleSelectSession = (sessionId: string) => {
    loadSession(sessionId);
    const session = sessions.find((s) => s.id === sessionId);
    if (session) {
      setPersona(session.persona);
    }
  };

  return (
    <div className={cn(
      "flex flex-col bg-background",
      fullScreen ? "h-screen" : "h-[600px]",
      className
    )}>
      {/* Top Header with Back Navigation */}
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

        {/* Persona Selector - Compact on mobile */}
        <div className="hidden md:block">
          <PersonaSelector
            selected={persona}
            onSelect={setPersona}
          />
        </div>
      </header>

      <div className="flex flex-1 overflow-hidden">
        {/* Sidebar */}
        <aside className={cn(
          "flex flex-col border-r border-border bg-card/50 transition-all duration-300 shrink-0",
          sidebarOpen ? "w-72" : "w-0"
        )}>
          <div className={cn(
            "flex flex-col h-full transition-opacity duration-200",
            sidebarOpen ? "opacity-100" : "opacity-0 pointer-events-none"
          )}>
            {/* New Chat Button */}
            <div className="p-4 border-b border-border">
              <Button
                onClick={handleNewChat}
                className="w-full justify-start gap-2"
                variant="outline"
              >
                <Plus className="w-4 h-4" />
                New Chat
              </Button>
            </div>

            {/* Chat History */}
            <ScrollArea className="flex-1">
              <div className="p-2 space-y-1">
                {sessions.length === 0 ? (
                  <p className="text-sm text-muted-foreground text-center py-4">
                    No chat history yet
                  </p>
                ) : (
                  sessions.map((session) => (
                    <div
                      key={session.id}
                      className={cn(
                        "group flex items-center gap-2 p-3 rounded-lg cursor-pointer transition-colors",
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
            </ScrollArea>

            {/* Tool Hints */}
            <div className="p-4 border-t border-border bg-muted/30">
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
        </aside>

        {/* Sidebar Toggle - Positioned within flow */}
        <button
          onClick={() => setSidebarOpen(!sidebarOpen)}
          className="flex items-center justify-center w-6 h-12 my-auto -ml-px bg-card border border-l-0 border-border rounded-r-lg hover:bg-muted transition-colors shrink-0"
          aria-label={sidebarOpen ? "Close sidebar" : "Open sidebar"}
        >
          {sidebarOpen ? (
            <PanelLeftClose className="w-4 h-4 text-muted-foreground" />
          ) : (
            <PanelLeft className="w-4 h-4 text-muted-foreground" />
          )}
        </button>

        {/* Main Chat Area */}
        <main className="flex-1 flex flex-col min-w-0 overflow-hidden">

          {/* Mobile Persona Selector */}
          <div className="md:hidden p-3 border-b border-border bg-muted/30">
            <PersonaSelector
              selected={persona}
              onSelect={setPersona}
            />
          </div>

          {/* Session Title */}
          {currentSession && (
            <div className="px-4 py-2 border-b border-border/50 bg-muted/20">
              <p className="text-sm text-muted-foreground truncate">
                {currentSession.title}
              </p>
            </div>
          )}

          {/* Messages Area */}
          <ScrollArea className="flex-1">
            <div className="max-w-4xl mx-auto p-6 space-y-4">
              {messages.length === 0 ? (
                /* Empty State */
                <div className="flex flex-col items-center justify-center py-16 text-center">
                  <div className="w-20 h-20 rounded-2xl bg-gradient-to-br from-primary/20 to-secondary/20 flex items-center justify-center mb-6">
                    <Sparkles className="w-10 h-10 text-primary" />
                  </div>
                  <h2 className="text-2xl font-bold mb-2">
                    Forge Your Empire with Grok Intelligence
                  </h2>
                  <p className="text-muted-foreground max-w-md mb-8">
                    Describe what you want to build and I'll help you create it. 
                    Choose your persona above for different building styles.
                  </p>

                  {/* Quick Prompts */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 max-w-lg w-full">
                    {QUICK_PROMPTS.map((prompt, index) => (
                      <Button
                        key={index}
                        variant="outline"
                        className="h-auto py-3 px-4 text-left justify-start text-sm"
                        onClick={() => handleSend(prompt)}
                      >
                        {prompt}
                      </Button>
                    ))}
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
        </main>
      </div>
    </div>
  );
}
