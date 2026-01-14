import { useMemo, useCallback } from 'react';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Button } from '@/components/ui/button';
import { ChevronDown, ChevronRight, FoldVertical, UnfoldVertical } from 'lucide-react';
import { cn } from '@/lib/utils';
import { useCodeFolding, type FoldRegion } from '@/hooks/useCodeFolding';
import hljs from 'highlight.js/lib/core';

interface CodeFoldingProps {
  code: string;
  language: 'html' | 'css' | 'javascript';
  highlightedCode: string;
  className?: string;
}

export function CodeFolding({
  code,
  language,
  highlightedCode,
  className,
}: CodeFoldingProps) {
  const {
    foldRegions,
    toggleFold,
    foldAll,
    unfoldAll,
    isFolded,
    getFoldableRegion,
    getCollapsedLineCount,
  } = useCodeFolding(code, language);
  
  const lines = useMemo(() => code.split('\n'), [code]);
  const highlightedLines = useMemo(() => {
    // Split highlighted code by lines while preserving HTML
    const temp = document.createElement('div');
    temp.innerHTML = highlightedCode;
    const text = temp.textContent || '';
    return text.split('\n');
  }, [highlightedCode]);
  
  const renderLine = useCallback((lineNum: number, content: string) => {
    const region = getFoldableRegion(lineNum);
    const isHidden = isFolded(lineNum);
    const collapsedCount = region?.isCollapsed ? getCollapsedLineCount(lineNum) : 0;
    
    if (isHidden) return null;
    
    return (
      <div
        key={lineNum}
        className={cn(
          'flex items-start py-0.5 hover:bg-muted/30 transition-colors group',
          region && 'cursor-pointer'
        )}
        onDoubleClick={() => region && toggleFold(lineNum)}
      >
        {/* Line number + fold indicator */}
        <div className="flex items-center w-12 shrink-0">
          {region ? (
            <button
              onClick={(e) => {
                e.stopPropagation();
                toggleFold(lineNum);
              }}
              className="w-4 h-4 flex items-center justify-center hover:bg-muted rounded"
            >
              {region.isCollapsed ? (
                <ChevronRight className="w-3 h-3 text-primary" />
              ) : (
                <ChevronDown className="w-3 h-3 text-muted-foreground" />
              )}
            </button>
          ) : (
            <span className="w-4" />
          )}
          <span className="text-xs text-muted-foreground w-6 text-right pr-2 select-none">
            {lineNum}
          </span>
        </div>
        
        {/* Code content */}
        <div className="flex-1 font-mono text-xs overflow-hidden">
          {region?.isCollapsed ? (
            <span className="text-muted-foreground">
              <span className="text-foreground">{content.substring(0, 40)}</span>
              <span className="mx-2 px-2 py-0.5 bg-muted rounded text-[10px]">
                ··· {collapsedCount} lines ···
              </span>
            </span>
          ) : (
            <span className="whitespace-pre-wrap break-all">
              {/* 
                SECURITY NOTE: highlightedLines comes from highlight.js which safely escapes HTML.
                The content is pre-escaped by the highlighting library, so we render as text.
              */}
              {highlightedLines[lineNum - 1] || content}
            </span>
          )}
        </div>
      </div>
    );
  }, [getFoldableRegion, isFolded, toggleFold, getCollapsedLineCount, highlightedLines]);
  
  return (
    <div className={cn('flex flex-col h-full', className)}>
      {/* Toolbar */}
      <div className="shrink-0 border-b border-border/50 px-2 py-1 bg-card/30 flex items-center gap-1">
        <Button
          variant="ghost"
          size="sm"
          className="h-6 text-xs gap-1 px-2"
          onClick={foldAll}
          title="Fold All (Ctrl+K Ctrl+0)"
        >
          <FoldVertical className="w-3 h-3" />
          Fold All
        </Button>
        <Button
          variant="ghost"
          size="sm"
          className="h-6 text-xs gap-1 px-2"
          onClick={unfoldAll}
          title="Unfold All (Ctrl+K Ctrl+J)"
        >
          <UnfoldVertical className="w-3 h-3" />
          Unfold
        </Button>
        <span className="text-[10px] text-muted-foreground ml-auto">
          {foldRegions.filter(r => r.isCollapsed).length} / {foldRegions.length} folded
        </span>
      </div>
      
      {/* Code with folding */}
      <ScrollArea className="flex-1">
        <div className="py-2 pr-4">
          {lines.map((line, idx) => renderLine(idx + 1, line))}
        </div>
      </ScrollArea>
    </div>
  );
}
