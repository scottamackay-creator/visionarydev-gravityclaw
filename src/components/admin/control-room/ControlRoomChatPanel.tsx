import { useEffect, useState, useCallback } from "react";
import { useAutoScroll } from "@/hooks/useAutoScroll";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";
import { 
  Send, 
  Loader2, 
  Sparkles, 
  AlertTriangle, 
  Undo2, 
  Plus,
} from "lucide-react";
import { SiteComponent } from "@/hooks/useSiteComponents";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";
import { AdminCommandSuggestions } from "../AdminCommandSuggestions";
import { GrokThinkingIndicator } from "@/components/chat/GrokThinkingIndicator";
import { useGrokThinking } from "@/hooks/useGrokThinking";
import { LiveCodePreview } from "@/components/chat/LiveCodePreview";
import { useStreamingCodePreview } from "@/hooks/useStreamingCodePreview";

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

interface ControlRoomChatPanelProps {
  selectedComponent: SiteComponent | null;
  componentCode: string | null;
  onCodeChange: (code: string, prompt: string, reasoning: string) => void;
  isProcessing?: boolean;
}

const QUICK_COMMANDS = ["/fix", "/improve", "/a11y", "/perf", "/refactor"];

export function ControlRoomChatPanel({
  selectedComponent,
  componentCode,
  onCodeChange,
  isProcessing,
}: ControlRoomChatPanelProps) {
  const [messages, setMessages] = useState<Message[]>([]);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [lastChange, setLastChange] = useState<{ before: string; after: string } | null>(null);
  const [pendingReview, setPendingReview] = useState<{ messageId: string; data: ReviewModeData } | null>(null);
  const [showCommands, setShowCommands] = useState(false);
  const [selectedCommandIndex, setSelectedCommandIndex] = useState(0);
  const [showCodePreview, setShowCodePreview] = useState(true);
  
  const thinking = useGrokThinking(true);
  const codePreview = useStreamingCodePreview();

  // Unified auto-scroll
  const { scrollRef, scrollToBottom } = useAutoScroll({
    behavior: 'smooth',
  });
  
  // Simulate progressive thinking phases during loading
  useEffect(() => {
    if (loading) {
      thinking.startPhase('reading', undefined, selectedComponent?.component_path);
      
      // Progress through phases
      const phaseTimers = [
        setTimeout(() => thinking.startPhase('analyzing'), 800),
        setTimeout(() => thinking.startPhase('planning'), 2000),
        setTimeout(() => thinking.startPhase('writing_js', undefined, selectedComponent?.component_path), 3500),
      ];
      
      return () => phaseTimers.forEach(clearTimeout);
    } else {
      thinking.complete();
      codePreview.complete();
    }
  }, [loading, selectedComponent?.component_path]);
  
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

  useEffect(() => {
    if (selectedComponent) {
      setMessages([{
        id: 'system-1',
        role: 'system',
        content: `🚀 Editing: **${selectedComponent.component_name}**\n\nPath: \`${selectedComponent.component_path}\``,
      }]);
      setPendingReview(null);
    } else {
      setMessages([]);
    }
  }, [selectedComponent]);

  // Auto-scroll when messages change
  useEffect(() => {
    scrollToBottom();
  }, [messages, scrollToBottom]);

  const handleQuickRevert = () => {
    if (lastChange?.before && selectedComponent) {
      onCodeChange(lastChange.before, 'Quick revert', 'User reverted changes');
      toast.success("Reverted to previous version");
      setLastChange(null);
      setMessages(prev => [...prev, {
        id: `system-revert-${Date.now()}`,
        role: 'system',
        content: '↩️ **Reverted** to previous version.',
      }]);
    }
  };

  const handleSubmit = async () => {
    if (!input.trim() || !selectedComponent || !componentCode || loading) return;

    const userMessage: Message = {
      id: `user-${Date.now()}`,
      role: 'user',
      content: input,
    };

    setMessages(prev => [...prev, userMessage]);
    setInput('');
    setLoading(true);

    try {
      // Start code preview
      codePreview.startStreaming(selectedComponent?.component_path);
      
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

      // Process response and update code preview
      let responseContent = data?.response || data?.message || '';
      codePreview.processStreamingText(responseContent);
      let parsedData: {
        reviewMode?: boolean;
        response?: string;
        analysis?: ReviewModeData['analysis'];
        originalOption?: ReviewModeData['originalOption'];
        suggestedOption?: ReviewModeData['suggestedOption'];
        codeChanges?: { before: string; after: string; reasoning: string };
      } | null = null;

      const jsonMatch = responseContent.match(/```json\s*([\s\S]*?)```/);
      if (jsonMatch) {
        try {
          parsedData = JSON.parse(jsonMatch[1]);
        } catch {
          // JSON parsing failed
        }
      }

      const assistantMessage: Message = {
        id: `assistant-${Date.now()}`,
        role: 'assistant',
        content: parsedData?.response || responseContent.replace(/```json[\s\S]*?```/g, '').trim() || 'Changes analyzed.',
      };

      if (parsedData?.reviewMode && parsedData.analysis && parsedData.originalOption) {
        const reviewData: ReviewModeData = {
          analysis: parsedData.analysis,
          originalOption: parsedData.originalOption,
          suggestedOption: parsedData.suggestedOption,
        };
        assistantMessage.reviewMode = reviewData;
        setPendingReview({ messageId: assistantMessage.id, data: reviewData });
      } else if (parsedData?.codeChanges) {
        assistantMessage.codeChanges = parsedData.codeChanges;
        setLastChange({ before: componentCode, after: parsedData.codeChanges.after });
        onCodeChange(parsedData.codeChanges.after, input, parsedData.codeChanges.reasoning);
      }

      setMessages(prev => [...prev, assistantMessage]);
    } catch (err) {
      setMessages(prev => [...prev, {
        id: `error-${Date.now()}`,
        role: 'assistant',
        content: `Error: ${err instanceof Error ? err.message : 'Failed to process'}`,
      }]);
    } finally {
      setLoading(false);
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (showCommands) {
      if (e.key === 'Escape') {
        e.preventDefault();
        setShowCommands(false);
        return;
      }
    }
    
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSubmit();
    }
  };

  const handleReviewChoice = (choice: 'original' | 'suggested') => {
    if (!pendingReview || !componentCode) return;
    
    const { data } = pendingReview;
    const codeToApply = choice === 'original' ? data.originalOption.code : data.suggestedOption?.code;
    const description = choice === 'original' ? data.originalOption.description : data.suggestedOption?.description;
    
    if (codeToApply) {
      setLastChange({ before: componentCode, after: codeToApply });
      onCodeChange(codeToApply, `Applied ${choice} version`, description || 'User selected');
      toast.success(`Applied ${choice === 'original' ? 'original' : 'suggested'} changes`);
    }
    
    setPendingReview(null);
    setMessages(prev => [...prev, {
      id: `system-choice-${Date.now()}`,
      role: 'system',
      content: `✅ Applied **${choice === 'original' ? 'original request' : "Grok's suggestion"}**`,
    }]);
  };

  const handleNewChat = () => {
    if (selectedComponent) {
      setMessages([{
        id: 'system-1',
        role: 'system',
        content: `🚀 Editing: **${selectedComponent.component_name}**\n\nPath: \`${selectedComponent.component_path}\``,
      }]);
    }
    setPendingReview(null);
    setLastChange(null);
  };

  if (!selectedComponent) {
    return (
      <div className="h-full flex items-center justify-center text-muted-foreground p-4">
        <div className="text-center space-y-2">
          <Sparkles className="h-10 w-10 mx-auto opacity-50" />
          <p className="text-sm">Select a component to start editing</p>
        </div>
      </div>
    );
  }

  return (
    <div className="h-full flex flex-col bg-background">
      {/* Header */}
      <div className="shrink-0 border-b border-border/50 bg-card/30 px-3 py-1.5">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Button onClick={handleNewChat} size="sm" variant="ghost" className="h-7 px-2 gap-1 text-xs">
              <Plus className="w-3.5 h-3.5" />
              New
            </Button>
            {selectedComponent.is_critical && (
              <Badge variant="outline" className="text-amber-500 border-amber-500 text-[10px]">
                <AlertTriangle className="h-2.5 w-2.5 mr-1" />
                Critical
              </Badge>
            )}
          </div>
          <div className="flex items-center gap-1">
            {lastChange && (
              <Button
                variant="ghost"
                size="sm"
                onClick={handleQuickRevert}
                className="h-7 text-xs gap-1"
              >
                <Undo2 className="h-3 w-3" />
                Undo
              </Button>
            )}
          </div>
        </div>
      </div>

      {/* Live Code Preview Overlay */}
      {showCodePreview && codePreview.isActive && (
        <LiveCodePreview
          isActive={codePreview.isActive}
          currentLanguage={codePreview.currentLanguage}
          htmlCode={codePreview.htmlCode}
          cssCode={codePreview.cssCode}
          jsCode={codePreview.jsCode}
          totalLines={codePreview.totalLines}
          newLines={codePreview.newLines}
          progress={codePreview.progress}
          onClose={() => setShowCodePreview(false)}
          onMinimize={() => {}}
        />
      )}

      {/* Thinking indicator */}
      {thinking.isThinking && (
        <div className="px-3 py-2 shrink-0">
          <GrokThinkingIndicator 
            phase={thinking.phase}
            progress={thinking.progress}
            thoughts={thinking.thoughts}
            showThinking={true}
            linesWritten={codePreview.totalLines}
            currentFile={thinking.currentFile}
          />
        </div>
      )}

      {/* Messages */}
      <ScrollArea className="flex-1 min-h-0" ref={scrollRef}>
        <div className="p-3 space-y-3">
          {messages.map((message) => (
            <div
              key={message.id}
              className={cn(
                'rounded-lg p-2.5 text-sm',
                message.role === 'user'
                  ? 'bg-primary/10 ml-6'
                  : message.role === 'system'
                  ? 'bg-muted/50 border border-border/50'
                  : 'bg-muted mr-6'
              )}
            >
              <div className="prose prose-sm dark:prose-invert max-w-none text-xs">
                {message.content.split('\n').map((line, i) => (
                  <p key={i} className="mb-1 last:mb-0">
                    {line.startsWith('**') && line.endsWith('**') ? (
                      <strong>{line.slice(2, -2)}</strong>
                    ) : line.startsWith('`') && line.endsWith('`') ? (
                      <code className="bg-muted px-1 rounded text-[10px]">{line.slice(1, -1)}</code>
                    ) : (
                      line
                    )}
                  </p>
                ))}
              </div>
              
              {message.codeChanges && (
                <div className="mt-2 pt-2 border-t border-border/50">
                  <Badge variant="secondary" className="text-[10px]">Code changes applied</Badge>
                </div>
              )}
              
              {message.reviewMode && pendingReview?.messageId === message.id && (
                <div className="mt-3 pt-3 border-t border-border space-y-3">
                  <div className="flex items-center gap-2">
                    <Badge variant="outline" className="text-amber-500 border-amber-500 text-[10px]">
                      🔍 Critical Review
                    </Badge>
                    <Badge 
                      variant="outline" 
                      className={cn(
                        "text-[10px]",
                        message.reviewMode.analysis.safetyScore === 'high' ? 'text-destructive border-destructive' :
                        message.reviewMode.analysis.safetyScore === 'medium' ? 'text-amber-500 border-amber-500' :
                        'text-green-500 border-green-500'
                      )}
                    >
                      Risk: {message.reviewMode.analysis.safetyScore}
                    </Badge>
                  </div>
                  
                  <div className="space-y-1 text-xs">
                    <p><strong>Request:</strong> {message.reviewMode.analysis.whatYouAskedFor}</p>
                    {message.reviewMode.analysis.risks.length > 0 && (
                      <p className="text-muted-foreground">
                        <strong>Risks:</strong> {message.reviewMode.analysis.risks.join(', ')}
                      </p>
                    )}
                  </div>

                  <div className="flex gap-2">
                    <Button size="sm" variant="outline" onClick={() => handleReviewChoice('original')} className="flex-1 h-7 text-xs">
                      Use Original
                    </Button>
                    {message.reviewMode.suggestedOption && (
                      <Button size="sm" variant="default" onClick={() => handleReviewChoice('suggested')} className="flex-1 h-7 text-xs">
                        Use Suggested
                      </Button>
                    )}
                  </div>
                </div>
              )}
            </div>
          ))}
          
          {loading && !thinking.isThinking && (
            <div className="flex items-center gap-2 text-muted-foreground text-xs">
              <Loader2 className="h-3 w-3 animate-spin" />
              <span>Analyzing...</span>
            </div>
          )}
        </div>
      </ScrollArea>

      {/* Input */}
      <div className="shrink-0 p-3 border-t border-border/50 relative">
        <AdminCommandSuggestions
          input={input}
          visible={showCommands}
          onSelect={handleCommandSelect}
          selectedIndex={selectedCommandIndex}
          onSelectedIndexChange={setSelectedCommandIndex}
        />
        
        <div className="flex gap-2">
          <Textarea
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={handleKeyDown}
            placeholder="Describe changes or use /commands..."
            className="min-h-[60px] max-h-[120px] resize-none text-sm"
            disabled={loading || isProcessing}
          />
          <Button
            onClick={handleSubmit}
            disabled={!input.trim() || loading || isProcessing}
            size="icon"
            className="h-[60px] w-10 shrink-0"
          >
            {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : <Send className="h-4 w-4" />}
          </Button>
        </div>
        
        {/* Quick commands */}
        <div className="flex gap-1 mt-2 flex-wrap">
          {QUICK_COMMANDS.map(cmd => (
            <Button
              key={cmd}
              variant="ghost"
              size="sm"
              className="h-6 px-2 text-[10px]"
              onClick={() => setInput(cmd + ' ')}
            >
              {cmd}
            </Button>
          ))}
        </div>
      </div>
    </div>
  );
}
