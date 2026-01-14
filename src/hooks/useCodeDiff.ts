import { useMemo, useState, useCallback } from 'react';

export interface DiffLine {
  type: 'added' | 'removed' | 'unchanged' | 'modified';
  lineNumber: number;
  newLineNumber?: number;
  content: string;
  oldContent?: string;
}

export interface DiffResult {
  lines: DiffLine[];
  stats: {
    added: number;
    removed: number;
    modified: number;
    unchanged: number;
  };
}

function computeDiff(oldCode: string, newCode: string): DiffResult {
  const oldLines = oldCode.split('\n');
  const newLines = newCode.split('\n');
  
  const diffLines: DiffLine[] = [];
  let added = 0;
  let removed = 0;
  let modified = 0;
  let unchanged = 0;
  
  // Simple LCS-based diff
  const lcs = getLCS(oldLines, newLines);
  
  let oldIdx = 0;
  let newIdx = 0;
  let lineNum = 1;
  
  for (const match of lcs) {
    // Add removed lines
    while (oldIdx < match.oldIdx) {
      diffLines.push({
        type: 'removed',
        lineNumber: lineNum++,
        content: oldLines[oldIdx],
      });
      removed++;
      oldIdx++;
    }
    
    // Add new lines
    while (newIdx < match.newIdx) {
      diffLines.push({
        type: 'added',
        lineNumber: lineNum++,
        newLineNumber: newIdx + 1,
        content: newLines[newIdx],
      });
      added++;
      newIdx++;
    }
    
    // Add unchanged line
    diffLines.push({
      type: 'unchanged',
      lineNumber: lineNum++,
      newLineNumber: newIdx + 1,
      content: oldLines[oldIdx],
    });
    unchanged++;
    oldIdx++;
    newIdx++;
  }
  
  // Remaining old lines
  while (oldIdx < oldLines.length) {
    diffLines.push({
      type: 'removed',
      lineNumber: lineNum++,
      content: oldLines[oldIdx],
    });
    removed++;
    oldIdx++;
  }
  
  // Remaining new lines
  while (newIdx < newLines.length) {
    diffLines.push({
      type: 'added',
      lineNumber: lineNum++,
      newLineNumber: newIdx + 1,
      content: newLines[newIdx],
    });
    added++;
    newIdx++;
  }
  
  return {
    lines: diffLines,
    stats: { added, removed, modified, unchanged },
  };
}

interface LCSMatch {
  oldIdx: number;
  newIdx: number;
}

function getLCS(oldLines: string[], newLines: string[]): LCSMatch[] {
  const m = oldLines.length;
  const n = newLines.length;
  
  // Build LCS table
  const dp: number[][] = Array(m + 1).fill(null).map(() => Array(n + 1).fill(0));
  
  for (let i = 1; i <= m; i++) {
    for (let j = 1; j <= n; j++) {
      if (oldLines[i - 1] === newLines[j - 1]) {
        dp[i][j] = dp[i - 1][j - 1] + 1;
      } else {
        dp[i][j] = Math.max(dp[i - 1][j], dp[i][j - 1]);
      }
    }
  }
  
  // Backtrack to find matches
  const matches: LCSMatch[] = [];
  let i = m;
  let j = n;
  
  while (i > 0 && j > 0) {
    if (oldLines[i - 1] === newLines[j - 1]) {
      matches.unshift({ oldIdx: i - 1, newIdx: j - 1 });
      i--;
      j--;
    } else if (dp[i - 1][j] > dp[i][j - 1]) {
      i--;
    } else {
      j--;
    }
  }
  
  return matches;
}

export type DiffViewMode = 'all' | 'changes' | 'side-by-side';

export function useCodeDiff(oldCode: string = '', newCode: string = '') {
  const [showDiff, setShowDiff] = useState(false);
  const [viewMode, setViewMode] = useState<DiffViewMode>('all');
  
  const diff = useMemo(() => {
    if (!showDiff || !oldCode || !newCode) {
      return null;
    }
    return computeDiff(oldCode, newCode);
  }, [oldCode, newCode, showDiff]);
  
  const toggleDiff = useCallback(() => {
    setShowDiff(prev => !prev);
  }, []);
  
  const nextChange = useCallback((currentLine: number): number | null => {
    if (!diff) return null;
    const next = diff.lines.find(
      l => l.lineNumber > currentLine && l.type !== 'unchanged'
    );
    return next?.lineNumber ?? null;
  }, [diff]);
  
  const prevChange = useCallback((currentLine: number): number | null => {
    if (!diff) return null;
    const prev = [...diff.lines]
      .reverse()
      .find(l => l.lineNumber < currentLine && l.type !== 'unchanged');
    return prev?.lineNumber ?? null;
  }, [diff]);
  
  return {
    diff,
    showDiff,
    viewMode,
    setShowDiff,
    setViewMode,
    toggleDiff,
    nextChange,
    prevChange,
  };
}
