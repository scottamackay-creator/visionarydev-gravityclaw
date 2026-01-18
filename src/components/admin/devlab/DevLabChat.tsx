import { useState, useEffect, useRef } from "react";
import { useAutoScroll } from "@/hooks/useAutoScroll";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Badge } from "@/components/ui/badge";
import {
  Send,
  Loader2,
  Sparkles,
  Code,
  Image,
  Globe,
  Zap,
  Copy,
  Check,
  Bot,
  User,
  RotateCcw,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { useGrokChat } from "@/hooks/useGrokChat";
import { motion, AnimatePresence } from "framer-motion";
import { ChatModeToggle, type ChatMode } from "@/components/chat/ChatModeToggle";
import { GrokRewindPanel } from "@/components/chat/GrokRewindPanel";
import { GrokThinkingIndicator } from "@/components/chat/GrokThinkingIndicator";
import { ModeSpecificActions } from "@/components/chat/ModeSpecificActions";
import { useChatModeShortcuts } from "@/hooks/useChatModeShortcuts";
import { useGrokThinking } from "@/hooks/useGrokThinking";
import { useSkillLevel } from "@/hooks/useSkillLevel";

interface DevLabChatProps {
  onCodeGenerated?: (code: { html: string; css: string; js: string }) => void;
  projectContext?: string;
  projectId?: string;
}

const QUICK_COMMANDS = [
  { icon: Globe, label: "Build landing page", command: "/build landing page" },
  { icon: Code, label: "Add component", command: "/component hero section" },
  { icon: Image, label: "Generate image", command: "/img " },
  { icon: Zap, label: "Clone site", command: "/godclone " },
];

export function DevLabChat({ onCodeGenerated, projectContext, projectId }: DevLabChatProps) {
  const [input, setInput] = useState("");
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [chatMode, setChatMode] = useState<ChatMode>("create");
  const [showRewindPanel, setShowRewindPanel] = useState(false);
  const textareaRef = useRef<HTMLTextAreaElement>(null);

  const {
    messages,
    isLoading,
    isStreaming,
    sendMessage,
    stopStreaming,
  } = useGrokChat({
    onError: (error) => console.error("Chat error:", error),
  });

  // Thinking indicator
  const thinking = useGrokThinking();
  const { isBeginnerMode } = useSkillLevel();

  // Unified auto-scroll
  const { scrollRef, scrollToBottom } = useAutoScroll({
    behavior: 'auto',
    isStreaming,
  });

  // Mode keyboard shortcuts
  const { pulseToggle } = useChatModeShortcuts({
    mode: chatMode,
    onModeChange: setChatMode,
    onOpenRewind: () => setShowRewindPanel(true),
  });
  
  // Update thinking state based on loading/streaming
  useEffect(() => {
    if (isLoading && !isStreaming) {
      thinking.startPhase('analyzing');
    } else if (isStreaming) {
      thinking.startPhase('building');
    } else {
      thinking.complete();
    }
  }, [isLoading, isStreaming]);

  // Auto-scroll when messages change
  useEffect(() => {
    scrollToBottom();
  }, [messages, scrollToBottom]);

  // Extract code from message
  const extractCode = (content: string) => {
    const htmlMatch = content.match(/```html\n([\s\S]*?)```/);
    const cssMatch = content.match(/```css\n([\s\S]*?)```/);
    const jsMatch = content.match(/```(?:javascript|js)\n([\s\S]*?)```/);

    if (htmlMatch || cssMatch || jsMatch) {
      return {
        html: htmlMatch?.[1] || "",
        css: cssMatch?.[1] || "",
        js: jsMatch?.[1] || "",
      };
    }
    return null;
  };

  const handleSend = async () => {
    if (!input.trim() || isLoading) return;

    const message = projectContext
      ? `[Project Context: ${projectContext}]\n\n${input}`
      : input;

    setInput("");
    await sendMessage(message, "pro");

    // Check last message for code
    const lastMessage = messages[messages.length - 1];
    if (lastMessage?.role === "assistant") {
      const code = extractCode(lastMessage.content);
      if (code && onCodeGenerated) {
        onCodeGenerated(code);
      }
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      handleSend();
    }
  };

  const handleCopy = async (content: string, id: string) => {
    await navigator.clipboard.writeText(content);
    setCopiedId(id);
    setTimeout(() => setCopiedId(null), 2000);
  };

  const handleQuickCommand = (command: string) => {
    setInput(command);
    textareaRef.current?.focus();
  };

  const applyCode = (content: string) => {
    const code = extractCode(content);
    if (code && onCodeGenerated) {
      onCodeGenerated(code);
    }
  };

  return (
    <div className="flex flex-col h-full bg-card rounded-lg border">
      {/* Header */}
      <div className="flex items-center justify-between p-4 border-b">
        <div className="flex items-center gap-2">
          <div className="w-8 h-8 rounded-full bg-gradient-to-br from-primary to-primary/60 flex items-center justify-center">
            <Bot className="w-4 h-4 text-primary-foreground" />
          </div>
          <div>
            <h3 className="font-semibold text-sm">Gabriel DevLab</h3>
            <p className="text-xs text-muted-foreground">Godmode enabled</p>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <ChatModeToggle 
            mode={chatMode} 
            onModeChange={setChatMode}
            pulse={pulseToggle}
            showShortcutHint={false}
          />
          {projectId && (
            <Button
              variant="ghost"
              size="icon"
              className="h-7 w-7"
              onClick={() => setShowRewindPanel(true)}
              title="Smart Undo (Ctrl+Shift+R)"
            >
              <RotateCcw className="w-3.5 h-3.5" />
            </Button>
          )}
          <Badge variant="secondary" className="text-xs">
            <Sparkles className="w-3 h-3 mr-1" />
            Admin Power
          </Badge>
        </div>
      </div>

      {/* Mode-specific actions */}
      <ModeSpecificActions mode={chatMode} onActionSelect={(action) => setInput(action)} />

      {/* Quick Commands */}
      <div className="flex gap-2 p-3 border-b overflow-x-auto">
        {QUICK_COMMANDS.map((cmd) => (
          <Button
            key={cmd.label}
            variant="outline"
            size="sm"
            className="shrink-0 text-xs"
            onClick={() => handleQuickCommand(cmd.command)}
          >
            <cmd.icon className="w-3 h-3 mr-1" />
            {cmd.label}
          </Button>
        ))}
      </div>

      {/* Messages */}
      <ScrollArea className="flex-1 p-4" ref={scrollRef}>
        <div className="space-y-4">
          {messages.length === 0 && (
            <div className="text-center py-8 text-muted-foreground">
              <Sparkles className="w-12 h-12 mx-auto mb-4 opacity-50" />
              <p className="text-sm">Start building with Grok</p>
              <p className="text-xs mt-1">Full admin power unlocked</p>
            </div>
          )}

          <AnimatePresence mode="popLayout">
            {messages.map((msg) => {
              const hasCode = extractCode(msg.content);

              return (
                <motion.div
                  key={msg.id}
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -10 }}
                  className={cn(
                    "flex gap-3",
                    msg.role === "user" ? "justify-end" : "justify-start"
                  )}
                >
                  {msg.role === "assistant" && (
                    <div className="w-7 h-7 rounded-full bg-primary/10 flex items-center justify-center shrink-0">
                      <Bot className="w-4 h-4 text-primary" />
                    </div>
                  )}

                  <div
                    className={cn(
                      "max-w-[80%] rounded-lg p-3",
                      msg.role === "user"
                        ? "bg-primary text-primary-foreground"
                        : "bg-muted"
                    )}
                  >
                    <div className="text-sm whitespace-pre-wrap">{msg.content}</div>

                    {msg.role === "assistant" && hasCode && (
                      <div className="flex gap-2 mt-3 pt-3 border-t border-border/50">
                        <Button
                          size="sm"
                          variant="secondary"
                          className="text-xs"
                          onClick={() => applyCode(msg.content)}
                        >
                          <Zap className="w-3 h-3 mr-1" />
                          Apply Code
                        </Button>
                        <Button
                          size="sm"
                          variant="ghost"
                          className="text-xs"
                          onClick={() => handleCopy(msg.content, msg.id)}
                        >
                          {copiedId === msg.id ? (
                            <Check className="w-3 h-3" />
                          ) : (
                            <Copy className="w-3 h-3" />
                          )}
                        </Button>
                      </div>
                    )}
                  </div>

                  {msg.role === "user" && (
                    <div className="w-7 h-7 rounded-full bg-secondary flex items-center justify-center shrink-0">
                      <User className="w-4 h-4" />
                    </div>
                  )}
                </motion.div>
              );
            })}
          </AnimatePresence>

          {isLoading && thinking.isThinking && (
            <GrokThinkingIndicator 
              phase={thinking.phase}
              progress={thinking.progress}
              thoughts={thinking.thoughts}
              showThinking={isBeginnerMode}
            />
          )}
        </div>
      </ScrollArea>

      {/* Input */}
      <div className="p-4 border-t">
        <div className="flex gap-2">
          <Textarea
            ref={textareaRef}
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={handleKeyDown}
            placeholder="Describe what you want to build..."
            className="min-h-[60px] max-h-[120px] resize-none"
            disabled={isLoading}
          />
          <div className="flex flex-col gap-2">
            {isStreaming ? (
              <Button
                variant="destructive"
                size="icon"
                onClick={stopStreaming}
              >
                <span className="w-3 h-3 bg-white rounded-sm" />
              </Button>
            ) : (
              <Button
                size="icon"
                onClick={handleSend}
                disabled={!input.trim() || isLoading}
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
      </div>

      {/* Grok Rewind Panel */}
      {projectId && (
        <GrokRewindPanel
          open={showRewindPanel}
          onOpenChange={setShowRewindPanel}
          projectId={projectId}
        />
      )}
    </div>
  );
}
