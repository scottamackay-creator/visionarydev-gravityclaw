import { useState, useRef, useEffect, useCallback } from 'react';
import { Send, Loader2, Sparkles, AlertTriangle, FileCode, Undo2, Zap } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Badge } from '@/components/ui/badge';
import { cn } from '@/lib/utils';
import { SiteComponent } from '@/hooks/useSiteComponents';
import { supabase } from '@/integrations/supabase/client';
import { toast } from 'sonner';
import { AdminCommandSuggestions } from './AdminCommandSuggestions';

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
  const [lastChange, setLastChange] = useState<{ before: string; after: string } | null>(null);
  const scrollRef = useRef<HTMLDivElement>(null);
  
  // Command autocomplete state
  const [showCommands, setShowCommands] = useState(false);
  const [selectedCommandIndex, setSelectedCommandIndex] = useState(0);
  
  // Show command suggestions when typing /
  useEffect(() => {
    if (input.startsWith('/') && input.match(/^\/\w*$/)) {
      setShowCommands(true);
    } else {
      setShowCommands(false);
    }
  }, [input]);
  
  const handleCommandSelect = useCallback((command: string) => {
    setInput(command);
    setShowCommands(false);
  }, []);
  
  const handleSelectedIndexChange = useCallback((index: number) => {
    setSelectedCommandIndex(index);
  }, []);
  // Reset messages when component changes
  useEffect(() => {
    if (selectedComponent) {
      setMessages([
        {
          id: 'system-1',
          role: 'system',
          content: `🚀 **Grok Ultra** activated for: **${selectedComponent.component_name}**\n\nPath: \`${selectedComponent.component_path}\`\n\n${selectedComponent.is_critical ? '⚠️ This is a critical component. Changes will require extra validation.' : ''}\n\nTry commands like \`/fix\`, \`/improve\`, \`/a11y\`, or describe changes naturally.`,
        },
      ]);
    } else {
      setMessages([]);
    }
  }, [selectedComponent]);

  // Auto-detect "bad" keywords for quick revert
  useEffect(() => {
    const lastUserMessage = messages.filter(m => m.role === 'user').pop();
    const badKeywords = ['bad', 'undo', 'revert', 'wrong', 'broken', 'mistake'];
    
    if (lastUserMessage && badKeywords.some(kw => lastUserMessage.content.toLowerCase().includes(kw))) {
      if (lastChange?.before) {
        handleQuickRevert();
      }
    }
  }, [messages]);

  const handleQuickRevert = () => {
    if (lastChange?.before && selectedComponent) {
      onCodeChange(lastChange.before, 'Quick revert', 'User indicated issue with last change');
      toast.success("Reverted to previous version");
      setLastChange(null);
      setMessages(prev => [...prev, {
        id: `system-revert-${Date.now()}`,
        role: 'system',
        content: '↩️ **Auto-reverted** last change based on your feedback.',
      }]);
    }
  };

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
      // Call grok-chat with ULTRA mode
      const { data, error } = await supabase.functions.invoke('grok-chat', {
        body: {
          message: input,
          persona: 'ultra', // Use Ultra mode by default
          context: {
            componentPath: selectedComponent.component_path,
            componentName: selectedComponent.component_name,
            componentType: selectedComponent.component_type,
            isCritical: selectedComponent.is_critical,
            currentCode: componentCode,
            mode: 'control-room',
          },
          searchSolutions: true, // Always search solution knowledge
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
        // Store for potential revert
        setLastChange({ before: componentCode, after: data.codeChanges.after });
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
    // Handle command navigation
    if (showCommands) {
      if (e.key === 'ArrowDown') {
        e.preventDefault();
        setSelectedCommandIndex(prev => prev + 1);
        return;
      }
      if (e.key === 'ArrowUp') {
        e.preventDefault();
        setSelectedCommandIndex(prev => Math.max(0, prev - 1));
        return;
      }
      if (e.key === 'Escape') {
        e.preventDefault();
        setShowCommands(false);
        return;
      }
      if (e.key === 'Tab' || (e.key === 'Enter' && !e.shiftKey)) {
        // Tab or Enter selects the command
        e.preventDefault();
        // The selection will be handled by the component
        return;
      }
    }
    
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
      <div className="p-3 border-b border-border flex items-center justify-between">
        <div className="flex items-center gap-2">
          <Zap className="h-4 w-4 text-primary" />
          <span className="font-medium">Grok Ultra</span>
          <Badge variant="secondary" className="text-xs">
            Control Room
          </Badge>
          {selectedComponent.is_critical && (
            <Badge variant="outline" className="text-amber-500 border-amber-500">
              <AlertTriangle className="h-3 w-3 mr-1" />
              Critical
            </Badge>
          )}
        </div>
        {lastChange && (
          <Button
            variant="ghost"
            size="sm"
            onClick={handleQuickRevert}
            className="text-muted-foreground hover:text-foreground"
          >
            <Undo2 className="h-3 w-3 mr-1" />
            Undo
          </Button>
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
      <div className="p-3 border-t border-border relative">
        {/* Command Autocomplete */}
        <AdminCommandSuggestions
          input={input}
          onSelect={handleCommandSelect}
          visible={showCommands}
          selectedIndex={selectedCommandIndex}
          onSelectedIndexChange={handleSelectedIndexChange}
        />
        
        <div className="flex gap-2">
          <Textarea
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={handleKeyDown}
            placeholder="Type / for commands or describe changes..."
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
