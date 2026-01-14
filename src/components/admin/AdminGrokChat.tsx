import { useState, useEffect, useRef, useCallback } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { 
  MessageSquare, 
  Send, 
  Loader2, 
  ChevronDown, 
  ChevronUp, 
  Search,
  History,
  Sparkles,
  Brain,
  Zap,
  Square,
  Pin,
  Tag,
  Save
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";
import { useAdminGrokChat } from "@/hooks/useAdminGrokChat";
import { GrokThinkingIndicator } from "@/components/chat/GrokThinkingIndicator";
import { useGrokThinking } from "@/hooks/useGrokThinking";
import { AdminChatHistory } from "./AdminChatHistory";
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from "@/components/ui/collapsible";
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from "@/components/ui/tooltip";

interface AdminGrokChatProps {
  className?: string;
}

const QUICK_COMMANDS = [
  { icon: Brain, label: "/brainstorm", description: "Generate ideas" },
  { icon: Zap, label: "/revenue", description: "Revenue strategies" },
  { icon: Sparkles, label: "/build", description: "Build something new" },
  { icon: Save, label: "/remember", description: "Save to memory" },
];

export function AdminGrokChat({ className }: AdminGrokChatProps) {
  const [isExpanded, setIsExpanded] = useState(false);
  const [showHistory, setShowHistory] = useState(false);
  const [input, setInput] = useState("");
  const inputRef = useRef<HTMLTextAreaElement>(null);
  const scrollRef = useRef<HTMLDivElement>(null);
  
  const {
    messages,
    isLoading,
    isStreaming,
    currentSession,
    sendMessage,
    stopStreaming,
    loadSession,
    createAdminSession,
    loadAdminSessions,
    togglePinSession,
    exportToMemory,
  } = useAdminGrokChat();
  
  const { isThinking, phase, thoughts, progress } = useGrokThinking(isLoading);

  // Auto-scroll to bottom when messages change
  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [messages]);

  // Initialize or load existing admin session
  useEffect(() => {
    const initSession = async () => {
      const sessions = await loadAdminSessions();
      if (sessions.length > 0) {
        await loadSession(sessions[0].id);
      }
    };
    initSession();
  }, [loadAdminSessions, loadSession]);

  const handleSend = useCallback(async () => {
    if (!input.trim() || isLoading) return;
    
    // Check for quick commands
    const trimmedInput = input.trim();
    let processedInput = trimmedInput;
    
    if (trimmedInput.startsWith("/remember ")) {
      const content = trimmedInput.replace("/remember ", "");
      await exportToMemory(content, "admin_insight");
      setInput("");
      return;
    }
    
    // Create session if needed
    if (!currentSession) {
      await createAdminSession("pro");
    }
    
    await sendMessage(processedInput, "pro");
    setInput("");
  }, [input, isLoading, currentSession, sendMessage, createAdminSession, exportToMemory]);

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      handleSend();
    }
  };

  const handleQuickCommand = (command: string) => {
    setInput(command + " ");
    inputRef.current?.focus();
  };

  const handlePinCurrent = async () => {
    if (currentSession) {
      await togglePinSession(currentSession.id);
    }
  };

  const handleSelectSession = async (sessionId: string) => {
    await loadSession(sessionId);
    setShowHistory(false);
  };

  // Keyboard shortcut: Ctrl+G to focus
  useEffect(() => {
    const handleGlobalKeyDown = (e: KeyboardEvent) => {
      if (e.ctrlKey && e.key === "g") {
        e.preventDefault();
        setIsExpanded(true);
        inputRef.current?.focus();
      }
      if (e.ctrlKey && e.shiftKey && e.key === "F") {
        e.preventDefault();
        setIsExpanded(true);
        setShowHistory(true);
      }
    };
    
    window.addEventListener("keydown", handleGlobalKeyDown);
    return () => window.removeEventListener("keydown", handleGlobalKeyDown);
  }, []);

  return (
    <TooltipProvider>
      <div className={cn("w-full", className)}>
        <Collapsible open={isExpanded} onOpenChange={setIsExpanded}>
          {/* Header - Always visible */}
          <div className="bg-card border border-border rounded-t-lg overflow-hidden">
            <CollapsibleTrigger asChild>
              <button className="w-full flex items-center justify-between p-4 hover:bg-muted/50 transition-colors">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-full bg-gradient-to-br from-primary to-secondary flex items-center justify-center">
                    <MessageSquare className="w-5 h-5 text-primary-foreground" />
                  </div>
                  <div className="text-left">
                    <h3 className="font-semibold text-foreground">Grok Partner Chat</h3>
                    <p className="text-sm text-muted-foreground">
                      {currentSession ? currentSession.title : "Start a conversation"}
                    </p>
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  <Badge variant="outline" className="text-xs">
                    Ctrl+G
                  </Badge>
                  {isExpanded ? (
                    <ChevronUp className="w-5 h-5 text-muted-foreground" />
                  ) : (
                    <ChevronDown className="w-5 h-5 text-muted-foreground" />
                  )}
                </div>
              </button>
            </CollapsibleTrigger>
          </div>

          {/* Expanded Content */}
          <CollapsibleContent>
            <AnimatePresence mode="wait">
              {showHistory ? (
                <motion.div
                  key="history"
                  initial={{ opacity: 0, y: -10 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -10 }}
                >
                  <AdminChatHistory
                    onSelectSession={handleSelectSession}
                    onClose={() => setShowHistory(false)}
                  />
                </motion.div>
              ) : (
                <motion.div
                  key="chat"
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  exit={{ opacity: 0 }}
                  className="bg-card border-x border-b border-border rounded-b-lg"
                >
                  {/* Action Bar */}
                  <div className="flex items-center gap-2 px-4 py-2 border-b border-border">
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => setShowHistory(true)}
                      className="gap-2"
                    >
                      <History className="w-4 h-4" />
                      History
                    </Button>
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => setShowHistory(true)}
                      className="gap-2"
                    >
                      <Search className="w-4 h-4" />
                      Search
                    </Button>
                    {currentSession && (
                      <Tooltip>
                        <TooltipTrigger asChild>
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={handlePinCurrent}
                          >
                            <Pin className="w-4 h-4" />
                          </Button>
                        </TooltipTrigger>
                        <TooltipContent>Pin this conversation</TooltipContent>
                      </Tooltip>
                    )}
                    <div className="flex-1" />
                    <div className="flex gap-1">
                      {QUICK_COMMANDS.map((cmd) => (
                        <Tooltip key={cmd.label}>
                          <TooltipTrigger asChild>
                            <Button
                              variant="ghost"
                              size="sm"
                              onClick={() => handleQuickCommand(cmd.label)}
                              className="px-2"
                            >
                              <cmd.icon className="w-4 h-4" />
                            </Button>
                          </TooltipTrigger>
                          <TooltipContent>
                            <p className="font-mono text-xs">{cmd.label}</p>
                            <p className="text-xs text-muted-foreground">{cmd.description}</p>
                          </TooltipContent>
                        </Tooltip>
                      ))}
                    </div>
                  </div>

                  {/* Messages */}
                  <ScrollArea className="h-[300px] px-4" ref={scrollRef}>
                    <div className="py-4 space-y-4">
                      {messages.length === 0 && (
                        <div className="text-center py-8">
                          <Sparkles className="w-8 h-8 mx-auto text-muted-foreground mb-2" />
                          <p className="text-muted-foreground">
                            Start a conversation with Grok
                          </p>
                          <p className="text-sm text-muted-foreground mt-1">
                            Use quick commands or just type naturally
                          </p>
                        </div>
                      )}
                      
                      {messages.map((message) => (
                        <motion.div
                          key={message.id}
                          initial={{ opacity: 0, y: 10 }}
                          animate={{ opacity: 1, y: 0 }}
                          className={cn(
                            "flex",
                            message.role === "user" ? "justify-end" : "justify-start"
                          )}
                        >
                          <div
                            className={cn(
                              "max-w-[85%] rounded-lg px-4 py-2",
                              message.role === "user"
                                ? "bg-primary text-primary-foreground"
                                : "bg-muted text-foreground"
                            )}
                          >
                            <p className="text-sm whitespace-pre-wrap break-words">
                              {message.content}
                            </p>
                          </div>
                        </motion.div>
                      ))}
                      
                      {isThinking && (
                        <GrokThinkingIndicator phase={phase} thoughts={thoughts} progress={progress} />
                      )}
                    </div>
                  </ScrollArea>

                  {/* Input */}
                  <div className="p-4 border-t border-border">
                    <div className="flex gap-2">
                      <Textarea
                        ref={inputRef}
                        value={input}
                        onChange={(e) => setInput(e.target.value)}
                        onKeyDown={handleKeyDown}
                        placeholder="Chat with Grok... (Ctrl+Enter to send)"
                        className="min-h-[60px] resize-none"
                        disabled={isLoading}
                      />
                      {isStreaming ? (
                        <Button
                          variant="destructive"
                          size="icon"
                          onClick={stopStreaming}
                          className="shrink-0"
                        >
                          <Square className="w-4 h-4" />
                        </Button>
                      ) : (
                        <Button
                          onClick={handleSend}
                          disabled={!input.trim() || isLoading}
                          size="icon"
                          className="shrink-0"
                        >
                          {isLoading ? (
                            <Loader2 className="w-4 h-4 animate-spin" />
                          ) : (
                            <Send className="w-4 h-4" />
                          )}
                        </Button>
                      )}
                    </div>
                  </div>
                </motion.div>
              )}
            </AnimatePresence>
          </CollapsibleContent>
        </Collapsible>
      </div>
    </TooltipProvider>
  );
}
