import { useState } from 'react';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Badge } from '@/components/ui/badge';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import {
  ArrowLeftRight,
  ChevronUp,
  ChevronDown,
  GitCompare,
  Plus,
  Minus,
  Check,
  Loader2,
} from 'lucide-react';
import { cn } from '@/lib/utils';
import { useVersionCompare, type ChangeSelection } from '@/hooks/useVersionCompare';
import { format } from 'date-fns';

interface VersionCompareProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  projectId: string;
  onApply: (html: string) => void;
}

export function VersionCompare({
  open,
  onOpenChange,
  projectId,
  onApply,
}: VersionCompareProps) {
  const {
    versions,
    comparison,
    loading,
    versionAId,
    versionBId,
    setVersionAId,
    setVersionBId,
    swapVersions,
    cherryPick,
    clearComparison,
  } = useVersionCompare(projectId);
  
  const [selectedChanges, setSelectedChanges] = useState<ChangeSelection[]>([]);
  const [currentDiffIdx, setCurrentDiffIdx] = useState(0);
  
  const toggleChange = (lineNumber: number, type: 'added' | 'removed' | 'modified', content: string, fromVersion: 'A' | 'B') => {
    setSelectedChanges(prev => {
      const exists = prev.find(c => c.lineNumber === lineNumber);
      if (exists) {
        return prev.filter(c => c.lineNumber !== lineNumber);
      }
      return [...prev, { lineNumber, type, content, fromVersion }];
    });
  };
  
  const handleApply = async () => {
    if (selectedChanges.length === 0 && comparison) {
      // Apply all from version B
      if (comparison.versionB.htmlContent) {
        onApply(comparison.versionB.htmlContent);
      }
    } else {
      // Apply cherry-picked changes
      const result = await cherryPick(selectedChanges);
      if (result) {
        onApply(result);
      }
    }
    onOpenChange(false);
  };
  
  const diffLines = comparison?.htmlDiff?.lines || [];
  const changedLines = diffLines.filter(l => l.type !== 'unchanged');
  
  const goToNextChange = () => {
    if (currentDiffIdx < changedLines.length - 1) {
      setCurrentDiffIdx(currentDiffIdx + 1);
    }
  };
  
  const goToPrevChange = () => {
    if (currentDiffIdx > 0) {
      setCurrentDiffIdx(currentDiffIdx - 1);
    }
  };
  
  return (
    <Dialog open={open} onOpenChange={(v) => { if (!v) clearComparison(); onOpenChange(v); }}>
      <DialogContent className="max-w-5xl max-h-[85vh] flex flex-col p-0">
        <DialogHeader className="p-4 pb-0">
          <DialogTitle className="flex items-center gap-2">
            <GitCompare className="w-5 h-5" />
            Compare Versions
          </DialogTitle>
        </DialogHeader>
        
        <div className="flex-1 flex flex-col min-h-0 p-4 pt-2">
          {/* Version Selectors */}
          <div className="flex items-center gap-3 mb-4">
            <div className="flex-1">
              <label className="text-xs text-muted-foreground mb-1 block">Version A (base)</label>
              <Select value={versionAId || ''} onValueChange={setVersionAId}>
                <SelectTrigger className="w-full">
                  <SelectValue placeholder="Select version..." />
                </SelectTrigger>
                <SelectContent>
                  {versions.map(v => (
                    <SelectItem key={v.id} value={v.id} disabled={v.id === versionBId}>
                      <div className="flex items-center gap-2">
                        <span className="font-medium">{v.versionName}</span>
                        <span className="text-xs text-muted-foreground">
                          {format(new Date(v.createdAt), 'MMM d, h:mm a')}
                        </span>
                      </div>
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            
            <Button
              variant="outline"
              size="icon"
              className="mt-5"
              onClick={swapVersions}
              disabled={!versionAId || !versionBId}
            >
              <ArrowLeftRight className="w-4 h-4" />
            </Button>
            
            <div className="flex-1">
              <label className="text-xs text-muted-foreground mb-1 block">Version B (compare)</label>
              <Select value={versionBId || ''} onValueChange={setVersionBId}>
                <SelectTrigger className="w-full">
                  <SelectValue placeholder="Select version..." />
                </SelectTrigger>
                <SelectContent>
                  {versions.map(v => (
                    <SelectItem key={v.id} value={v.id} disabled={v.id === versionAId}>
                      <div className="flex items-center gap-2">
                        <span className="font-medium">{v.versionName}</span>
                        <span className="text-xs text-muted-foreground">
                          {format(new Date(v.createdAt), 'MMM d, h:mm a')}
                        </span>
                      </div>
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>
          
          {loading ? (
            <div className="flex-1 flex items-center justify-center">
              <Loader2 className="w-6 h-6 animate-spin text-muted-foreground" />
            </div>
          ) : comparison ? (
            <>
              {/* Stats Bar */}
              <div className="flex items-center justify-between mb-3 px-2 py-1.5 bg-muted/30 rounded">
                <div className="flex items-center gap-2">
                  <Badge variant="outline" className="gap-1 text-xs bg-green-500/10 text-green-600">
                    <Plus className="w-3 h-3" />
                    {comparison.stats.added} added
                  </Badge>
                  <Badge variant="outline" className="gap-1 text-xs bg-red-500/10 text-red-600">
                    <Minus className="w-3 h-3" />
                    {comparison.stats.removed} removed
                  </Badge>
                </div>
                
                <div className="flex items-center gap-1">
                  <Button variant="ghost" size="sm" className="h-7" onClick={goToPrevChange} disabled={currentDiffIdx === 0}>
                    <ChevronUp className="w-4 h-4" />
                  </Button>
                  <span className="text-xs text-muted-foreground w-16 text-center">
                    {changedLines.length > 0 ? `${currentDiffIdx + 1}/${changedLines.length}` : '0/0'}
                  </span>
                  <Button variant="ghost" size="sm" className="h-7" onClick={goToNextChange} disabled={currentDiffIdx >= changedLines.length - 1}>
                    <ChevronDown className="w-4 h-4" />
                  </Button>
                </div>
              </div>
              
              {/* Diff View */}
              <ScrollArea className="flex-1 border border-border rounded-lg">
                <div className="font-mono text-xs">
                  {diffLines.map((line, idx) => {
                    const isSelected = selectedChanges.some(c => c.lineNumber === line.lineNumber);
                    const bgClass = {
                      added: 'bg-green-500/20',
                      removed: 'bg-red-500/20',
                      modified: 'bg-yellow-500/20',
                      unchanged: '',
                    }[line.type];
                    
                    const borderClass = {
                      added: 'border-l-4 border-green-500',
                      removed: 'border-l-4 border-red-500',
                      modified: 'border-l-4 border-yellow-500',
                      unchanged: 'border-l-4 border-transparent',
                    }[line.type];
                    
                    return (
                      <div
                        key={idx}
                        className={cn(
                          'flex items-center py-0.5 px-2',
                          bgClass,
                          borderClass,
                          line.type !== 'unchanged' && 'cursor-pointer hover:brightness-95',
                          isSelected && 'ring-2 ring-primary ring-inset'
                        )}
                        onClick={() => {
                          if (line.type !== 'unchanged') {
                            toggleChange(
                              line.lineNumber,
                              line.type as 'added' | 'removed' | 'modified',
                              line.content,
                              line.type === 'removed' ? 'A' : 'B'
                            );
                          }
                        }}
                      >
                        {line.type !== 'unchanged' && (
                          <div className="w-5 h-5 mr-2 flex items-center justify-center">
                            {isSelected ? (
                              <Check className="w-3.5 h-3.5 text-primary" />
                            ) : (
                              <div className="w-3.5 h-3.5 border border-muted-foreground rounded" />
                            )}
                          </div>
                        )}
                        <span className="w-8 text-right pr-2 text-muted-foreground select-none shrink-0">
                          {line.lineNumber}
                        </span>
                        <span className="w-4 shrink-0 font-bold">
                          {line.type === 'added' ? '+' : line.type === 'removed' ? '-' : line.type === 'modified' ? '~' : ' '}
                        </span>
                        <span className="flex-1 whitespace-pre-wrap break-all">
                          {line.content || ' '}
                        </span>
                      </div>
                    );
                  })}
                </div>
              </ScrollArea>
              
              {/* Actions */}
              <div className="flex items-center justify-between mt-4">
                <div className="text-xs text-muted-foreground">
                  {selectedChanges.length > 0 
                    ? `${selectedChanges.length} changes selected for cherry-pick`
                    : 'Select changes to cherry-pick or apply all from Version B'
                  }
                </div>
                <div className="flex items-center gap-2">
                  <Button variant="outline" onClick={() => onOpenChange(false)}>
                    Cancel
                  </Button>
                  <Button onClick={handleApply}>
                    {selectedChanges.length > 0 ? 'Apply Selected' : 'Apply Version B'}
                  </Button>
                </div>
              </div>
            </>
          ) : (
            <div className="flex-1 flex flex-col items-center justify-center text-muted-foreground">
              <GitCompare className="w-12 h-12 mb-3 opacity-20" />
              <p className="font-medium">Select two versions to compare</p>
              <p className="text-sm">Choose Version A and Version B above</p>
            </div>
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
}
