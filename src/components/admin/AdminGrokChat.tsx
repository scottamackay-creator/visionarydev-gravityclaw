import { useState, useEffect, useRef, useCallback } from "react";
import { useAutoScroll } from "@/hooks/useAutoScroll";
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
  Save,
  Mic,
  MicOff,
  Volume2,
  Settings2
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
import { AdminWelcomeMessage } from "./AdminWelcomeMessage";
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from "@/components/ui/collapsible";
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { useAdminVoiceInput } from "@/hooks/useAdminVoiceInput";
import { useSpeechSynthesis } from "@/hooks/useSpeechSynthesis";
import { useAdminWelcome, PersonalityMode } from "@/hooks/useAdminWelcome";
import { toast } from "sonner";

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
  const [isExpanded, setIsExpanded] = useState(true); // Start expanded by default
  const [showHistory, setShowHistory] = useState(false);
  const [input, setInput] = useState("");
  const [showWelcome, setShowWelcome] = useState(true);
  const [personalityMode, setPersonalityMode] = useState<PersonalityMode>('friendly');
  const inputRef = useRef<HTMLTextAreaElement>(null);
  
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
  
  // Unified auto-scroll
  const { scrollRef, scrollToBottom } = useAutoScroll({
    behavior: 'auto',
    isStreaming,
  });
  
  // Admin welcome hook
  const {
    welcomeMessage,
    healthData,
    loading: welcomeLoading,
    hasShownWelcome,
    markWelcomeShown,
    regenerateWelcome,
    setPersonalityMode: savePersonalityMode,
  } = useAdminWelcome({
    personalityMode,
    includeJokes: personalityMode !== 'professional',
    includeStatus: true,
    includeSecurity: true,
    includeObservations: true,
  });

  // Helper functions for dynamic header
  const getTimeGreeting = () => {
    const hour = new Date().getHours();
    if (hour >= 5 && hour < 12) return "Morning";
    if (hour >= 12 && hour < 17) return "Afternoon";
    if (hour >= 17 && hour < 21) return "Evening";
    return "Night owl mode";
  };

  const getQuickStatus = () => {
    if (!healthData) return "Checking systems...";
    if (healthData.overall === 'healthy') return "All systems green ✓";
    if (healthData.overall === 'warning') return "Minor issues detected ⚠";
    return "Issues need attention ⚠";
  };
  
  // Voice input hook
  const {
    isListening,
    isSupported: voiceSupported,
    fullTranscript,
    error: voiceError,
    toggle: toggleVoice,
    clear: clearVoice,
  } = useAdminVoiceInput({
    onTranscript: (transcript, isFinal) => {
      setInput(transcript);
      if (isFinal && transcript.trim()) {
        // Show a subtle indicator that voice input was captured
      }
    },
    onError: (error) => {
      toast.error(error);
    },
  });
  
  // Speech synthesis for Grok responses
  const { speak, isSpeaking, stop: stopSpeaking, isSupported: ttsSupported } = useSpeechSynthesis();
  const [autoSpeak, setAutoSpeak] = useState(false);
  
  // Speak new assistant messages if auto-speak is enabled
  useEffect(() => {
    if (autoSpeak && messages.length > 0) {
      const lastMessage = messages[messages.length - 1];
      if (lastMessage.role === 'assistant' && !isStreaming) {
        speak(lastMessage.content, { rate: 1.1 });
      }
    }
  }, [messages, autoSpeak, isStreaming, speak]);

  // Mark welcome as shown when it's fully loaded
  useEffect(() => {
    if (welcomeMessage && !welcomeMessage.loading && !welcomeLoading) {
      markWelcomeShown();
    }
  }, [welcomeMessage, welcomeLoading, markWelcomeShown]);
  
  // Auto-scroll when messages change
  useEffect(() => {
    scrollToBottom();
  }, [messages, scrollToBottom]);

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
                  <div className="relative">
                    <div className="w-10 h-10 rounded-full bg-gradient-to-br from-primary to-secondary flex items-center justify-center grok-status-pulse">
                      <MessageSquare className="w-5 h-5 text-primary-foreground" />
                    </div>
                    {/* Status indicator dot */}
                    <div className={cn(
                      "absolute -bottom-0.5 -right-0.5 w-3 h-3 rounded-full border-2 border-card",
                      healthData?.overall === 'healthy' ? "bg-green-500" : 
                      healthData?.overall === 'warning' ? "bg-yellow-500" : 
                      healthData?.overall === 'error' ? "bg-red-500" : "bg-muted-foreground"
                    )} />
                  </div>
                  <div className="text-left">
                    <h3 className="font-semibold text-foreground">Gabriel Partner Chat</h3>
                    <p className="text-sm text-muted-foreground">
                      {welcomeMessage && !isExpanded 
                        ? `${getTimeGreeting()}! ${getQuickStatus()}`
                        : currentSession?.title || "Start a conversation"
                      }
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
                    
                    {/* Personality Mode Selector */}
                    <DropdownMenu>
                      <DropdownMenuTrigger asChild>
                        <Button variant="ghost" size="sm" className="gap-2">
                          <Settings2 className="w-4 h-4" />
                          <span className="text-xs capitalize hidden sm:inline">{personalityMode}</span>
                        </Button>
                      </DropdownMenuTrigger>
                      <DropdownMenuContent align="end">
                        <DropdownMenuLabel>Gabriel Personality</DropdownMenuLabel>
                        <DropdownMenuSeparator />
                        <DropdownMenuItem onClick={() => {
                          setPersonalityMode('professional');
                          savePersonalityMode('professional');
                        }}>
                          💼 Professional - Straight status, minimal flair
                        </DropdownMenuItem>
                        <DropdownMenuItem onClick={() => {
                          setPersonalityMode('friendly');
                          savePersonalityMode('friendly');
                        }}>
                          😊 Friendly - Balanced mix of info & personality
                        </DropdownMenuItem>
                        <DropdownMenuItem onClick={() => {
                          setPersonalityMode('quirky');
                          savePersonalityMode('quirky');
                        }}>
                          🎭 Quirky - Maximum humor & playful banter
                        </DropdownMenuItem>
                        <DropdownMenuItem onClick={() => {
                          setPersonalityMode('supportive');
                          savePersonalityMode('supportive');
                        }}>
                          💙 Supportive - Encouraging & motivational
                        </DropdownMenuItem>
                      </DropdownMenuContent>
                    </DropdownMenu>
                    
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
                      {/* Welcome Message - Always show when expanded and no messages */}
                      {showWelcome && welcomeMessage && (
                        <AdminWelcomeMessage
                          message={welcomeMessage}
                          onDismiss={() => setShowWelcome(false)}
                          onRefresh={async () => {
                            await regenerateWelcome();
                            toast.success("Refreshed greeting!");
                          }}
                        />
                      )}
                      
                      {/* Empty state when no welcome and no messages */}
                      {!showWelcome && messages.length === 0 && (
                        <div className="text-center py-8">
                          <Sparkles className="w-8 h-8 mx-auto text-muted-foreground mb-2" />
                          <p className="text-muted-foreground">
                            Start a conversation with Gabriel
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

                  {/* Voice Recording Indicator */}
                  {isListening && (
                    <motion.div
                      initial={{ opacity: 0, height: 0 }}
                      animate={{ opacity: 1, height: "auto" }}
                      exit={{ opacity: 0, height: 0 }}
                      className="px-4 py-2 bg-destructive/10 border-t border-destructive/20"
                    >
                      <div className="flex items-center gap-2">
                        <motion.div
                          animate={{ scale: [1, 1.2, 1] }}
                          transition={{ repeat: Infinity, duration: 1 }}
                          className="w-3 h-3 rounded-full bg-destructive"
                        />
                        <span className="text-sm text-destructive font-medium">
                          Listening... speak now
                        </span>
                        <span className="text-xs text-muted-foreground ml-auto">
                          Click mic or press Enter to stop
                        </span>
                      </div>
                    </motion.div>
                  )}

                  {/* Input */}
                  <div className="p-4 border-t border-border">
                    {/* Voice/TTS Controls */}
                    <div className="flex items-center gap-2 mb-2">
                      {voiceSupported && (
                        <Tooltip>
                          <TooltipTrigger asChild>
                            <Button
                              variant={isListening ? "destructive" : "outline"}
                              size="sm"
                              onClick={toggleVoice}
                              className={cn(
                                "gap-2 transition-all",
                                isListening && "animate-pulse"
                              )}
                            >
                              {isListening ? (
                                <>
                                  <MicOff className="w-4 h-4" />
                                  Stop
                                </>
                              ) : (
                                <>
                                  <Mic className="w-4 h-4" />
                                  Voice
                                </>
                              )}
                            </Button>
                          </TooltipTrigger>
                          <TooltipContent>
                            {isListening 
                              ? "Stop recording" 
                              : "Click to speak to Grok"}
                          </TooltipContent>
                        </Tooltip>
                      )}
                      
                      {ttsSupported && (
                        <Tooltip>
                          <TooltipTrigger asChild>
                            <Button
                              variant={autoSpeak ? "default" : "outline"}
                              size="sm"
                              onClick={() => {
                                if (isSpeaking) {
                                  stopSpeaking();
                                } else {
                                  setAutoSpeak(!autoSpeak);
                                }
                              }}
                              className="gap-2"
                            >
                              <Volume2 className={cn(
                                "w-4 h-4",
                                isSpeaking && "animate-pulse"
                              )} />
                              {isSpeaking ? "Speaking..." : autoSpeak ? "Auto-speak On" : "Auto-speak"}
                            </Button>
                          </TooltipTrigger>
                          <TooltipContent>
                            {isSpeaking 
                              ? "Click to stop speaking" 
                              : autoSpeak 
                                ? "Grok will read responses aloud" 
                                : "Enable Grok to speak responses"}
                          </TooltipContent>
                        </Tooltip>
                      )}
                      
                      {!voiceSupported && (
                        <span className="text-xs text-muted-foreground">
                          Voice input not supported in this browser
                        </span>
                      )}
                    </div>
                    
                    <div className="flex gap-2">
                      <Textarea
                        ref={inputRef}
                        value={input}
                        onChange={(e) => setInput(e.target.value)}
                        onKeyDown={handleKeyDown}
                        placeholder={isListening ? "Listening... speak now" : "Chat with Grok... (Ctrl+Enter to send)"}
                        className={cn(
                          "min-h-[60px] resize-none transition-all",
                          isListening && "border-destructive focus-visible:ring-destructive"
                        )}
                        disabled={isLoading}
                      />
                      <div className="flex flex-col gap-2">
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
                        
                        {/* Quick mic button */}
                        {voiceSupported && !isListening && (
                          <Tooltip>
                            <TooltipTrigger asChild>
                              <Button
                                variant="outline"
                                size="icon"
                                onClick={toggleVoice}
                                className="shrink-0"
                              >
                                <Mic className="w-4 h-4" />
                              </Button>
                            </TooltipTrigger>
                            <TooltipContent side="left">
                              Voice input
                            </TooltipContent>
                          </Tooltip>
                        )}
                      </div>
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
