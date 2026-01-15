import { useState, useEffect } from "react";
import { useAutoScroll } from "@/hooks/useAutoScroll";
import { useDashboardChat } from "@/hooks/useDashboardChat";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent } from "@/components/ui/card";
import { ScrollArea } from "@/components/ui/scroll-area";
import { 
  Send, 
  Loader2, 
  Bot, 
  User, 
  Rocket,
  Square,
  MessageCircle,
  Sparkles
} from "lucide-react";
import { cn } from "@/lib/utils";
import { StartProjectModal } from "./StartProjectModal";

export function DashboardChat() {
  const {
    messages,
    isLoading,
    isStreaming,
    projectIntent,
    suggestedTitle,
    sendMessage,
    startProject,
    stopStreaming,
    setSuggestedTitle,
  } = useDashboardChat();

  const [input, setInput] = useState("");
  const [showProjectModal, setShowProjectModal] = useState(false);

  // Unified auto-scroll
  const { scrollRef, scrollToBottom } = useAutoScroll({
    behavior: 'auto',
    isStreaming,
  });

  // Auto-scroll when messages change
  useEffect(() => {
    scrollToBottom();
  }, [messages, scrollToBottom]);

  const handleSend = async () => {
    if (!input.trim() || isLoading) return;
    const message = input;
    setInput("");
    await sendMessage(message);
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      handleSend();
    }
  };

  const handleStartProject = () => {
    setShowProjectModal(true);
  };

  const handleConfirmProject = async (title: string) => {
    setShowProjectModal(false);
    await startProject(title);
  };

  return (
    <>
      <Card className="border-border/50 h-[400px] flex flex-col">
        <CardContent className="p-0 flex-1 flex flex-col overflow-hidden">
          {/* Header */}
          <div className="p-4 border-b border-border/50 flex items-center gap-2">
            <div className="w-8 h-8 rounded-full bg-gradient-to-br from-primary to-secondary flex items-center justify-center">
              <Bot className="w-4 h-4 text-primary-foreground" />
            </div>
            <div>
              <h3 className="font-semibold text-sm">AI Assistant</h3>
              <p className="text-xs text-muted-foreground">Ask questions or describe what you want to build</p>
            </div>
          </div>

          {/* Messages */}
          <ScrollArea className="flex-1 p-4" ref={scrollRef}>
            {messages.length === 0 ? (
              <div className="flex flex-col items-center justify-center h-full text-center py-8">
                <MessageCircle className="w-12 h-12 text-muted-foreground/30 mb-3" />
                <p className="text-muted-foreground text-sm">
                  Hi! I can help with questions about VisionaryDev.Pro
                </p>
                <p className="text-muted-foreground/70 text-xs mt-1">
                  Or describe what you want to build to get started
                </p>
              </div>
            ) : (
              <div className="space-y-4">
                {messages.map((message) => (
                  <div
                    key={message.id}
                    className={cn(
                      "flex gap-3",
                      message.role === "user" ? "justify-end" : "justify-start"
                    )}
                  >
                    {message.role === "assistant" && (
                      <div className="w-6 h-6 rounded-full bg-gradient-to-br from-primary to-secondary flex items-center justify-center shrink-0">
                        <Bot className="w-3 h-3 text-primary-foreground" />
                      </div>
                    )}
                    <div
                      className={cn(
                        "rounded-lg px-3 py-2 max-w-[80%] text-sm",
                        message.role === "user"
                          ? "bg-primary text-primary-foreground"
                          : "bg-muted"
                      )}
                    >
                      {message.content || (
                        <span className="flex items-center gap-2">
                          <Loader2 className="w-3 h-3 animate-spin" />
                          Thinking...
                        </span>
                      )}
                    </div>
                    {message.role === "user" && (
                      <div className="w-6 h-6 rounded-full bg-secondary flex items-center justify-center shrink-0">
                        <User className="w-3 h-3 text-secondary-foreground" />
                      </div>
                    )}
                  </div>
                ))}

                {/* Project Intent CTA */}
                {projectIntent && !isStreaming && messages.length > 0 && (
                  <div className="flex justify-center pt-2">
                    <Button 
                      onClick={handleStartProject}
                      className="gap-2 bg-gradient-to-r from-primary to-secondary"
                    >
                      <Rocket className="w-4 h-4" />
                      Start Building This Project
                    </Button>
                  </div>
                )}
              </div>
            )}
          </ScrollArea>

          {/* Input */}
          <div className="p-4 border-t border-border/50">
            <div className="flex gap-2">
              <Input
                value={input}
                onChange={(e) => setInput(e.target.value)}
                onKeyDown={handleKeyDown}
                placeholder="Ask a question or describe what you want to build..."
                disabled={isLoading}
                className="flex-1"
              />
              {isStreaming ? (
                <Button 
                  variant="outline" 
                  size="icon" 
                  onClick={stopStreaming}
                  className="shrink-0"
                >
                  <Square className="w-4 h-4" />
                </Button>
              ) : (
                <Button 
                  onClick={handleSend} 
                  disabled={isLoading || !input.trim()}
                  size="icon"
                  className="shrink-0 bg-gradient-to-r from-primary to-secondary"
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
        </CardContent>
      </Card>

      <StartProjectModal
        open={showProjectModal}
        onOpenChange={setShowProjectModal}
        suggestedTitle={suggestedTitle}
        onConfirm={handleConfirmProject}
        onTitleChange={setSuggestedTitle}
      />
    </>
  );
}
