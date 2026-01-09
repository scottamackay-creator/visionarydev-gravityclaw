import { useState, useRef, useEffect } from "react";
import { Send, Bot, User, Sparkles, Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { ScrollArea } from "@/components/ui/scroll-area";

interface Message {
  role: "user" | "assistant";
  content: string;
}

interface AIAssistantProps {
  onGenerateComponents: (components: Array<{ type: string; content: string }>) => void;
}

const quickActions = [
  { label: "Add hero section", prompt: "Add a hero section with a headline and call-to-action button" },
  { label: "Create form", prompt: "Create a contact form with name, email, and message fields" },
  { label: "Add features grid", prompt: "Add a 3-column features grid with icons" },
];

export function AIAssistant({ onGenerateComponents }: AIAssistantProps) {
  const [messages, setMessages] = useState<Message[]>([
    {
      role: "assistant",
      content: "Hi! I can help you build your page. Describe what you want to add, and I'll create the components for you.",
    },
  ]);
  const [input, setInput] = useState("");
  const [isTyping, setIsTyping] = useState(false);
  const messagesEndRef = useRef<HTMLDivElement>(null);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  };

  useEffect(() => {
    scrollToBottom();
  }, [messages]);

  const simulateAIResponse = (prompt: string): { response: string; components: Array<{ type: string; content: string }> } => {
    const lowerPrompt = prompt.toLowerCase();
    
    if (lowerPrompt.includes("hero") || lowerPrompt.includes("headline")) {
      return {
        response: "I've added a hero section with a compelling headline and a call-to-action button. Feel free to customize the text!",
        components: [
          { type: "heading", content: "Welcome to Our Platform" },
          { type: "paragraph", content: "Build amazing things with our powerful tools and intuitive interface." },
          { type: "button", content: "Get Started" },
        ],
      };
    }
    
    if (lowerPrompt.includes("form") || lowerPrompt.includes("contact")) {
      return {
        response: "I've created a contact form with the essential fields. You can add more fields as needed.",
        components: [
          { type: "heading", content: "Contact Us" },
          { type: "input", content: "Your Name" },
          { type: "input", content: "Your Email" },
          { type: "button", content: "Send Message" },
        ],
      };
    }
    
    if (lowerPrompt.includes("feature") || lowerPrompt.includes("grid")) {
      return {
        response: "I've added a features section. Each card can be customized with your own icons and descriptions.",
        components: [
          { type: "heading", content: "Why Choose Us" },
          { type: "paragraph", content: "Feature 1: Lightning fast performance" },
          { type: "paragraph", content: "Feature 2: Beautiful design out of the box" },
          { type: "paragraph", content: "Feature 3: Seamless integrations" },
        ],
      };
    }

    return {
      response: "I've added some basic elements based on your request. Feel free to modify them!",
      components: [
        { type: "heading", content: "New Section" },
        { type: "paragraph", content: prompt },
      ],
    };
  };

  const handleSend = async (message: string) => {
    if (!message.trim()) return;

    const userMessage: Message = { role: "user", content: message };
    setMessages((prev) => [...prev, userMessage]);
    setInput("");
    setIsTyping(true);

    // Simulate AI processing
    await new Promise((resolve) => setTimeout(resolve, 1200));

    const { response, components } = simulateAIResponse(message);
    
    const assistantMessage: Message = { role: "assistant", content: response };
    setMessages((prev) => [...prev, assistantMessage]);
    setIsTyping(false);

    // Generate components
    onGenerateComponents(components);
  };

  return (
    <div className="h-full flex flex-col">
      <div className="p-4 border-b border-border flex items-center gap-2">
        <Bot className="w-5 h-5 text-primary" />
        <span className="font-semibold text-sm text-foreground">AI Assistant</span>
        <Sparkles className="w-4 h-4 text-secondary ml-auto" />
      </div>

      <ScrollArea className="flex-1">
        <div className="p-4 space-y-4">
          {messages.map((msg, i) => (
            <div
              key={i}
              className={`flex gap-2 ${msg.role === "user" ? "justify-end" : ""}`}
            >
              {msg.role === "assistant" && (
                <div className="w-7 h-7 rounded-full bg-primary/10 flex items-center justify-center flex-shrink-0">
                  <Bot className="w-3.5 h-3.5 text-primary" />
                </div>
              )}
              <div
                className={`max-w-[85%] rounded-lg px-3 py-2 text-sm ${
                  msg.role === "user"
                    ? "bg-primary text-primary-foreground"
                    : "bg-muted text-foreground"
                }`}
              >
                {msg.content}
              </div>
              {msg.role === "user" && (
                <div className="w-7 h-7 rounded-full bg-secondary/10 flex items-center justify-center flex-shrink-0">
                  <User className="w-3.5 h-3.5 text-secondary" />
                </div>
              )}
            </div>
          ))}
          {isTyping && (
            <div className="flex gap-2">
              <div className="w-7 h-7 rounded-full bg-primary/10 flex items-center justify-center">
                <Loader2 className="w-3.5 h-3.5 text-primary animate-spin" />
              </div>
              <div className="bg-muted rounded-lg px-3 py-2">
                <p className="text-sm text-muted-foreground">Thinking...</p>
              </div>
            </div>
          )}
          <div ref={messagesEndRef} />
        </div>
      </ScrollArea>

      {/* Quick actions */}
      <div className="p-2 border-t border-border">
        <div className="flex flex-wrap gap-1">
          {quickActions.map((action) => (
            <Button
              key={action.label}
              variant="outline"
              size="sm"
              className="text-xs h-7"
              onClick={() => handleSend(action.prompt)}
            >
              {action.label}
            </Button>
          ))}
        </div>
      </div>

      {/* Input */}
      <div className="p-3 border-t border-border">
        <form
          onSubmit={(e) => {
            e.preventDefault();
            handleSend(input);
          }}
          className="flex gap-2"
        >
          <Input
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder="Describe what to add..."
            className="flex-1 h-9 text-sm"
          />
          <Button type="submit" size="icon" className="h-9 w-9">
            <Send className="w-4 h-4" />
          </Button>
        </form>
      </div>
    </div>
  );
}
