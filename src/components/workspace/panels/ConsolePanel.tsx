import { useState, useCallback } from "react";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Button } from "@/components/ui/button";
import { 
  Terminal, 
  Trash2, 
  AlertCircle, 
  AlertTriangle, 
  Info,
  CheckCircle,
} from "lucide-react";
import { cn } from "@/lib/utils";

type LogLevel = 'error' | 'warn' | 'info' | 'success';

interface LogEntry {
  type: string;
  message: string;
  timestamp: Date;
}

const LOG_ICONS: Record<string, typeof AlertCircle> = {
  error: AlertCircle,
  warn: AlertTriangle,
  info: Info,
  success: CheckCircle,
};

const LOG_COLORS: Record<string, string> = {
  error: 'text-destructive',
  warn: 'text-amber-500',
  info: 'text-blue-500',
  success: 'text-green-500',
};

interface ConsolePanelProps {
  logs?: LogEntry[];
  onClear?: () => void;
}

export function ConsolePanel({ logs = [], onClear }: ConsolePanelProps) {
  const [filter, setFilter] = useState<string>('all');

  const handleClear = useCallback(() => {
    if (onClear) onClear();
  }, [onClear]);

  const displayLogs = logs.length > 0 ? logs : [{ type: 'info', message: 'Console ready', timestamp: new Date() }];

  const filteredLogs = filter === 'all' 
    ? displayLogs 
    : displayLogs.filter(log => log.type === filter);

  const logCounts = displayLogs.reduce((acc, log) => {
    acc[log.type] = (acc[log.type] || 0) + 1;
    return acc;
  }, {} as Record<string, number>);

  return (
    <div className="h-full flex flex-col bg-background">
      {/* Header */}
      <div className="shrink-0 border-b border-border px-3 py-2 bg-card/50">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Terminal className="w-4 h-4 text-muted-foreground" />
            <span className="font-semibold text-sm">Console</span>
          </div>
          <Button
            variant="ghost"
            size="sm"
            className="h-7 w-7 p-0"
            onClick={handleClear}
            title="Clear console"
          >
            <Trash2 className="w-4 h-4" />
          </Button>
        </div>

        {/* Filter Tabs */}
        <div className="flex items-center gap-1 mt-2">
          <Button
            variant={filter === 'all' ? 'secondary' : 'ghost'}
            size="sm"
            className="h-6 px-2 text-xs"
            onClick={() => setFilter('all')}
          >
            All ({displayLogs.length})
          </Button>
          {(['error', 'warn', 'info'] as const).map(level => {
            const count = logCounts[level] || 0;
            if (count === 0) return null;
            const Icon = LOG_ICONS[level];
            return (
              <Button
                key={level}
                variant={filter === level ? 'secondary' : 'ghost'}
                size="sm"
                className={cn("h-6 px-2 text-xs gap-1", LOG_COLORS[level])}
                onClick={() => setFilter(level)}
              >
                <Icon className="w-3 h-3" />
                {count}
              </Button>
            );
          })}
        </div>
      </div>

      {/* Log Entries */}
      <ScrollArea className="flex-1 min-h-0">
        <div className="p-2 space-y-1 font-mono text-xs">
          {filteredLogs.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-8 text-center text-muted-foreground">
              <Terminal className="w-8 h-8 mb-2 opacity-50" />
              <p>No logs to display</p>
            </div>
          ) : (
            filteredLogs.map((log, index) => {
              const Icon = LOG_ICONS[log.type] || Info;
              return (
                <div 
                  key={index}
                  className={cn(
                    "flex items-start gap-2 p-2 rounded-md hover:bg-muted/50",
                    log.type === 'error' && "bg-destructive/5"
                  )}
                >
                  <Icon className={cn("w-4 h-4 shrink-0 mt-0.5", LOG_COLORS[log.type] || 'text-muted-foreground')} />
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 mb-0.5">
                      <span className="text-[10px] text-muted-foreground">
                        {log.timestamp.toLocaleTimeString()}
                      </span>
                    </div>
                    <p className={cn("break-all", LOG_COLORS[log.type] || 'text-foreground')}>
                      {log.message}
                    </p>
                  </div>
                </div>
              );
            })
          )}
        </div>
      </ScrollArea>
    </div>
  );
}