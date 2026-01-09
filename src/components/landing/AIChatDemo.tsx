import { useState, useRef, useEffect } from "react";
import { Send, Bot, User, Sparkles, Code, Eye } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";

interface Message {
  role: "user" | "assistant";
  content: string;
}

const examplePrompts = [
  "Build a simple todo app",
  "Create a contact form",
  "Add a dark mode toggle",
];

const simulatedResponses: Record<string, string> = {
  "Build a simple todo app":
    "I'll create a todo app with add, complete, and delete functionality. Here's the implementation with React hooks and Tailwind styling...",
  "Create a contact form":
    "I'll build a contact form with name, email, and message fields, including validation and a submit handler...",
  "Add a dark mode toggle":
    "I'll add a dark mode toggle using a theme context. The toggle will persist user preferences to localStorage...",
};

const codePreview = `// Generated Todo Component
const TodoApp = () => {
  const [todos, setTodos] = useState([]);
  const [input, setInput] = useState("");

  const addTodo = () => {
    if (input.trim()) {
      setTodos([...todos, { 
        id: Date.now(), 
        text: input, 
        done: false 
      }]);
      setInput("");
    }
  };

  return (
    <div className="p-4 max-w-md mx-auto">
      <h1>My Todos</h1>
      {/* ... */}
    </div>
  );
};`;

export const AIChatDemo = () => {
  const [messages, setMessages] = useState<Message[]>([
    {
      role: "assistant",
      content: "Hi! I'm your AI assistant. Tell me what you'd like to build, and I'll help you create it. Try one of the example prompts below!",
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

  const handleSend = async (message: string) => {
    if (!message.trim()) return;

    const userMessage: Message = { role: "user", content: message };
    setMessages((prev) => [...prev, userMessage]);
    setInput("");
    setIsTyping(true);

    // Simulate AI response
    await new Promise((resolve) => setTimeout(resolve, 1500));

    const responseText =
      simulatedResponses[message] ||
      "I understand! I'll help you build that. Let me analyze your request and generate the code...";

    const assistantMessage: Message = { role: "assistant", content: responseText };
    setMessages((prev) => [...prev, assistantMessage]);
    setIsTyping(false);
  };

  return (
    <section className="py-24 bg-background relative overflow-hidden">
      {/* Background decoration */}
      <div className="absolute inset-0">
        <div className="absolute top-1/4 left-0 w-72 h-72 bg-primary/5 rounded-full blur-3xl" />
        <div className="absolute bottom-1/4 right-0 w-72 h-72 bg-secondary/5 rounded-full blur-3xl" />
      </div>

      <div className="container mx-auto px-4 relative z-10">
        <div className="text-center mb-12">
          <h2 className="text-4xl md:text-5xl font-bold text-foreground mb-4">
            Experience <span className="text-gradient">AI-Powered</span> Building
          </h2>
          <p className="text-lg text-muted-foreground max-w-2xl mx-auto">
            Just describe what you want to create. Our AI understands natural language and generates production-ready code.
          </p>
        </div>

        <div className="max-w-5xl mx-auto">
          <div className="grid lg:grid-cols-2 gap-6">
            {/* Chat Panel */}
            <div className="bg-card rounded-xl border border-border/50 overflow-hidden flex flex-col h-[500px]">
              <div className="p-4 border-b border-border/50 flex items-center gap-2">
                <Bot className="w-5 h-5 text-primary" />
                <span className="font-medium text-foreground">AI Assistant</span>
                <Sparkles className="w-4 h-4 text-secondary ml-auto" />
              </div>

              {/* Messages */}
              <div className="flex-1 overflow-y-auto p-4 space-y-4">
                {messages.map((msg, i) => (
                  <div
                    key={i}
                    className={`flex gap-3 ${msg.role === "user" ? "justify-end" : ""}`}
                  >
                    {msg.role === "assistant" && (
                      <div className="w-8 h-8 rounded-full bg-primary/10 flex items-center justify-center flex-shrink-0">
                        <Bot className="w-4 h-4 text-primary" />
                      </div>
                    )}
                    <div
                      className={`max-w-[80%] rounded-xl px-4 py-2 ${
                        msg.role === "user"
                          ? "bg-primary text-primary-foreground"
                          : "bg-muted text-foreground"
                      }`}
                    >
                      <p className="text-sm">{msg.content}</p>
                    </div>
                    {msg.role === "user" && (
                      <div className="w-8 h-8 rounded-full bg-secondary/10 flex items-center justify-center flex-shrink-0">
                        <User className="w-4 h-4 text-secondary" />
                      </div>
                    )}
                  </div>
                ))}
                {isTyping && (
                  <div className="flex gap-3">
                    <div className="w-8 h-8 rounded-full bg-primary/10 flex items-center justify-center">
                      <Bot className="w-4 h-4 text-primary" />
                    </div>
                    <div className="bg-muted rounded-xl px-4 py-2">
                      <div className="flex gap-1">
                        <span className="w-2 h-2 bg-muted-foreground/50 rounded-full animate-bounce" />
                        <span className="w-2 h-2 bg-muted-foreground/50 rounded-full animate-bounce [animation-delay:150ms]" />
                        <span className="w-2 h-2 bg-muted-foreground/50 rounded-full animate-bounce [animation-delay:300ms]" />
                      </div>
                    </div>
                  </div>
                )}
                <div ref={messagesEndRef} />
              </div>

              {/* Example prompts */}
              <div className="p-3 border-t border-border/50 flex gap-2 overflow-x-auto">
                {examplePrompts.map((prompt) => (
                  <Button
                    key={prompt}
                    variant="outline"
                    size="sm"
                    className="whitespace-nowrap text-xs border-border hover:border-primary hover:text-primary"
                    onClick={() => handleSend(prompt)}
                  >
                    {prompt}
                  </Button>
                ))}
              </div>

              {/* Input */}
              <div className="p-3 border-t border-border/50">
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
                    placeholder="Describe what you want to build..."
                    className="flex-1 bg-background border-border focus-visible:ring-primary"
                  />
                  <Button type="submit" size="icon" className="bg-primary hover:bg-primary/90">
                    <Send className="w-4 h-4" />
                  </Button>
                </form>
              </div>
            </div>

            {/* Preview Panel */}
            <div className="bg-card rounded-xl border border-border/50 overflow-hidden flex flex-col h-[500px]">
              <Tabs defaultValue="code" className="flex flex-col h-full">
                <div className="p-4 border-b border-border/50">
                  <TabsList className="bg-muted/50">
                    <TabsTrigger value="code" className="gap-2 data-[state=active]:bg-background">
                      <Code className="w-4 h-4" /> Code
                    </TabsTrigger>
                    <TabsTrigger value="preview" className="gap-2 data-[state=active]:bg-background">
                      <Eye className="w-4 h-4" /> Preview
                    </TabsTrigger>
                  </TabsList>
                </div>

                <TabsContent value="code" className="flex-1 m-0 overflow-auto">
                  <pre className="p-4 text-sm text-muted-foreground font-mono leading-relaxed">
                    <code>{codePreview}</code>
                  </pre>
                </TabsContent>

                <TabsContent value="preview" className="flex-1 m-0 p-4">
                  <div className="h-full bg-background rounded-lg border border-border/50 flex items-center justify-center">
                    <div className="text-center p-6">
                      <div className="w-16 h-16 rounded-full bg-secondary/10 flex items-center justify-center mx-auto mb-4">
                        <Eye className="w-8 h-8 text-secondary" />
                      </div>
                      <p className="text-muted-foreground text-sm">
                        Live preview will appear here as you build
                      </p>
                    </div>
                  </div>
                </TabsContent>
              </Tabs>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
};
