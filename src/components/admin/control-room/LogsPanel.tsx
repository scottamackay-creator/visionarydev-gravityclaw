import { useState } from 'react';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';
import { 
  Trash2, 
  AlertCircle, 
  AlertTriangle, 
  Info,
  CheckCircle,
  Terminal,
} from 'lucide-react';
import { format } from 'date-fns';

export interface LogEntry {
  id?: string;
  type?: 'info' | 'warn' | 'error' | 'success';
  level?: 'info' | 'warn' | 'error' | 'success';
  message: string;
  timestamp: Date;
  details?: string;
}

interface LogsPanelProps {
  logs: LogEntry[];
  onClear: () => void;
}

const LOG_ICONS: Record<LogEntry['type'], React.ReactNode> = {
  info: <Info className="h-3 w-3" />,
  warn: <AlertTriangle className="h-3 w-3" />,
  error: <AlertCircle className="h-3 w-3" />,
  success: <CheckCircle className="h-3 w-3" />,
};

const LOG_COLORS: Record<LogEntry['type'], string> = {
  info: 'text-blue-500',
  warn: 'text-amber-500',
  error: 'text-destructive',
  success: 'text-green-500',
};

export function LogsPanel({ logs, onClear }: LogsPanelProps) {
  const [filter, setFilter] = useState<LogEntry['type'] | 'all'>('all');
  
  const filteredLogs = filter === 'all' 
    ? logs 
    : logs.filter(log => log.type === filter);

  const logCounts = {
    all: logs.length,
    info: logs.filter(l => l.type === 'info').length,
    warn: logs.filter(l => l.type === 'warn').length,
    error: logs.filter(l => l.type === 'error').length,
    success: logs.filter(l => l.type === 'success').length,
  };

  return (
    <div className="h-full flex flex-col bg-background">
      {/* Header */}
      <div className="px-3 py-2 border-b border-border/50 flex items-center justify-between shrink-0">
        <div className="flex items-center gap-2">
          <Terminal className="h-3.5 w-3.5 text-muted-foreground" />
          <span className="text-xs font-medium">Console</span>
        </div>
        <Button variant="ghost" size="icon" onClick={onClear} className="h-6 w-6" title="Clear logs">
          <Trash2 className="h-3 w-3" />
        </Button>
      </div>

      {/* Filters */}
      <div className="px-2 py-1.5 border-b border-border/50 flex items-center gap-1 shrink-0 overflow-x-auto">
        {(['all', 'error', 'warn', 'info', 'success'] as const).map(type => (
          <Button
            key={type}
            variant={filter === type ? 'secondary' : 'ghost'}
            size="sm"
            onClick={() => setFilter(type)}
            className={cn(
              "h-6 px-2 text-[10px] gap-1",
              filter === type && "bg-muted"
            )}
          >
            {type !== 'all' && (
              <span className={LOG_COLORS[type]}>{LOG_ICONS[type]}</span>
            )}
            <span className="capitalize">{type}</span>
            {logCounts[type] > 0 && (
              <span className="text-muted-foreground">({logCounts[type]})</span>
            )}
          </Button>
        ))}
      </div>

      {/* Logs */}
      <ScrollArea className="flex-1 min-h-0">
        <div className="p-2 space-y-1 font-mono text-[10px]">
          {filteredLogs.length > 0 ? (
            filteredLogs.map((log) => (
              <div
                key={log.id}
                className={cn(
                  "flex items-start gap-2 p-1.5 rounded hover:bg-muted/50",
                  log.type === 'error' && "bg-destructive/5"
                )}
              >
                <span className={cn("shrink-0 mt-0.5", LOG_COLORS[log.type])}>
                  {LOG_ICONS[log.type]}
                </span>
                <div className="flex-1 min-w-0">
                  <div className="flex items-baseline justify-between gap-2">
                    <span className={cn("break-all", LOG_COLORS[log.type])}>
                      {log.message}
                    </span>
                    <span className="shrink-0 text-muted-foreground text-[9px]">
                      {format(log.timestamp, 'HH:mm:ss')}
                    </span>
                  </div>
                  {log.details && (
                    <div className="mt-1 text-muted-foreground text-[9px] break-all">
                      {log.details}
                    </div>
                  )}
                </div>
              </div>
            ))
          ) : (
            <div className="py-6 text-center text-muted-foreground">
              <Terminal className="h-6 w-6 mx-auto mb-2 opacity-50" />
              <p>No logs to display</p>
            </div>
          )}
        </div>
      </ScrollArea>
    </div>
  );
}
