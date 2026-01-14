import { useMemo } from 'react';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Plus, Minus, Edit3, ChevronUp, ChevronDown, Eye, EyeOff } from 'lucide-react';
import { cn } from '@/lib/utils';
import type { DiffResult, DiffLine, DiffViewMode } from '@/hooks/useCodeDiff';

interface CodeDiffViewProps {
  diff: DiffResult;
  viewMode: DiffViewMode;
  onViewModeChange: (mode: DiffViewMode) => void;
  onNextChange: () => void;
  onPrevChange: () => void;
  className?: string;
}

export function CodeDiffView({
  diff,
  viewMode,
  onViewModeChange,
  onNextChange,
  onPrevChange,
  className,
}: CodeDiffViewProps) {
  const visibleLines = useMemo(() => {
    if (viewMode === 'changes') {
      // Only show changed lines with context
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
  
  const renderLine = (line: DiffLine, idx: number) => {
    const bgClass = {
      added: 'bg-green-500/20 border-l-4 border-green-500',
      removed: 'bg-red-500/20 border-l-4 border-red-500',
      modified: 'bg-yellow-500/20 border-l-4 border-yellow-500',
      unchanged: '',
    }[line.type];
    
    const symbol = {
      added: '+',
      removed: '-',
      modified: '~',
      unchanged: ' ',
    }[line.type];
    
    const textClass = {
      added: 'text-green-600 dark:text-green-400',
      removed: 'text-red-600 dark:text-red-400',
      modified: 'text-yellow-600 dark:text-yellow-400',
      unchanged: 'text-foreground',
    }[line.type];
    
    return (
      <div
        key={idx}
        className={cn(
          'flex items-start py-0.5 px-2 font-mono text-xs',
          bgClass
        )}
      >
        <span className="w-8 text-right pr-2 text-muted-foreground select-none shrink-0">
          {line.lineNumber}
        </span>
        <span className={cn('w-4 shrink-0 font-bold', textClass)}>
          {symbol}
        </span>
        <span className={cn('flex-1 whitespace-pre-wrap break-all', textClass)}>
          {line.content || ' '}
        </span>
      </div>
    );
  };
  
  return (
    <div className={cn('flex flex-col h-full', className)}>
      {/* Header */}
      <div className="shrink-0 border-b border-border/50 px-3 py-1.5 bg-card/30">
        <div className="flex items-center justify-between">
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
          </div>
          
          <div className="flex items-center gap-1">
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
      </div>
      
      {/* Diff Content */}
      <ScrollArea className="flex-1">
        <div className="py-2">
          {visibleLines.map((line, idx) => renderLine(line, idx))}
        </div>
      </ScrollArea>
    </div>
  );
}
