import { useState, useCallback, useMemo } from 'react';
import { useProjectVersions } from './useProjectVersions';
import { useCodeDiff, type DiffResult } from './useCodeDiff';

export interface VersionInfo {
  id: string;
  versionNumber: number;
  versionName: string;
  description?: string;
  createdAt: string;
  htmlContent?: string;
  cssContent?: string;
  jsContent?: string;
}

export interface VersionComparison {
  versionA: VersionInfo;
  versionB: VersionInfo;
  htmlDiff: DiffResult | null;
  cssDiff: DiffResult | null;
  jsDiff: DiffResult | null;
  stats: {
    added: number;
    removed: number;
    modified: number;
  };
}

export interface ChangeSelection {
  lineNumber: number;
  type: 'added' | 'removed' | 'modified';
  content: string;
  fromVersion: 'A' | 'B';
}

export function useVersionCompare(projectId?: string) {
  const { versions, loading: versionsLoading } = useProjectVersions(projectId);
  const [versionAId, setVersionAId] = useState<string | null>(null);
  const [versionBId, setVersionBId] = useState<string | null>(null);
  const [comparing, setComparing] = useState(false);
  
  const versionA = useMemo(() => {
    const v = versions.find(v => v.id === versionAId);
    if (!v) return null;
    return {
      id: v.id,
      versionNumber: v.version_number,
      versionName: v.version_name || `v${v.version_number}`,
      description: v.description,
      createdAt: v.created_at,
      htmlContent: v.html_content,
      cssContent: v.css_content,
      jsContent: v.js_content,
    } as VersionInfo;
  }, [versions, versionAId]);
  
  const versionB = useMemo(() => {
    const v = versions.find(v => v.id === versionBId);
    if (!v) return null;
    return {
      id: v.id,
      versionNumber: v.version_number,
      versionName: v.version_name || `v${v.version_number}`,
      description: v.description,
      createdAt: v.created_at,
      htmlContent: v.html_content,
      cssContent: v.css_content,
      jsContent: v.js_content,
    } as VersionInfo;
  }, [versions, versionBId]);
  
  // Use diff hook for HTML comparison
  const htmlDiff = useCodeDiff(
    versionA?.htmlContent || '',
    versionB?.htmlContent || ''
  );
  
  const comparison = useMemo((): VersionComparison | null => {
    if (!versionA || !versionB) return null;
    
    // Calculate stats from HTML diff (primary content)
    const stats = htmlDiff.diff?.stats || { added: 0, removed: 0, modified: 0 };
    
    return {
      versionA,
      versionB,
      htmlDiff: htmlDiff.diff,
      cssDiff: null, // Could add separate diff hooks for CSS/JS
      jsDiff: null,
      stats: {
        added: stats.added,
        removed: stats.removed,
        modified: stats.modified,
      },
    };
  }, [versionA, versionB, htmlDiff.diff]);
  
  const compareVersions = useCallback(async (idA: string, idB: string): Promise<void> => {
    setComparing(true);
    setVersionAId(idA);
    setVersionBId(idB);
    // Enable diff view
    htmlDiff.setShowDiff(true);
    setComparing(false);
  }, [htmlDiff]);
  
  const swapVersions = useCallback((): void => {
    const tempA = versionAId;
    setVersionAId(versionBId);
    setVersionBId(tempA);
  }, [versionAId, versionBId]);
  
  const cherryPick = useCallback(async (selections: ChangeSelection[]): Promise<string> => {
    if (!versionA || !versionB) return '';
    
    // Start with version A content and apply selected changes from B
    const baseLines = (versionA.htmlContent || '').split('\n');
    const resultLines = [...baseLines];
    
    // Sort selections by line number in reverse to avoid index shifting
    const sorted = [...selections].sort((a, b) => b.lineNumber - a.lineNumber);
    
    for (const selection of sorted) {
      if (selection.fromVersion === 'B') {
        if (selection.type === 'added') {
          // Insert line from B
          resultLines.splice(selection.lineNumber - 1, 0, selection.content);
        } else if (selection.type === 'modified') {
          // Replace line with B's version
          resultLines[selection.lineNumber - 1] = selection.content;
        }
      } else if (selection.fromVersion === 'A' && selection.type === 'removed') {
        // Keep the removed line from A (don't apply removal)
        // Already in baseLines, no action needed
      }
    }
    
    return resultLines.join('\n');
  }, [versionA, versionB]);
  
  const clearComparison = useCallback((): void => {
    setVersionAId(null);
    setVersionBId(null);
    htmlDiff.setShowDiff(false);
  }, [htmlDiff]);
  
  return {
    versions: versions.map(v => ({
      id: v.id,
      versionNumber: v.version_number,
      versionName: v.version_name || `v${v.version_number}`,
      description: v.description,
      createdAt: v.created_at,
    })),
    comparison,
    loading: versionsLoading || comparing,
    versionAId,
    versionBId,
    setVersionAId,
    setVersionBId,
    compareVersions,
    swapVersions,
    cherryPick,
    clearComparison,
  };
}
