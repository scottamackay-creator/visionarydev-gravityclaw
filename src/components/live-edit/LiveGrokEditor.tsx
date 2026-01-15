import React, { useState, useEffect, useRef } from "react";
import { useAutoScroll } from "@/hooks/useAutoScroll";
import { motion, AnimatePresence } from "framer-motion";
import { 
  MessageCircle, 
  X, 
  Minimize2, 
  Maximize2, 
  Send, 
  Rocket, 
  Clock,
  History,
  RefreshCw,
  Loader2,
  Sparkles
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Badge } from "@/components/ui/badge";
import { useLiveEdit } from "@/hooks/useLiveEdit";
import { useGrokChat } from "@/hooks/useGrokChat";
import { cn } from "@/lib/utils";

interface LiveGrokEditorProps {
  projectId: string;
  currentHtml: string;
  currentCss?: string;
  currentJs?: string;
  onPreviewUpdate?: (html: string, css?: string, js?: string) => void;
}

interface ChatMessage {
  id: string;
  role: "user" | "assistant";
  content: string;
  timestamp: Date;
  pendingDeploy?: boolean;
  deployedAt?: string;
}

export function LiveGrokEditor({
  projectId,
  currentHtml,
  currentCss,
  currentJs,
  onPreviewUpdate,
}: LiveGrokEditorProps) {
  const [isOpen, setIsOpen] = useState(false);
  const [isMinimized, setIsMinimized] = useState(false);
  const [input, setInput] = useState("");
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [pendingChanges, setPendingChanges] = useState<{
    html: string;
    css?: string;
    js?: string;
  } | null>(null);
  
  const inputRef = useRef<HTMLTextAreaElement>(null);
  
  const {
    session,
    isLoading: isSessionLoading,
    isDeploying,
    recentChanges,
    startSession,
    deploy,
    endSession,
    isActive,
  } = useLiveEdit(projectId);

  const {
    sendMessage,
    isStreaming,
  } = useGrokChat();

  // Unified auto-scroll
  const { scrollRef, scrollToBottom } = useAutoScroll({
    behavior: 'auto',
    isStreaming,
  });

  // Keyboard shortcut to toggle editor
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.shiftKey && e.key === "E") {
        e.preventDefault();
        setIsOpen(prev => !prev);
      }
    };
    
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, []);

  // Auto-scroll when messages change
  useEffect(() => {
    scrollToBottom();
  }, [messages, scrollToBottom]);

  // Auto-start session when opening
  useEffect(() => {
    if (isOpen && !session && !isSessionLoading) {
      startSession(window.location.hostname);
    }
  }, [isOpen, session, isSessionLoading, startSession]);

  const handleSend = async () => {
    if (!input.trim() || isStreaming) return;

    const userMessage: ChatMessage = {
      id: crypto.randomUUID(),
      role: "user",
      content: input,
      timestamp: new Date(),
    };
    
    setMessages(prev => [...prev, userMessage]);
    setInput("");

    // Build context for Grok
    const context = `
You are helping edit a live website. Here's the current content:

HTML:
\`\`\`html
${currentHtml}
\`\`\`

${currentCss ? `CSS:\n\`\`\`css\n${currentCss}\n\`\`\`` : ""}
${currentJs ? `JavaScript:\n\`\`\`javascript\n${currentJs}\n\`\`\`` : ""}

The user wants to make changes. Respond with the updated code and explain what you changed.
Always provide the complete updated HTML (and CSS/JS if modified) in code blocks.
`;

    const fullPrompt = `${context}\n\nUser request: ${input}`;

    try {
      await sendMessage(fullPrompt, "pro");
      
      // For now, show a placeholder - full implementation would parse streaming response
      const assistantMessage: ChatMessage = {
        id: crypto.randomUUID(),
        role: "assistant",
        content: "Processing your request...",
        timestamp: new Date(),
        pendingDeploy: false,
      };
        
      setMessages(prev => [...prev, assistantMessage]);
    } catch (error) {
      console.error("Grok error:", error);
      setMessages(prev => [...prev, {
        id: crypto.randomUUID(),
        role: "assistant",
        content: "Sorry, I encountered an error. Please try again.",
        timestamp: new Date(),
      }]);
    }
  };

  const handleDeploy = async () => {
    if (!pendingChanges) return;

    const result = await deploy(
      pendingChanges.html,
      pendingChanges.css,
      pendingChanges.js,
      "grok_live_edit",
      messages[messages.length - 2]?.content,
      messages[messages.length - 1]?.content
    );

    if (result) {
      // Mark last message as deployed
      setMessages(prev => prev.map((msg, i) => 
        i === prev.length - 1 
          ? { ...msg, pendingDeploy: false, deployedAt: result.deployedAt }
          : msg
      ));
      setPendingChanges(null);
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      handleSend();
    }
  };

  // Session time remaining
  const timeRemaining = session 
    ? Math.max(0, Math.floor((new Date(session.expiresAt).getTime() - Date.now()) / 1000 / 60))
    : 0;

  if (!isOpen) {
    return (
      <motion.button
        initial={{ scale: 0 }}
        animate={{ scale: 1 }}
        className={cn(
          "fixed bottom-6 right-6 z-50",
          "w-14 h-14 rounded-full",
          "bg-primary text-primary-foreground shadow-lg",
          "flex items-center justify-center",
          "hover:scale-110 transition-transform",
          "ring-4 ring-primary/20"
        )}
        onClick={() => setIsOpen(true)}
        title="Open Live Editor (Ctrl+Shift+E)"
      >
        <Sparkles className="h-6 w-6" />
      </motion.button>
    );
  }

  return (
    <AnimatePresence>
      <motion.div
        initial={{ opacity: 0, y: 100, scale: 0.9 }}
        animate={{ 
          opacity: 1, 
          y: 0, 
          scale: 1,
          height: isMinimized ? "auto" : 500,
        }}
        exit={{ opacity: 0, y: 100, scale: 0.9 }}
        className={cn(
          "fixed bottom-6 right-6 z-50",
          "w-[400px] max-w-[calc(100vw-48px)]",
          "bg-background border rounded-xl shadow-2xl",
          "flex flex-col overflow-hidden"
        )}
      >
        {/* Header */}
        <div className="flex items-center justify-between p-3 border-b bg-muted/50">
          <div className="flex items-center gap-2">
            <div className="w-2 h-2 rounded-full bg-green-500 animate-pulse" />
            <span className="font-medium text-sm">Live Editor</span>
            {isActive && (
              <Badge variant="outline" className="text-xs">
                <Clock className="h-3 w-3 mr-1" />
                {timeRemaining}m
              </Badge>
            )}
          </div>
          <div className="flex items-center gap-1">
            <Button
              variant="ghost"
              size="icon"
              className="h-7 w-7"
              onClick={() => setIsMinimized(!isMinimized)}
            >
              {isMinimized ? <Maximize2 className="h-4 w-4" /> : <Minimize2 className="h-4 w-4" />}
            </Button>
            <Button
              variant="ghost"
              size="icon"
              className="h-7 w-7"
              onClick={() => {
                endSession();
                setIsOpen(false);
              }}
            >
              <X className="h-4 w-4" />
            </Button>
          </div>
        </div>

        {!isMinimized && (
          <>
            {/* Messages */}
            <ScrollArea className="flex-1 p-3" ref={scrollRef}>
              {messages.length === 0 && (
                <div className="text-center text-muted-foreground py-8">
                  <MessageCircle className="h-8 w-8 mx-auto mb-2 opacity-50" />
                  <p className="text-sm">Tell Grok what changes you want to make</p>
                  <p className="text-xs mt-1">e.g., "Change the header to blue"</p>
                </div>
              )}
              
              {messages.map((msg) => (
                <div
                  key={msg.id}
                  className={cn(
                    "mb-3 p-3 rounded-lg text-sm",
                    msg.role === "user" 
                      ? "bg-primary text-primary-foreground ml-8" 
                      : "bg-muted mr-8"
                  )}
                >
                  <div className="whitespace-pre-wrap">{msg.content}</div>
                  
                  {msg.pendingDeploy && (
                    <Button
                      size="sm"
                      className="mt-2 w-full"
                      onClick={handleDeploy}
                      disabled={isDeploying}
                    >
                      {isDeploying ? (
                        <>
                          <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                          Deploying...
                        </>
                      ) : (
                        <>
                          <Rocket className="h-4 w-4 mr-2" />
                          Deploy Changes
                        </>
                      )}
                    </Button>
                  )}
                  
                  {msg.deployedAt && (
                    <Badge variant="secondary" className="mt-2 text-xs">
                      Deployed at {new Date(msg.deployedAt).toLocaleTimeString()}
                    </Badge>
                  )}
                </div>
              ))}
              
              {isStreaming && (
                <div className="flex items-center gap-2 text-muted-foreground text-sm">
                  <Loader2 className="h-4 w-4 animate-spin" />
                  Grok is thinking...
                </div>
              )}
            </ScrollArea>

            {/* Input */}
            <div className="p-3 border-t bg-muted/30">
              <div className="flex gap-2">
                <Textarea
                  ref={inputRef}
                  value={input}
                  onChange={(e) => setInput(e.target.value)}
                  onKeyDown={handleKeyDown}
                  placeholder="Describe the change you want..."
                  className="min-h-[60px] max-h-[120px] resize-none text-sm"
                  disabled={!isActive || isStreaming}
                />
                <Button
                  size="icon"
                  onClick={handleSend}
                  disabled={!input.trim() || !isActive || isStreaming}
                  className="shrink-0"
                >
                  <Send className="h-4 w-4" />
                </Button>
              </div>
              
              {!isActive && (
                <Button
                  variant="outline"
                  size="sm"
                  className="w-full mt-2"
                  onClick={() => startSession(window.location.hostname)}
                  disabled={isSessionLoading}
                >
                  {isSessionLoading ? (
                    <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                  ) : (
                    <RefreshCw className="h-4 w-4 mr-2" />
                  )}
                  Start Session
                </Button>
              )}
            </div>

            {/* Recent Changes */}
            {recentChanges.length > 0 && (
              <div className="p-2 border-t bg-muted/20">
                <div className="flex items-center gap-1 text-xs text-muted-foreground mb-1">
                  <History className="h-3 w-3" />
                  Recent changes: {recentChanges.length}
                </div>
              </div>
            )}
          </>
        )}
      </motion.div>
    </AnimatePresence>
  );
}
