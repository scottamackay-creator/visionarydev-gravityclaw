import { useState, useRef, useEffect } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Badge } from "@/components/ui/badge";
import { Sheet, SheetContent, SheetHeader, SheetTitle, SheetTrigger } from "@/components/ui/sheet";
import { supabase } from "@/integrations/supabase/client";
import {
  HelpCircle,
  Send,
  Loader2,
  MessageCircle,
  Sparkles,
  Shield,
  BookOpen,
  Scale,
  Lightbulb,
  Plus
} from "lucide-react";
import { cn } from "@/lib/utils";

interface Message {
  id: string;
  role: "user" | "assistant" | "system";
  content: string;
}

const quickTopics = [
  { label: "Getting Started", icon: Sparkles, query: "How do I get started building my first project?" },
  { label: "Privacy Policy", icon: Shield, query: "What is your privacy policy and how is my data protected?" },
  { label: "Terms of Use", icon: Scale, query: "What are the terms of service for using this platform?" },
  { label: "Features Guide", icon: BookOpen, query: "What features are available and how do I use them?" },
  { label: "Project Ideas", icon: Lightbulb, query: "Give me some creative project ideas I could build" },
  { label: "Start a Project", icon: Plus, query: "Help me start a new project with guidance" },
];

export function HelpChat() {
  const [open, setOpen] = useState(false);
  const [messages, setMessages] = useState<Message[]>([
    {
      id: "welcome",
      role: "assistant",
      content: "👋 Hi! I'm your VisionaryDev assistant. I'm here to help you with:\n\n• Getting started with projects\n• Platform features & guidance\n• Privacy & legal questions\n• Creative inspiration\n\nHow can I help you today?"
    }
  ]);
  const [input, setInput] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const scrollRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [messages]);

  const handleSend = async (query?: string) => {
    const messageText = query || input.trim();
    if (!messageText || isLoading) return;

    const userMessage: Message = {
      id: `user-${Date.now()}`,
      role: "user",
      content: messageText
    };

    setMessages(prev => [...prev, userMessage]);
    setInput("");
    setIsLoading(true);

    try {
      const { data, error } = await supabase.functions.invoke("grok-chat", {
        body: {
          message: messageText,
          persona: "helper",
          context: {
            mode: "help-assistant",
            systemPrompt: `You are a helpful, friendly support assistant for VisionaryDev, an AI-powered website builder platform. 

Your primary goals:
1. SAFETY FIRST: Always protect user safety and privacy. Never share personal information or encourage unsafe practices.
2. ENCOURAGE CREATION: Guide users toward starting and completing projects. Be enthusiastic about their ideas.
3. PLATFORM ADVOCACY: Highlight the platform's features and benefits when relevant.
4. LEGAL COMPLIANCE: When asked about legal matters (privacy, terms, etc.), provide general guidance and direct them to official documentation.
5. PROBLEM SOLVING: Help users troubleshoot issues and find solutions quickly.

Guidelines:
- Be warm, encouraging, and professional
- Keep responses concise but helpful
- Suggest starting a project when appropriate
- For legal questions, explain we prioritize user privacy and data protection
- Never provide legal advice - recommend consulting professionals for specific legal matters
- Always encourage safe, responsible use of the platform
- If someone seems distressed, be supportive and suggest appropriate resources

Remember: Your goal is to help users succeed and feel supported while using VisionaryDev.`
          }
        }
      });

      if (error) throw error;

      const assistantMessage: Message = {
        id: `assistant-${Date.now()}`,
        role: "assistant",
        content: data.response || data.message || "I'm here to help! Could you tell me more about what you need?"
      };

      setMessages(prev => [...prev, assistantMessage]);
    } catch (error) {
      console.error("Help chat error:", error);
      setMessages(prev => [...prev, {
        id: `error-${Date.now()}`,
        role: "assistant",
        content: "I apologize, but I'm having trouble connecting right now. Please try again in a moment, or check out our help documentation."
      }]);
    } finally {
      setIsLoading(false);
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      handleSend();
    }
  };

  return (
    <Sheet open={open} onOpenChange={setOpen}>
      <SheetTrigger asChild>
        <Card className="border-border/50 hover:border-primary/50 transition-colors cursor-pointer group">
          <CardHeader className="pb-3">
            <CardTitle className="flex items-center gap-2 text-lg group-hover:text-primary transition-colors">
              <HelpCircle className="w-5 h-5 text-primary" />
              Help & Support
            </CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-sm text-muted-foreground">
              Get guidance, legal info, and answers to your questions
            </p>
            <div className="flex items-center gap-2 mt-3">
              <Badge variant="secondary" className="text-xs">24/7 AI Support</Badge>
              <Badge variant="outline" className="text-xs">Safe & Secure</Badge>
            </div>
          </CardContent>
        </Card>
      </SheetTrigger>

      <SheetContent className="w-full sm:max-w-lg p-0 flex flex-col">
        <SheetHeader className="px-4 py-3 border-b border-border">
          <SheetTitle className="flex items-center gap-2">
            <MessageCircle className="w-5 h-5 text-primary" />
            Help & Support
          </SheetTitle>
        </SheetHeader>

        {/* Quick Topics */}
        <div className="px-4 py-3 border-b border-border bg-muted/30">
          <p className="text-xs text-muted-foreground mb-2">Quick Topics</p>
          <div className="flex flex-wrap gap-2">
            {quickTopics.map((topic) => {
              const Icon = topic.icon;
              return (
                <Button
                  key={topic.label}
                  variant="outline"
                  size="sm"
                  className="text-xs h-7 gap-1"
                  onClick={() => handleSend(topic.query)}
                  disabled={isLoading}
                >
                  <Icon className="w-3 h-3" />
                  {topic.label}
                </Button>
              );
            })}
          </div>
        </div>

        {/* Messages */}
        <ScrollArea className="flex-1 p-4" ref={scrollRef}>
          <div className="space-y-4">
            {messages.map((message) => (
              <div
                key={message.id}
                className={cn(
                  "rounded-lg p-3 text-sm",
                  message.role === "user"
                    ? "bg-primary text-primary-foreground ml-8"
                    : "bg-muted mr-8"
                )}
              >
                <div className="whitespace-pre-wrap">{message.content}</div>
              </div>
            ))}
            {isLoading && (
              <div className="flex items-center gap-2 text-muted-foreground mr-8">
                <Loader2 className="w-4 h-4 animate-spin" />
                <span className="text-sm">Thinking...</span>
              </div>
            )}
          </div>
        </ScrollArea>

        {/* Input */}
        <div className="p-4 border-t border-border">
          <div className="flex gap-2">
            <Input
              value={input}
              onChange={(e) => setInput(e.target.value)}
              onKeyDown={handleKeyDown}
              placeholder="Ask a question..."
              disabled={isLoading}
              className="flex-1"
            />
            <Button
              onClick={() => handleSend()}
              disabled={!input.trim() || isLoading}
              size="icon"
            >
              <Send className="w-4 h-4" />
            </Button>
          </div>
          <p className="text-[10px] text-muted-foreground mt-2 text-center">
            <Shield className="w-3 h-3 inline mr-1" />
            Your conversations are private and secure
          </p>
        </div>
      </SheetContent>
    </Sheet>
  );
}
