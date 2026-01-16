import React, { useState, useEffect, useRef, memo } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { 
  History, 
  RotateCcw, 
  Check, 
  X, 
  Clock, 
  ChevronDown,
  ChevronUp,
  Loader2
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Badge } from "@/components/ui/badge";
import { 
  Collapsible, 
  CollapsibleContent, 
  CollapsibleTrigger 
} from "@/components/ui/collapsible";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";
import { cn } from "@/lib/utils";

// Memoized change item to prevent unnecessary re-renders
const ChangeItem = memo(function ChangeItem({ 
  change, 
  isExpanded, 
  onToggle, 
  isRollingBack,
  onRollback,
  getStatusIcon 
}: {
  change: Change;
  isExpanded: boolean;
  onToggle: (open: boolean) => void;
  isRollingBack: boolean;
  onRollback: (change: Change) => void;
  getStatusIcon: (status: string) => React.ReactNode;
}) {
  return (
    <Collapsible open={isExpanded} onOpenChange={onToggle}>
      <div
        className={cn(
          "border rounded-lg overflow-hidden change-item-enter",
          change.status === "deployed" && "border-green-500/30",
          change.status === "failed" && "border-destructive/30"
        )}
      >
        <CollapsibleTrigger asChild>
          <button className="w-full p-3 flex items-center justify-between text-left hover:bg-muted/50 transition-colors">
            <div className="flex items-center gap-2 min-w-0">
              {getStatusIcon(change.status)}
              <span className="text-sm font-medium truncate">
                {change.grok_prompt || change.change_type}
              </span>
            </div>
            <div className="flex items-center gap-2 shrink-0">
              <Badge variant="outline" className="text-xs">
                {new Date(change.created_at).toLocaleTimeString()}
              </Badge>
              {isExpanded ? (
                <ChevronUp className="h-4 w-4" />
              ) : (
                <ChevronDown className="h-4 w-4" />
              )}
            </div>
          </button>
        </CollapsibleTrigger>
        
        <CollapsibleContent>
          <div className="px-3 pb-3 pt-0 space-y-2 border-t">
            {change.grok_prompt && (
              <div className="text-xs text-muted-foreground mt-2">
                <strong>Prompt:</strong> {change.grok_prompt}
              </div>
            )}
            
            <div className="flex items-center gap-2 text-xs text-muted-foreground">
              <span>Type: {change.change_type}</span>
              {change.deployed_at && (
                <span>
                  Deployed: {new Date(change.deployed_at).toLocaleString()}
                </span>
              )}
            </div>

            {change.before_content && change.status === "deployed" && (
              <Button
                variant="outline"
                size="sm"
                className="w-full mt-2"
                onClick={() => onRollback(change)}
                disabled={isRollingBack}
              >
                {isRollingBack ? (
                  <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                ) : (
                  <RotateCcw className="h-4 w-4 mr-2" />
                )}
                Rollback to Before
              </Button>
            )}
          </div>
        </CollapsibleContent>
      </div>
    </Collapsible>
  );
}, (prevProps, nextProps) => {
  // Custom comparison - only re-render if meaningful props changed
  return prevProps.change.id === nextProps.change.id &&
         prevProps.change.status === nextProps.change.status &&
         prevProps.isExpanded === nextProps.isExpanded &&
         prevProps.isRollingBack === nextProps.isRollingBack;
});

interface Change {
  id: string;
  change_type: string;
  grok_prompt: string | null;
  deployed_at: string | null;
  status: string;
  before_content: {
    html?: string;
    css?: string;
    js?: string;
  } | null;
  after_content: {
    html?: string;
    css?: string;
    js?: string;
  } | null;
  created_at: string;
}

interface LiveChangeHistoryProps {
  projectId: string;
  sessionId?: string;
  onRollback?: (change: Change) => void;
}

export function LiveChangeHistory({ 
  projectId, 
  sessionId,
  onRollback 
}: LiveChangeHistoryProps) {
  const [changes, setChanges] = useState<Change[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [expandedId, setExpandedId] = useState<string | null>(null);
  const [isRollingBack, setIsRollingBack] = useState<string | null>(null);
  
  // Track change IDs to prevent duplicates
  const changeIdsRef = useRef<Set<string>>(new Set());

  useEffect(() => {
    const loadChanges = async () => {
      setIsLoading(true);
      
      let query = supabase
        .from("live_edit_changes")
        .select("*")
        .eq("project_id", projectId)
        .order("created_at", { ascending: false })
        .limit(20);
      
      if (sessionId) {
        query = query.eq("session_id", sessionId);
      }

      const { data, error } = await query;
      
      if (error) {
        console.error("Error loading changes:", error);
      } else {
        const loadedChanges = (data || []) as unknown as Change[];
        changeIdsRef.current = new Set(loadedChanges.map(c => c.id));
        setChanges(loadedChanges);
      }
      
      setIsLoading(false);
    };

    loadChanges();

    // Subscribe to realtime updates with deduplication
    const channel = supabase
      .channel(`live_edit_changes_${projectId}`)
      .on(
        "postgres_changes",
        {
          event: "INSERT",
          schema: "public",
          table: "live_edit_changes",
          filter: `project_id=eq.${projectId}`,
        },
        (payload) => {
          const newChange = payload.new as Change;
          // Prevent duplicates
          if (!changeIdsRef.current.has(newChange.id)) {
            changeIdsRef.current.add(newChange.id);
            setChanges(prev => [newChange, ...prev]);
          }
        }
      )
      .on(
        "postgres_changes",
        {
          event: "UPDATE",
          schema: "public",
          table: "live_edit_changes",
          filter: `project_id=eq.${projectId}`,
        },
        (payload) => {
          const updatedChange = payload.new as Change;
          setChanges(prev => 
            prev.map(c => c.id === updatedChange.id ? updatedChange : c)
          );
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [projectId, sessionId]);

  const handleRollback = async (change: Change) => {
    if (!change.before_content) {
      toast.error("Cannot rollback: no previous state available");
      return;
    }

    setIsRollingBack(change.id);

    try {
      // Update project with before content
      const { error } = await supabase
        .from("projects")
        .update({
          html_content: change.before_content.html,
          css_content: change.before_content.css,
          js_content: change.before_content.js,
          updated_at: new Date().toISOString(),
        })
        .eq("id", projectId);

      if (error) throw error;

      // Log rollback
      await supabase.from("audit_logs").insert({
        action: "live_edit_rollback",
        resource_type: "project",
        resource_id: projectId,
        metadata: { rolled_back_change_id: change.id },
      });

      toast.success("Rolled back successfully");
      
      if (onRollback) {
        onRollback(change);
      }
    } catch (error) {
      console.error("Rollback error:", error);
      toast.error("Rollback failed");
    } finally {
      setIsRollingBack(null);
    }
  };

  const getStatusIcon = (status: string) => {
    switch (status) {
      case "deployed":
        return <Check className="h-3 w-3 text-green-500" />;
      case "failed":
        return <X className="h-3 w-3 text-destructive" />;
      case "deploying":
        return <Loader2 className="h-3 w-3 animate-spin text-primary" />;
      default:
        return <Clock className="h-3 w-3 text-muted-foreground" />;
    }
  };

  if (isLoading) {
    return (
      <div className="flex items-center justify-center p-8 text-muted-foreground">
        <Loader2 className="h-5 w-5 animate-spin mr-2" />
        Loading history...
      </div>
    );
  }

  if (changes.length === 0) {
    return (
      <div className="text-center p-8 text-muted-foreground">
        <History className="h-8 w-8 mx-auto mb-2 opacity-50" />
        <p className="text-sm">No changes yet</p>
      </div>
    );
  }

  return (
    <ScrollArea className="h-[300px]">
      <div className="space-y-2 p-2">
        <AnimatePresence>
          {changes.map((change, index) => (
            <motion.div
              key={change.id}
              initial={{ opacity: 0, y: -10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -10 }}
              transition={{ delay: index * 0.05 }}
            >
              <ChangeItem
                change={change}
                isExpanded={expandedId === change.id}
                onToggle={(open) => setExpandedId(open ? change.id : null)}
                isRollingBack={isRollingBack === change.id}
                onRollback={handleRollback}
                getStatusIcon={getStatusIcon}
              />
            </motion.div>
          ))}
        </AnimatePresence>
      </div>
    </ScrollArea>
  );
}
