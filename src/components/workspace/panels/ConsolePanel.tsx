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
  Filter
} from "lucide-react";
import { cn } from "@/lib/utils";

type LogLevel = 'error' | 'warn' | 'info' | 'success';

interface LogEntry {
  id: string;
  level: LogLevel;
  message: string;
  timestamp: Date;
  source?: string;
  stack?: string;
}

const LOG_ICONS: Record<LogLevel, typeof AlertCircle> = {
  error: AlertCircle,
  warn: AlertTriangle,
  info: Info,
  success: CheckCircle,
};

const LOG_COLORS: Record<LogLevel, string> = {
  error: 'text-destructive',
  warn: 'text-amber-500',
  info: 'text-blue-500',
  success: 'text-green-500',
};

interface ConsolePanelProps {
  logs?: LogEntry[];
  onClear?: () => void;
}

export function ConsolePanel({ logs: externalLogs, onClear }: ConsolePanelProps) {
  const [internalLogs, setInternalLogs] = useState<LogEntry[]>([
    {
      id: '1',
      level: 'info',
      message: 'Console ready',
      timestamp: new Date(),
      source: 'System'
    }
  ]);
  
  const [filter, setFilter] = useState<LogLevel | 'all'>('all');

  const logs = externalLogs || internalLogs;

  const handleClear = useCallback(() => {
    if (onClear) {
      onClear();
    } else {
      setInternalLogs([{
        id: Date.now().toString(),
        level: 'info',
        message: 'Console cleared',
        timestamp: new Date(),
        source: 'System'
      }]);
    }
  }, [onClear]);

  const filteredLogs = filter === 'all' 
    ? logs 
    : logs.filter(log => log.level === filter);

  const logCounts = logs.reduce((acc, log) => {
    acc[log.level] = (acc[log.level] || 0) + 1;
    return acc;
  }, {} as Record<LogLevel, number>);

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
            All ({logs.length})
          </Button>
          {(['error', 'warn', 'info'] as LogLevel[]).map(level => {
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
            filteredLogs.map(log => {
              const Icon = LOG_ICONS[log.level];
              return (
                <div 
                  key={log.id}
                  className={cn(
                    "flex items-start gap-2 p-2 rounded-md hover:bg-muted/50",
                    log.level === 'error' && "bg-destructive/5"
                  )}
                >
                  <Icon className={cn("w-4 h-4 shrink-0 mt-0.5", LOG_COLORS[log.level])} />
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 mb-0.5">
                      <span className="text-[10px] text-muted-foreground">
                        {log.timestamp.toLocaleTimeString()}
                      </span>
                      {log.source && (
                        <span className="text-[10px] text-muted-foreground bg-muted px-1 rounded">
                          {log.source}
                        </span>
                      )}
                    </div>
                    <p className={cn("break-anywhere", LOG_COLORS[log.level])}>
                      {log.message}
                    </p>
                    {log.stack && (
                      <pre className="mt-1 text-[10px] text-muted-foreground whitespace-pre-wrap break-anywhere">
                        {log.stack}
                      </pre>
                    )}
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
