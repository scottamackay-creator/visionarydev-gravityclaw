import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Card } from '@/components/ui/card';
import { ScrollArea } from '@/components/ui/scroll-area';
import { AlertTriangle, Bug, Zap, X, ChevronDown, ChevronUp, Copy, Wand2 } from 'lucide-react';
import { cn } from '@/lib/utils';
import { toast } from 'sonner';

export interface CapturedError {
  id: string;
  message: string;
  type: 'error' | 'warning' | 'info';
  line?: number;
  column?: number;
  source?: string;
  stack?: string;
  timestamp: Date;
}

interface ErrorOverlayProps {
  errors: CapturedError[];
  onFixError: (error: CapturedError, fixPrompt: string) => void;
  onDismiss: (errorId: string) => void;
  onDismissAll: () => void;
  className?: string;
}

export function ErrorOverlay({
  errors,
  onFixError,
  onDismiss,
  onDismissAll,
  className,
}: ErrorOverlayProps) {
  const [expandedErrors, setExpandedErrors] = useState<Set<string>>(new Set());
  const [isMinimized, setIsMinimized] = useState(false);

  if (errors.length === 0) return null;

  const toggleExpand = (errorId: string) => {
    setExpandedErrors(prev => {
      const next = new Set(prev);
      if (next.has(errorId)) {
        next.delete(errorId);
      } else {
        next.add(errorId);
      }
      return next;
    });
  };

  const generateFixPrompt = (error: CapturedError): string => {
    let prompt = `Fix this ${error.type}: "${error.message}"`;
    
    if (error.line) {
      prompt += ` at line ${error.line}`;
      if (error.column) prompt += `:${error.column}`;
    }
    
    if (error.source) {
      prompt += `\n\nSource context:\n${error.source}`;
    }
    
    if (error.stack) {
      const relevantStack = error.stack.split('\n').slice(0, 5).join('\n');
      prompt += `\n\nStack trace:\n${relevantStack}`;
    }
    
    return prompt;
  };

  const handleQuickFix = (error: CapturedError) => {
    const prompt = generateFixPrompt(error);
    onFixError(error, prompt);
    onDismiss(error.id);
  };

  const handleCopyError = (error: CapturedError) => {
    const text = `${error.type.toUpperCase()}: ${error.message}${error.line ? ` (line ${error.line})` : ''}${error.stack ? `\n\n${error.stack}` : ''}`;
    navigator.clipboard.writeText(text);
    toast.success('Error copied to clipboard');
  };

  const errorCount = errors.filter(e => e.type === 'error').length;
  const warningCount = errors.filter(e => e.type === 'warning').length;

  const getIcon = (type: CapturedError['type']) => {
    switch (type) {
      case 'error':
        return <Bug className="w-3.5 h-3.5" />;
      case 'warning':
        return <AlertTriangle className="w-3.5 h-3.5" />;
      default:
        return <AlertTriangle className="w-3.5 h-3.5" />;
    }
  };

  const getColorClass = (type: CapturedError['type']) => {
    switch (type) {
      case 'error':
        return 'bg-destructive/10 border-destructive/30 text-destructive';
      case 'warning':
        return 'bg-yellow-500/10 border-yellow-500/30 text-yellow-600 dark:text-yellow-400';
      default:
        return 'bg-blue-500/10 border-blue-500/30 text-blue-600 dark:text-blue-400';
    }
  };

  if (isMinimized) {
    return (
      <Card
        className={cn(
          'fixed bottom-20 right-4 z-50 cursor-pointer border-destructive/50 bg-card/95 backdrop-blur-sm',
          className
        )}
        onClick={() => setIsMinimized(false)}
      >
        <div className="flex items-center gap-2 px-3 py-2">
          <Bug className="w-4 h-4 text-destructive" />
          <span className="text-sm font-medium">
            {errorCount > 0 && <span className="text-destructive">{errorCount} errors</span>}
            {errorCount > 0 && warningCount > 0 && ', '}
            {warningCount > 0 && <span className="text-yellow-500">{warningCount} warnings</span>}
          </span>
          <ChevronUp className="w-4 h-4 text-muted-foreground" />
        </div>
      </Card>
    );
  }

  return (
    <Card
      className={cn(
        'fixed bottom-20 right-4 z-50 w-96 max-h-80 border-destructive/30 bg-card/95 backdrop-blur-sm shadow-xl',
        className
      )}
    >
      {/* Header */}
      <div className="flex items-center justify-between px-3 py-2 border-b border-border/50">
        <div className="flex items-center gap-2">
          <Bug className="w-4 h-4 text-destructive" />
          <span className="text-sm font-medium">
            {errorCount > 0 && (
              <Badge variant="destructive" className="mr-1 text-xs px-1.5 py-0">
                {errorCount} {errorCount === 1 ? 'error' : 'errors'}
              </Badge>
            )}
            {warningCount > 0 && (
              <Badge className="bg-yellow-500/20 text-yellow-600 dark:text-yellow-400 text-xs px-1.5 py-0">
                {warningCount} {warningCount === 1 ? 'warning' : 'warnings'}
              </Badge>
            )}
          </span>
        </div>
        <div className="flex items-center gap-1">
          <Button
            variant="ghost"
            size="icon"
            className="h-6 w-6"
            onClick={() => setIsMinimized(true)}
          >
            <ChevronDown className="w-3.5 h-3.5" />
          </Button>
          <Button
            variant="ghost"
            size="icon"
            className="h-6 w-6"
            onClick={onDismissAll}
          >
            <X className="w-3.5 h-3.5" />
          </Button>
        </div>
      </div>

      {/* Error List */}
      <ScrollArea className="max-h-60">
        <div className="p-2 space-y-2">
          {errors.map((error) => (
            <div
              key={error.id}
              className={cn(
                'rounded-lg border p-2 transition-all',
                getColorClass(error.type)
              )}
            >
              {/* Error Header */}
              <div className="flex items-start gap-2">
                <div className="mt-0.5">{getIcon(error.type)}</div>
                <div className="flex-1 min-w-0">
                  <p className="text-xs font-medium leading-tight break-words">
                    {error.message}
                  </p>
                  {error.line && (
                    <p className="text-[10px] opacity-70 mt-0.5">
                      Line {error.line}{error.column ? `:${error.column}` : ''}
                    </p>
                  )}
                </div>
                <Button
                  variant="ghost"
                  size="icon"
                  className="h-5 w-5 shrink-0"
                  onClick={() => onDismiss(error.id)}
                >
                  <X className="w-3 h-3" />
                </Button>
              </div>

              {/* Actions */}
              <div className="flex items-center gap-1 mt-2">
                <Button
                  size="sm"
                  className="h-6 text-xs gap-1 px-2"
                  onClick={() => handleQuickFix(error)}
                >
                  <Wand2 className="w-3 h-3" />
                  Quick Fix
                </Button>
                <Button
                  variant="ghost"
                  size="sm"
                  className="h-6 text-xs gap-1 px-2"
                  onClick={() => handleCopyError(error)}
                >
                  <Copy className="w-3 h-3" />
                </Button>
                {error.stack && (
                  <Button
                    variant="ghost"
                    size="sm"
                    className="h-6 text-xs gap-1 px-2"
                    onClick={() => toggleExpand(error.id)}
                  >
                    {expandedErrors.has(error.id) ? (
                      <ChevronUp className="w-3 h-3" />
                    ) : (
                      <ChevronDown className="w-3 h-3" />
                    )}
                    Stack
                  </Button>
                )}
              </div>

              {/* Expanded Stack Trace */}
              {expandedErrors.has(error.id) && error.stack && (
                <pre className="mt-2 text-[10px] bg-background/50 rounded p-2 overflow-x-auto whitespace-pre-wrap">
                  {error.stack}
                </pre>
              )}
            </div>
          ))}
        </div>
      </ScrollArea>

      {/* Quick Fix All Button */}
      {errorCount > 1 && (
        <div className="border-t border-border/50 p-2">
          <Button
            size="sm"
            className="w-full h-7 text-xs gap-1"
            onClick={() => {
              const allErrors = errors.filter(e => e.type === 'error');
              const combinedPrompt = `Fix all ${allErrors.length} errors:\n\n${allErrors.map((e, i) => `${i + 1}. ${e.message}${e.line ? ` (line ${e.line})` : ''}`).join('\n')}`;
              onFixError(allErrors[0], combinedPrompt);
              onDismissAll();
            }}
          >
            <Zap className="w-3 h-3" />
            Fix All {errorCount} Errors
          </Button>
        </div>
      )}
    </Card>
  );
}
