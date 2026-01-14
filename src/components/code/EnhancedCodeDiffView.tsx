import { useMemo, useState, useCallback } from 'react';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { 
  Plus, Minus, Edit3, ChevronUp, ChevronDown, 
  Eye, EyeOff, Check, X, RotateCcw, Columns, Rows 
} from 'lucide-react';
import { cn } from '@/lib/utils';
import type { DiffResult, DiffLine, DiffViewMode } from '@/hooks/useCodeDiff';
import { toast } from 'sonner';

interface EnhancedCodeDiffViewProps {
  diff: DiffResult;
  viewMode: DiffViewMode;
  onViewModeChange: (mode: DiffViewMode) => void;
  onNextChange: () => void;
  onPrevChange: () => void;
  onAcceptChange?: (lineNumber: number) => void;
  onRejectChange?: (lineNumber: number) => void;
  onAcceptAll?: () => void;
  onRejectAll?: () => void;
  showSideBySide?: boolean;
  onToggleSideBySide?: () => void;
  className?: string;
}

export function EnhancedCodeDiffView({
  diff,
  viewMode,
  onViewModeChange,
  onNextChange,
  onPrevChange,
  onAcceptChange,
  onRejectChange,
  onAcceptAll,
  onRejectAll,
  showSideBySide = false,
  onToggleSideBySide,
  className,
}: EnhancedCodeDiffViewProps) {
  const [hoveredLine, setHoveredLine] = useState<number | null>(null);

  const visibleLines = useMemo(() => {
    if (viewMode === 'changes') {
      const contextSize = 2;
      const changedIndices = new Set<number>();
      
      diff.lines.forEach((line, idx) => {
        if (line.type !== 'unchanged') {
          for (let i = Math.max(0, idx - contextSize); i <= Math.min(diff.lines.length - 1, idx + contextSize); i++) {
            changedIndices.add(i);
          }
        }
      });
      
      return diff.lines.filter((_, idx) => changedIndices.has(idx));
    }
    return diff.lines;
  }, [diff.lines, viewMode]);

  // Group lines for side-by-side view
  const sideBySideLines = useMemo(() => {
    if (!showSideBySide) return null;

    const left: (DiffLine | null)[] = [];
    const right: (DiffLine | null)[] = [];

    diff.lines.forEach((line) => {
      if (line.type === 'removed') {
        left.push(line);
        right.push(null);
      } else if (line.type === 'added') {
        left.push(null);
        right.push(line);
      } else {
        left.push(line);
        right.push(line);
      }
    });

    return { left, right };
  }, [diff.lines, showSideBySide]);

  const getLineStyles = (type: DiffLine['type']) => {
    const bg = {
      added: 'bg-green-500/20 border-l-4 border-green-500',
      removed: 'bg-red-500/20 border-l-4 border-red-500',
      modified: 'bg-yellow-500/20 border-l-4 border-yellow-500',
      unchanged: '',
    }[type];
    
    const text = {
      added: 'text-green-600 dark:text-green-400',
      removed: 'text-red-600 dark:text-red-400',
      modified: 'text-yellow-600 dark:text-yellow-400',
      unchanged: 'text-foreground',
    }[type];

    const symbol = {
      added: '+',
      removed: '-',
      modified: '~',
      unchanged: ' ',
    }[type];

    return { bg, text, symbol };
  };

  const handleAccept = useCallback((lineNumber: number) => {
    onAcceptChange?.(lineNumber);
    toast.success(`Accepted change at line ${lineNumber}`);
  }, [onAcceptChange]);

  const handleReject = useCallback((lineNumber: number) => {
    onRejectChange?.(lineNumber);
    toast.info(`Rejected change at line ${lineNumber}`);
  }, [onRejectChange]);

  const renderLine = (line: DiffLine, idx: number, showActions = true) => {
    const { bg, text, symbol } = getLineStyles(line.type);
    const isHovered = hoveredLine === idx;
    const showLineActions = showActions && line.type !== 'unchanged' && (onAcceptChange || onRejectChange);

    return (
      <div
        key={idx}
        className={cn(
          'flex items-start py-0.5 px-2 font-mono text-xs group relative',
          bg,
          isHovered && 'ring-1 ring-primary/30'
        )}
        onMouseEnter={() => setHoveredLine(idx)}
        onMouseLeave={() => setHoveredLine(null)}
      >
        <span className="w-8 text-right pr-2 text-muted-foreground select-none shrink-0">
          {line.lineNumber}
        </span>
        <span className={cn('w-4 shrink-0 font-bold', text)}>
          {symbol}
        </span>
        <span className={cn('flex-1 whitespace-pre-wrap break-all', text)}>
          {line.content || ' '}
        </span>
        
        {/* Line-level accept/reject buttons */}
        {showLineActions && isHovered && (
          <div className="absolute right-2 top-0 bottom-0 flex items-center gap-0.5 opacity-0 group-hover:opacity-100 transition-opacity">
            <Button
              size="icon"
              variant="ghost"
              className="h-5 w-5 bg-green-500/20 hover:bg-green-500/40"
              onClick={() => handleAccept(line.lineNumber)}
              title="Accept this change (A)"
            >
              <Check className="w-3 h-3 text-green-600" />
            </Button>
            <Button
              size="icon"
              variant="ghost"
              className="h-5 w-5 bg-red-500/20 hover:bg-red-500/40"
              onClick={() => handleReject(line.lineNumber)}
              title="Reject this change (R)"
            >
              <X className="w-3 h-3 text-red-600" />
            </Button>
          </div>
        )}
      </div>
    );
  };

  const renderSideBySide = () => {
    if (!sideBySideLines) return null;

    return (
      <div className="flex h-full">
        {/* Left (Original) */}
        <div className="flex-1 border-r border-border/50">
          <div className="px-2 py-1 bg-red-500/10 text-xs font-medium text-red-600 dark:text-red-400 border-b border-border/50">
            Original
          </div>
          <ScrollArea className="h-full">
            <div className="py-1">
              {sideBySideLines.left.map((line, idx) => 
                line ? renderLine(line, idx, false) : (
                  <div key={idx} className="py-0.5 px-2 font-mono text-xs h-6" />
                )
              )}
            </div>
          </ScrollArea>
        </div>
        
        {/* Right (Modified) */}
        <div className="flex-1">
          <div className="px-2 py-1 bg-green-500/10 text-xs font-medium text-green-600 dark:text-green-400 border-b border-border/50">
            Modified
          </div>
          <ScrollArea className="h-full">
            <div className="py-1">
              {sideBySideLines.right.map((line, idx) => 
                line ? renderLine(line, idx, false) : (
                  <div key={idx} className="py-0.5 px-2 font-mono text-xs h-6" />
                )
              )}
            </div>
          </ScrollArea>
        </div>
      </div>
    );
  };

  return (
    <div className={cn('flex flex-col h-full', className)}>
      {/* Header */}
      <div className="shrink-0 border-b border-border/50 px-3 py-1.5 bg-card/30">
        <div className="flex items-center justify-between gap-2 flex-wrap">
          {/* View Mode Toggle */}
          <div className="flex items-center gap-1">
            <Button
              variant={viewMode === 'all' ? 'secondary' : 'ghost'}
              size="sm"
              className="h-6 text-xs px-2"
              onClick={() => onViewModeChange('all')}
            >
              <Eye className="w-3 h-3 mr-1" />
              All
            </Button>
            <Button
              variant={viewMode === 'changes' ? 'secondary' : 'ghost'}
              size="sm"
              className="h-6 text-xs px-2"
              onClick={() => onViewModeChange('changes')}
            >
              <EyeOff className="w-3 h-3 mr-1" />
              Changes
            </Button>
            
            {onToggleSideBySide && (
              <Button
                variant={showSideBySide ? 'secondary' : 'ghost'}
                size="sm"
                className="h-6 text-xs px-2"
                onClick={onToggleSideBySide}
                title="Toggle side-by-side view"
              >
                {showSideBySide ? (
                  <Rows className="w-3 h-3" />
                ) : (
                  <Columns className="w-3 h-3" />
                )}
              </Button>
            )}
          </div>
          
          {/* Navigation + Actions */}
          <div className="flex items-center gap-1">
            {onAcceptAll && (
              <Button
                variant="ghost"
                size="sm"
                className="h-6 text-xs px-2 text-green-600 hover:text-green-700 hover:bg-green-500/20"
                onClick={onAcceptAll}
              >
                <Check className="w-3 h-3 mr-1" />
                Accept All
              </Button>
            )}
            {onRejectAll && (
              <Button
                variant="ghost"
                size="sm"
                className="h-6 text-xs px-2 text-red-600 hover:text-red-700 hover:bg-red-500/20"
                onClick={onRejectAll}
              >
                <RotateCcw className="w-3 h-3 mr-1" />
                Reject All
              </Button>
            )}
            
            <div className="w-px h-4 bg-border/50 mx-1" />
            
            <Button
              variant="ghost"
              size="icon"
              className="h-6 w-6"
              onClick={onPrevChange}
              title="Previous change (P)"
            >
              <ChevronUp className="w-3.5 h-3.5" />
            </Button>
            <Button
              variant="ghost"
              size="icon"
              className="h-6 w-6"
              onClick={onNextChange}
              title="Next change (N)"
            >
              <ChevronDown className="w-3.5 h-3.5" />
            </Button>
          </div>
        </div>
      </div>
      
      {/* Diff Stats */}
      <div className="shrink-0 px-3 py-1 bg-muted/20 border-b border-border/30 flex items-center gap-2">
        <Badge variant="outline" className="gap-1 text-[10px] bg-green-500/10 text-green-600 border-green-500/30">
          <Plus className="w-2.5 h-2.5" />
          {diff.stats.added}
        </Badge>
        <Badge variant="outline" className="gap-1 text-[10px] bg-red-500/10 text-red-600 border-red-500/30">
          <Minus className="w-2.5 h-2.5" />
          {diff.stats.removed}
        </Badge>
        <Badge variant="outline" className="gap-1 text-[10px] bg-yellow-500/10 text-yellow-600 border-yellow-500/30">
          <Edit3 className="w-2.5 h-2.5" />
          {diff.stats.modified}
        </Badge>
        
        <span className="text-[10px] text-muted-foreground ml-auto">
          {diff.lines.filter(l => l.type !== 'unchanged').length} changes
        </span>
      </div>
      
      {/* Diff Content */}
      {showSideBySide ? (
        <div className="flex-1 overflow-hidden">
          {renderSideBySide()}
        </div>
      ) : (
        <ScrollArea className="flex-1">
          <div className="py-2">
            {visibleLines.map((line, idx) => renderLine(line, idx))}
          </div>
        </ScrollArea>
      )}
    </div>
  );
}
