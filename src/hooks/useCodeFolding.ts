import { useState, useMemo, useCallback } from 'react';

export interface FoldRegion {
  startLine: number;
  endLine: number;
  type: 'html' | 'css' | 'js';
  tag?: string;
  isCollapsed: boolean;
  depth: number;
}

const HTML_FOLDABLE_TAGS = ['div', 'section', 'header', 'footer', 'nav', 'main', 'article', 'aside', 'ul', 'ol', 'table', 'form', 'style', 'script'];
const CSS_FOLDABLE = ['@media', '@keyframes', '@supports', '@font-face'];
const JS_FOLDABLE = ['function', 'class', 'if', 'else', 'for', 'while', 'switch', 'try', 'catch'];

function detectFoldRegions(code: string, language: 'html' | 'css' | 'javascript'): FoldRegion[] {
  const lines = code.split('\n');
  const regions: FoldRegion[] = [];
  const stack: Array<{ startLine: number; tag: string; depth: number }> = [];
  
  if (language === 'html') {
    lines.forEach((line, idx) => {
      const lineNum = idx + 1;
      
      // Check for opening tags
      for (const tag of HTML_FOLDABLE_TAGS) {
        const openRegex = new RegExp(`<${tag}[^>]*>`, 'i');
        const closeRegex = new RegExp(`</${tag}>`, 'i');
        const selfCloseRegex = new RegExp(`<${tag}[^>]*/\\s*>`, 'i');
        
        if (selfCloseRegex.test(line)) continue;
        
        if (openRegex.test(line) && !closeRegex.test(line)) {
          stack.push({ startLine: lineNum, tag, depth: stack.length });
        }
        
        if (closeRegex.test(line) && stack.length > 0) {
          let last = -1;
          for (let i = stack.length - 1; i >= 0; i--) {
            if (stack[i].tag === tag) {
              last = i;
              break;
            }
          }
          if (last !== -1) {
            const start = stack[last];
            if (lineNum > start.startLine) {
              regions.push({
                startLine: start.startLine,
                endLine: lineNum,
                type: 'html',
                tag: start.tag,
                isCollapsed: false,
                depth: start.depth,
              });
            }
            stack.splice(last, 1);
          }
        }
      }
    });
  } else if (language === 'css') {
    let braceDepth = 0;
    let regionStart: { line: number; tag: string } | null = null;
    
    lines.forEach((line, idx) => {
      const lineNum = idx + 1;
      
      // Check for @-rules
      for (const rule of CSS_FOLDABLE) {
        if (line.includes(rule) && line.includes('{')) {
          if (!regionStart) {
            regionStart = { line: lineNum, tag: rule };
          }
        }
      }
      
      // Track braces
      const opens = (line.match(/{/g) || []).length;
      const closes = (line.match(/}/g) || []).length;
      
      if (!regionStart && opens > 0 && !CSS_FOLDABLE.some(r => line.includes(r))) {
        regionStart = { line: lineNum, tag: 'block' };
      }
      
      braceDepth += opens - closes;
      
      if (braceDepth === 0 && regionStart && lineNum > regionStart.line) {
        regions.push({
          startLine: regionStart.line,
          endLine: lineNum,
          type: 'css',
          tag: regionStart.tag,
          isCollapsed: false,
          depth: 0,
        });
        regionStart = null;
      }
    });
  } else if (language === 'javascript') {
    let braceDepth = 0;
    const regionStack: Array<{ startLine: number; tag: string; depth: number }> = [];
    
    lines.forEach((line, idx) => {
      const lineNum = idx + 1;
      const trimmed = line.trim();
      
      // Check for JS constructs
      for (const keyword of JS_FOLDABLE) {
        const regex = new RegExp(`\\b${keyword}\\b`);
        if (regex.test(trimmed) && trimmed.includes('{')) {
          regionStack.push({ startLine: lineNum, tag: keyword, depth: braceDepth });
        }
      }
      
      // Arrow functions
      if (/=>\s*{/.test(trimmed)) {
        regionStack.push({ startLine: lineNum, tag: 'arrow', depth: braceDepth });
      }
      
      const opens = (line.match(/{/g) || []).length;
      const closes = (line.match(/}/g) || []).length;
      
      braceDepth += opens;
      
      for (let i = 0; i < closes; i++) {
        braceDepth--;
        let matchingRegion = -1;
        for (let j = regionStack.length - 1; j >= 0; j--) {
          if (regionStack[j].depth === braceDepth) {
            matchingRegion = j;
            break;
          }
        }
        if (matchingRegion !== -1) {
          const region = regionStack[matchingRegion];
          if (lineNum > region.startLine) {
            regions.push({
              startLine: region.startLine,
              endLine: lineNum,
              type: 'js',
              tag: region.tag,
              isCollapsed: false,
              depth: region.depth,
            });
          }
          regionStack.splice(matchingRegion, 1);
        }
      }
    });
  }
  
  return regions.sort((a, b) => a.startLine - b.startLine);
}

export function useCodeFolding(code: string = '', language: 'html' | 'css' | 'javascript' = 'html') {
  const detectedRegions = useMemo(() => detectFoldRegions(code, language), [code, language]);
  
  const [collapsedLines, setCollapsedLines] = useState<Set<number>>(new Set());
  
  const foldRegions = useMemo(() => {
    return detectedRegions.map(region => ({
      ...region,
      isCollapsed: collapsedLines.has(region.startLine),
    }));
  }, [detectedRegions, collapsedLines]);
  
  const toggleFold = useCallback((startLine: number) => {
    setCollapsedLines(prev => {
      const next = new Set(prev);
      if (next.has(startLine)) {
        next.delete(startLine);
      } else {
        next.add(startLine);
      }
      return next;
    });
  }, []);
  
  const foldAll = useCallback(() => {
    setCollapsedLines(new Set(detectedRegions.map(r => r.startLine)));
  }, [detectedRegions]);
  
  const unfoldAll = useCallback(() => {
    setCollapsedLines(new Set());
  }, []);
  
  const isFolded = useCallback((line: number): boolean => {
    return foldRegions.some(
      r => r.isCollapsed && line > r.startLine && line <= r.endLine
    );
  }, [foldRegions]);
  
  const getFoldableRegion = useCallback((line: number): FoldRegion | null => {
    return foldRegions.find(r => r.startLine === line) || null;
  }, [foldRegions]);
  
  const getVisibleLines = useCallback((): number[] => {
    const lines = code.split('\n');
    const visible: number[] = [];
    
    for (let i = 0; i < lines.length; i++) {
      const lineNum = i + 1;
      if (!isFolded(lineNum)) {
        visible.push(lineNum);
      }
    }
    
    return visible;
  }, [code, isFolded]);
  
  const getCollapsedLineCount = useCallback((startLine: number): number => {
    const region = foldRegions.find(r => r.startLine === startLine && r.isCollapsed);
    return region ? region.endLine - region.startLine : 0;
  }, [foldRegions]);
  
  return {
    foldRegions,
    toggleFold,
    foldAll,
    unfoldAll,
    isFolded,
    getFoldableRegion,
    getVisibleLines,
    getCollapsedLineCount,
  };
}
