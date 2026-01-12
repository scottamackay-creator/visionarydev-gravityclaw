import { useState } from 'react';
import { Clock, RotateCcw, ChevronDown, Save } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { cn } from '@/lib/utils';
import { formatDistanceToNow } from 'date-fns';
import type { CheckpointStatus } from '@/hooks/useAutoCheckpoint';

interface CheckpointIndicatorProps {
  status: CheckpointStatus;
  onRevert?: (checkpointId?: string) => void;
  onManualSave?: () => void;
  recentCheckpoints?: Array<{ id: string; name: string; createdAt: Date; isAutoSave: boolean }>;
}

export function CheckpointIndicator({
  status,
  onRevert,
  onManualSave,
  recentCheckpoints = []
}: CheckpointIndicatorProps) {
  const [isOpen, setIsOpen] = useState(false);
  
  const { secondsUntilSave, phase, lastSaveTime, totalSavesToday, isFlashing } = status;
  
  const formatTime = (seconds: number) => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins}:${secs.toString().padStart(2, '0')}`;
  };
  
  const getPhaseStyles = () => {
    switch (phase) {
      case 'imminent':
        return 'text-green-400 border-green-400/50 bg-green-400/10';
      case 'warning':
        return 'text-yellow-400 border-yellow-400/50 bg-yellow-400/10';
      case 'saving':
        return 'text-primary border-primary/50 bg-primary/10 animate-pulse';
      default:
        return 'text-blue-400 border-blue-400/30 bg-blue-400/5 hover:bg-blue-400/10';
    }
  };
  
  return (
    <Popover open={isOpen} onOpenChange={setIsOpen}>
      <PopoverTrigger asChild>
        <Button
          variant="ghost"
          size="sm"
          className={cn(
            "h-7 gap-1.5 px-2 border transition-all duration-300 text-xs",
            getPhaseStyles(),
            isFlashing && "animate-pulse"
          )}
        >
          <Clock className={cn("w-3.5 h-3.5", phase === 'saving' && "animate-spin")} />
          <span className="font-mono">
            {phase === 'saving' ? '...' : formatTime(secondsUntilSave)}
          </span>
          <ChevronDown className="w-3 h-3 opacity-60" />
        </Button>
      </PopoverTrigger>
      
      <PopoverContent className="w-72 p-0 bg-popover" align="end">
        <div className="p-3 border-b border-border">
          <h4 className="font-medium text-sm flex items-center gap-2">
            <Clock className="w-4 h-4 text-muted-foreground" />
            Auto-Save Checkpoints
          </h4>
          <p className="text-xs text-muted-foreground mt-1">
            {totalSavesToday} saves today
            {lastSaveTime && ` • Last: ${formatDistanceToNow(lastSaveTime, { addSuffix: true })}`}
          </p>
        </div>
        
        <div className="p-3 space-y-2">
          <div className="flex items-center justify-between text-sm">
            <span className="text-muted-foreground">Next save in:</span>
            <span className={cn("font-mono font-medium", getPhaseStyles().split(' ')[0])}>
              {formatTime(secondsUntilSave)}
            </span>
          </div>
          
          <div className="w-full bg-muted rounded-full h-1.5 overflow-hidden">
            <div 
              className={cn(
                "h-full transition-all duration-1000",
                phase === 'normal' && "bg-blue-500",
                phase === 'warning' && "bg-yellow-500",
                phase === 'imminent' && "bg-green-500",
                phase === 'saving' && "bg-primary"
              )}
              style={{ width: `${100 - (secondsUntilSave / (15 * 60)) * 100}%` }}
            />
          </div>
          
          <Button
            variant="outline"
            size="sm"
            className="w-full gap-2 mt-2"
            onClick={() => {
              onManualSave?.();
              setIsOpen(false);
            }}
          >
            <Save className="w-3.5 h-3.5" />
            Save Now
          </Button>
        </div>
        
        {recentCheckpoints.length > 0 && (
          <div className="border-t border-border p-3">
            <p className="text-xs text-muted-foreground mb-2">Recent Checkpoints</p>
            <div className="space-y-1 max-h-32 overflow-y-auto">
              {recentCheckpoints.map((cp) => (
                <button
                  key={cp.id}
                  className="w-full text-left p-2 rounded hover:bg-muted/50 text-xs flex items-center justify-between group"
                  onClick={() => {
                    onRevert?.(cp.id);
                    setIsOpen(false);
                  }}
                >
                  <div className="flex-1 min-w-0">
                    <span className="truncate block">{cp.name}</span>
                    <span className="text-muted-foreground text-[10px]">
                      {formatDistanceToNow(cp.createdAt, { addSuffix: true })}
                    </span>
                  </div>
                  <RotateCcw className="w-3 h-3 text-muted-foreground opacity-0 group-hover:opacity-100 transition-opacity" />
                </button>
              ))}
            </div>
          </div>
        )}
        
        <div className="border-t border-border p-2">
          <Button
            variant="outline"
            size="sm"
            className="w-full gap-2"
            onClick={() => {
              onRevert?.();
              setIsOpen(false);
            }}
          >
            <RotateCcw className="w-3.5 h-3.5" />
            Revert to Last Save
          </Button>
        </div>
      </PopoverContent>
    </Popover>
  );
}
