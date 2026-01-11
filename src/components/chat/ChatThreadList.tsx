import { useMemo } from "react";
import { Button } from "@/components/ui/button";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Sheet, SheetContent, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import { MessageSquare, Trash2, Clock } from "lucide-react";
import { cn } from "@/lib/utils";
import { format, isToday, isYesterday, isThisWeek } from "date-fns";
import type { SkillMode } from "./SkillModeSelector";

interface Session {
  id: string;
  title: string | null;
  persona: SkillMode;
  createdAt: Date;
  updatedAt: Date;
}

interface ChatThreadListProps {
  sessions: Session[];
  currentSessionId?: string;
  onSelectSession: (sessionId: string) => void;
  onDeleteSession: (sessionId: string) => void;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

interface GroupedSessions {
  today: Session[];
  yesterday: Session[];
  thisWeek: Session[];
  older: Session[];
}

export function ChatThreadList({
  sessions,
  currentSessionId,
  onSelectSession,
  onDeleteSession,
  open,
  onOpenChange,
}: ChatThreadListProps) {
  // Group sessions by date
  const groupedSessions = useMemo((): GroupedSessions => {
    const groups: GroupedSessions = {
      today: [],
      yesterday: [],
      thisWeek: [],
      older: [],
    };

    sessions.forEach((session) => {
      const date = session.updatedAt;
      if (isToday(date)) {
        groups.today.push(session);
      } else if (isYesterday(date)) {
        groups.yesterday.push(session);
      } else if (isThisWeek(date)) {
        groups.thisWeek.push(session);
      } else {
        groups.older.push(session);
      }
    });

    return groups;
  }, [sessions]);

  const renderSessionItem = (session: Session) => {
    const isActive = currentSessionId === session.id;
    const timeStr = format(session.updatedAt, "h:mm a");

    return (
      <div
        key={session.id}
        className={cn(
          "group flex items-start gap-3 p-3 rounded-lg cursor-pointer transition-all",
          isActive
            ? "bg-primary/10 border border-primary/20"
            : "hover:bg-muted/50 border border-transparent"
        )}
        onClick={() => {
          onSelectSession(session.id);
          onOpenChange(false);
        }}
      >
        <div className={cn(
          "shrink-0 w-8 h-8 rounded-lg flex items-center justify-center",
          isActive ? "bg-primary/20 text-primary" : "bg-muted text-muted-foreground"
        )}>
          <MessageSquare className="w-4 h-4" />
        </div>
        
        <div className="flex-1 min-w-0">
          <p className={cn(
            "text-sm font-medium truncate",
            isActive ? "text-primary" : "text-foreground"
          )}>
            {session.title || "Untitled chat"}
          </p>
          <div className="flex items-center gap-2 mt-0.5">
            <Clock className="w-3 h-3 text-muted-foreground/60" />
            <span className="text-xs text-muted-foreground/60">{timeStr}</span>
          </div>
        </div>

        <Button
          variant="ghost"
          size="sm"
          className="opacity-0 group-hover:opacity-100 h-7 w-7 p-0 shrink-0"
          onClick={(e) => {
            e.stopPropagation();
            onDeleteSession(session.id);
          }}
        >
          <Trash2 className="w-3.5 h-3.5 text-muted-foreground hover:text-destructive" />
        </Button>
      </div>
    );
  };

  const renderGroup = (title: string, items: Session[]) => {
    if (items.length === 0) return null;
    
    return (
      <div className="mb-4">
        <p className="text-xs font-medium text-muted-foreground px-3 mb-2 uppercase tracking-wider">
          {title}
        </p>
        <div className="space-y-1">
          {items.map(renderSessionItem)}
        </div>
      </div>
    );
  };

  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent side="right" className="w-80 sm:w-96 p-0">
        <SheetHeader className="p-4 border-b border-border">
          <SheetTitle className="flex items-center gap-2">
            <MessageSquare className="w-5 h-5 text-primary" />
            Chat History
          </SheetTitle>
        </SheetHeader>
        
        <ScrollArea className="h-[calc(100vh-80px)]">
          <div className="p-3">
            {sessions.length === 0 ? (
              <div className="flex flex-col items-center justify-center py-12 text-center">
                <div className="w-12 h-12 rounded-full bg-muted flex items-center justify-center mb-3">
                  <MessageSquare className="w-6 h-6 text-muted-foreground" />
                </div>
                <p className="text-sm text-muted-foreground">No chat history yet</p>
                <p className="text-xs text-muted-foreground/60 mt-1">
                  Start a conversation to see it here
                </p>
              </div>
            ) : (
              <>
                {renderGroup("Today", groupedSessions.today)}
                {renderGroup("Yesterday", groupedSessions.yesterday)}
                {renderGroup("This Week", groupedSessions.thisWeek)}
                {renderGroup("Older", groupedSessions.older)}
              </>
            )}
          </div>
        </ScrollArea>
      </SheetContent>
    </Sheet>
  );
}
