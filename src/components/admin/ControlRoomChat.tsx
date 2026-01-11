import { useState, useRef, useEffect } from 'react';
import { Send, Loader2, Sparkles, AlertTriangle, FileCode } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Badge } from '@/components/ui/badge';
import { cn } from '@/lib/utils';
import { SiteComponent } from '@/hooks/useSiteComponents';
import { supabase } from '@/integrations/supabase/client';

interface Message {
  id: string;
  role: 'user' | 'assistant' | 'system';
  content: string;
  codeChanges?: {
    before: string;
    after: string;
    reasoning: string;
  };
}

interface ControlRoomChatProps {
  selectedComponent: SiteComponent | null;
  componentCode: string | null;
  onCodeChange: (code: string, prompt: string, reasoning: string) => void;
  isProcessing?: boolean;
}

export function ControlRoomChat({
  selectedComponent,
  componentCode,
  onCodeChange,
  isProcessing,
}: ControlRoomChatProps) {
  const [messages, setMessages] = useState<Message[]>([]);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const scrollRef = useRef<HTMLDivElement>(null);

  // Reset messages when component changes
  useEffect(() => {
    if (selectedComponent) {
      setMessages([
        {
          id: 'system-1',
          role: 'system',
          content: `Selected: **${selectedComponent.component_name}**\n\nPath: \`${selectedComponent.component_path}\`\n\n${selectedComponent.is_critical ? '⚠️ This is a critical component. Changes will require extra validation.' : ''}\n\nDescribe the changes you want to make.`,
        },
      ]);
    } else {
      setMessages([]);
    }
  }, [selectedComponent]);

  // Auto-scroll to bottom
  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [messages]);

  const handleSubmit = async () => {
    if (!input.trim() || !selectedComponent || !componentCode || loading) return;

    const userMessage: Message = {
      id: `user-${Date.now()}`,
      role: 'user',
      content: input,
    };

    setMessages((prev) => [...prev, userMessage]);
    setInput('');
    setLoading(true);

    try {
      // Call grok-chat with control room context
      const { data, error } = await supabase.functions.invoke('grok-chat', {
        body: {
          message: input,
          persona: 'control-room',
          context: {
            componentPath: selectedComponent.component_path,
            componentName: selectedComponent.component_name,
            componentType: selectedComponent.component_type,
            isCritical: selectedComponent.is_critical,
            currentCode: componentCode,
          },
        },
      });

      if (error) throw error;

      const assistantMessage: Message = {
        id: `assistant-${Date.now()}`,
        role: 'assistant',
        content: data.response || data.message,
      };

      // Check if response contains code changes
      if (data.codeChanges) {
        assistantMessage.codeChanges = data.codeChanges;
        onCodeChange(data.codeChanges.after, input, data.codeChanges.reasoning);
      }

      setMessages((prev) => [...prev, assistantMessage]);
    } catch (err) {
      setMessages((prev) => [
        ...prev,
        {
          id: `error-${Date.now()}`,
          role: 'assistant',
          content: `Error: ${err instanceof Error ? err.message : 'Failed to process request'}`,
        },
      ]);
    } finally {
      setLoading(false);
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSubmit();
    }
  };

  if (!selectedComponent) {
    return (
      <div className="h-full flex items-center justify-center text-muted-foreground">
        <div className="text-center space-y-2">
          <FileCode className="h-12 w-12 mx-auto opacity-50" />
          <p>Select a component to start</p>
        </div>
      </div>
    );
  }

  return (
    <div className="h-full flex flex-col">
      {/* Header */}
      <div className="p-3 border-b border-border flex items-center gap-2">
        <Sparkles className="h-4 w-4 text-primary" />
        <span className="font-medium">Grok Control Room</span>
        {selectedComponent.is_critical && (
          <Badge variant="outline" className="text-amber-500 border-amber-500">
            <AlertTriangle className="h-3 w-3 mr-1" />
            Critical
          </Badge>
        )}
      </div>

      {/* Messages */}
      <ScrollArea className="flex-1 p-4" ref={scrollRef}>
        <div className="space-y-4">
          {messages.map((message) => (
            <div
              key={message.id}
              className={cn(
                'rounded-lg p-3',
                message.role === 'user'
                  ? 'bg-primary/10 ml-8'
                  : message.role === 'system'
                  ? 'bg-muted/50 border border-border'
                  : 'bg-muted mr-8'
              )}
            >
              <div className="prose prose-sm dark:prose-invert max-w-none">
                {message.content.split('\n').map((line, i) => (
                  <p key={i} className="mb-1 last:mb-0">
                    {line.startsWith('**') && line.endsWith('**') ? (
                      <strong>{line.slice(2, -2)}</strong>
                    ) : line.startsWith('`') && line.endsWith('`') ? (
                      <code className="bg-muted px-1 rounded">{line.slice(1, -1)}</code>
                    ) : (
                      line
                    )}
                  </p>
                ))}
              </div>
              {message.codeChanges && (
                <div className="mt-3 pt-3 border-t border-border">
                  <Badge variant="secondary" className="mb-2">
                    Code changes proposed
                  </Badge>
                  <p className="text-xs text-muted-foreground">
                    {message.codeChanges.reasoning}
                  </p>
                </div>
              )}
            </div>
          ))}
          {loading && (
            <div className="flex items-center gap-2 text-muted-foreground">
              <Loader2 className="h-4 w-4 animate-spin" />
              <span className="text-sm">Analyzing changes...</span>
            </div>
          )}
        </div>
      </ScrollArea>

      {/* Input */}
      <div className="p-3 border-t border-border">
        <div className="flex gap-2">
          <Textarea
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={handleKeyDown}
            placeholder="Describe the changes you want to make..."
            className="min-h-[60px] resize-none"
            disabled={loading || isProcessing}
          />
          <Button
            onClick={handleSubmit}
            disabled={!input.trim() || loading || isProcessing}
            size="icon"
            className="h-auto"
          >
            {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : <Send className="h-4 w-4" />}
          </Button>
        </div>
      </div>
    </div>
  );
}
