import { useState, useEffect, useCallback } from 'react';
import { useAutoScroll } from '@/hooks/useAutoScroll';
import { Send, Loader2, Sparkles, AlertTriangle, FileCode, Undo2, Zap, RotateCcw } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Badge } from '@/components/ui/badge';
import { cn } from '@/lib/utils';
import { SiteComponent } from '@/hooks/useSiteComponents';
import { supabase } from '@/integrations/supabase/client';
import { toast } from 'sonner';
import { AdminCommandSuggestions } from './AdminCommandSuggestions';
import { ChatModeToggle, type ChatMode } from '@/components/chat/ChatModeToggle';
import { GrokRewindPanel } from '@/components/chat/GrokRewindPanel';
import { GrokThinkingIndicator } from '@/components/chat/GrokThinkingIndicator';
import { useChatModeShortcuts } from '@/hooks/useChatModeShortcuts';
import { useGrokThinking } from '@/hooks/useGrokThinking';
import { useSkillLevel } from '@/hooks/useSkillLevel';

interface ReviewModeData {
  analysis: {
    whatYouAskedFor: string;
    currentBehavior: string;
    risks: string[];
    safetyScore: 'high' | 'medium' | 'low';
  };
  originalOption: {
    description: string;
    code: string;
  };
  suggestedOption?: {
    description: string;
    code: string;
    whyBetter: string;
  };
}

interface Message {
  id: string;
  role: 'user' | 'assistant' | 'system';
  content: string;
  codeChanges?: {
    before: string;
    after: string;
    reasoning: string;
  };
  reviewMode?: ReviewModeData;
}

interface ControlRoomChatProps {
  selectedComponent: SiteComponent | null;
  componentCode: string | null;
  onCodeChange: (code: string, prompt: string, reasoning: string) => void;
  isProcessing?: boolean;
  projectId?: string;
}

export function ControlRoomChat({
  selectedComponent,
  componentCode,
  onCodeChange,
  isProcessing,
  projectId,
}: ControlRoomChatProps) {
  const [messages, setMessages] = useState<Message[]>([]);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [lastChange, setLastChange] = useState<{ before: string; after: string } | null>(null);
  const [pendingReview, setPendingReview] = useState<{ messageId: string; data: ReviewModeData } | null>(null);
  const [chatMode, setChatMode] = useState<ChatMode>("create");
  const [showRewindPanel, setShowRewindPanel] = useState(false);
  
  // Thinking indicator
  const thinking = useGrokThinking();
  const { isBeginnerMode } = useSkillLevel();

  // Unified auto-scroll
  const { scrollRef, scrollToBottom } = useAutoScroll({
    behavior: 'smooth',
  });
  
  // Command autocomplete state
  const [showCommands, setShowCommands] = useState(false);
  const [selectedCommandIndex, setSelectedCommandIndex] = useState(0);

  // Mode keyboard shortcuts
  const { pulseToggle } = useChatModeShortcuts({
    mode: chatMode,
    onModeChange: setChatMode,
    onOpenRewind: () => setShowRewindPanel(true),
  });
  
  // Update thinking state based on loading
  useEffect(() => {
    if (loading) {
      thinking.startPhase('analyzing');
    } else {
      thinking.complete();
    }
  }, [loading]);
  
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
          content: `🚀 **Grok Ultra** activated for: **${selectedComponent.component_name}**\n\nPath: \`${selectedComponent.component_path}\`\n\nTry commands like \`/fix\`, \`/improve\`, \`/a11y\`, or describe changes naturally.`,
        },
      ]);
      setPendingReview(null);
    } else {
      setMessages([]);
      setPendingReview(null);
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

  // Auto-scroll when messages change
  useEffect(() => {
    scrollToBottom();
  }, [messages, scrollToBottom]);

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
      // Call grok-chat with control-room persona
      const { data, error } = await supabase.functions.invoke('grok-chat', {
        body: {
          messages: [{ role: 'user', content: input }],
          persona: 'control-room',
          context: {
            componentPath: selectedComponent.component_path,
            componentName: selectedComponent.component_name,
            componentType: selectedComponent.component_type,
            isCritical: selectedComponent.is_critical,
            currentCode: componentCode,
            mode: 'control-room',
          },
          searchSolutions: true,
        },
      });

      if (error) throw error;

      // Parse the streamed response content
      let responseContent = '';
      let parsedData: {
        reviewMode?: boolean;
        response?: string;
        analysis?: ReviewModeData['analysis'];
        originalOption?: ReviewModeData['originalOption'];
        suggestedOption?: ReviewModeData['suggestedOption'];
        codeChanges?: { before: string; after: string; reasoning: string };
      } | null = null;

      // The response might be in data.response or data itself (from streaming)
      responseContent = data?.response || data?.message || '';

      // Try to extract JSON from the response content
      const jsonMatch = responseContent.match(/```json\s*([\s\S]*?)```/);
      if (jsonMatch) {
        try {
          parsedData = JSON.parse(jsonMatch[1]);
        } catch {
          // JSON parsing failed, use as plain text
        }
      }

      const assistantMessage: Message = {
        id: `assistant-${Date.now()}`,
        role: 'assistant',
        content: parsedData?.response || responseContent.replace(/```json[\s\S]*?```/g, '').trim() || 'Changes analyzed.',
      };

      // Check if response contains review mode for critical components
      if (parsedData?.reviewMode && parsedData.analysis && parsedData.originalOption) {
        const reviewData: ReviewModeData = {
          analysis: parsedData.analysis,
          originalOption: parsedData.originalOption,
          suggestedOption: parsedData.suggestedOption,
        };
        assistantMessage.reviewMode = reviewData;
        setPendingReview({ messageId: assistantMessage.id, data: reviewData });
      }
      // Check if response contains direct code changes
      else if (parsedData?.codeChanges) {
        assistantMessage.codeChanges = parsedData.codeChanges;
        setLastChange({ before: componentCode, after: parsedData.codeChanges.after });
        onCodeChange(parsedData.codeChanges.after, input, parsedData.codeChanges.reasoning);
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

  // Handle review mode choices
  const handleReviewChoice = (choice: 'original' | 'suggested') => {
    if (!pendingReview || !componentCode) return;
    
    const { data } = pendingReview;
    const codeToApply = choice === 'original' ? data.originalOption.code : data.suggestedOption?.code;
    const description = choice === 'original' ? data.originalOption.description : data.suggestedOption?.description;
    
    if (codeToApply) {
      setLastChange({ before: componentCode, after: codeToApply });
      onCodeChange(codeToApply, `Applied ${choice} version`, description || 'User selected option');
      toast.success(`Applied ${choice === 'original' ? 'your original' : "Grok's suggested"} changes`);
    }
    
    setPendingReview(null);
    
    // Add confirmation message
    setMessages(prev => [...prev, {
      id: `system-choice-${Date.now()}`,
      role: 'system',
      content: `✅ Applied **${choice === 'original' ? 'your original request' : "Grok's suggestion"}**`,
    }]);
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
              <RotateCcw className="h-3.5 w-3.5" />
            </Button>
          )}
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
              {/* Critical Component Review Mode UI */}
              {message.reviewMode && pendingReview?.messageId === message.id && (
                <div className="mt-4 pt-4 border-t border-border space-y-4">
                  <div className="flex items-center gap-2">
                    <Badge variant="outline" className="text-amber-500 border-amber-500">
                      🔍 Critical Review
                    </Badge>
                    <Badge 
                      variant="outline" 
                      className={cn(
                        message.reviewMode.analysis.safetyScore === 'high' ? 'text-destructive border-destructive' :
                        message.reviewMode.analysis.safetyScore === 'medium' ? 'text-amber-500 border-amber-500' :
                        'text-green-500 border-green-500'
                      )}
                    >
                      Risk: {message.reviewMode.analysis.safetyScore}
                    </Badge>
                  </div>
                  
                  <div className="space-y-2 text-sm">
                    <p><strong>What you asked for:</strong> {message.reviewMode.analysis.whatYouAskedFor}</p>
                    <p><strong>Current behavior:</strong> {message.reviewMode.analysis.currentBehavior}</p>
                    {message.reviewMode.analysis.risks.length > 0 && (
                      <div>
                        <strong>Potential risks:</strong>
                        <ul className="list-disc list-inside text-muted-foreground ml-2">
                          {message.reviewMode.analysis.risks.map((risk, i) => (
                            <li key={i}>{risk}</li>
                          ))}
                        </ul>
                      </div>
                    )}
                  </div>

                  {message.reviewMode.suggestedOption && (
                    <div className="p-3 rounded-lg bg-primary/5 border border-primary/20">
                      <p className="text-sm font-medium text-primary mb-1">Grok's Suggestion:</p>
                      <p className="text-xs text-muted-foreground">{message.reviewMode.suggestedOption.whyBetter}</p>
                    </div>
                  )}

                  <div className="flex gap-2">
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() => handleReviewChoice('original')}
                      className="flex-1"
                    >
                      Use My Original
                    </Button>
                    {message.reviewMode.suggestedOption && (
                      <Button
                        size="sm"
                        variant="default"
                        onClick={() => handleReviewChoice('suggested')}
                        className="flex-1"
                      >
                        Use Grok's Version
                      </Button>
                    )}
                  </div>
                </div>
              )}
            </div>
          ))}
          {loading && thinking.isThinking && (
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
