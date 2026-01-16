import { useState, useCallback, useEffect } from "react";
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Separator } from "@/components/ui/separator";
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import {
  RotateCcw,
  Clock,
  Palette,
  Code,
  Layout,
  FileText,
  Volume2,
  VolumeX,
  Eye,
  Undo2,
  Trash2,
  ChevronRight,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { formatDistanceToNow } from "date-fns";
import { motion, AnimatePresence } from "framer-motion";
import { useSpeechSynthesis } from "@/hooks/useSpeechSynthesis";
import type { Json } from "@/integrations/supabase/types";

interface ChangeEntry {
  id: string;
  command: string;
  command_type: string;
  ai_description?: string | null;
  description?: string | null;
  change_type?: string | null;
  before_state: Json | null;
  after_state: Json | null;
  executed_at: string;
  affected_elements?: Json | null;
}

export interface GrokRewindPanelProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  // Either provide projectId (and we load data internally)
  projectId?: string;
  // Or provide the data externally
  changes?: ChangeEntry[];
  loading?: boolean;
  onUndo?: (changeId: string) => Promise<void>;
  onPreview?: (change: ChangeEntry) => void;
  onClearHistory?: () => void;
  grokSpeaksEnabled?: boolean;
}

const CHANGE_TYPE_ICONS: Record<string, React.ElementType> = {
  style: Palette,
  layout: Layout,
  content: FileText,
  code: Code,
  modification: Code,
};

const CHANGE_TYPE_COLORS: Record<string, string> = {
  style: "text-pink-500 bg-pink-500/10",
  layout: "text-blue-500 bg-blue-500/10",
  content: "text-green-500 bg-green-500/10",
  code: "text-purple-500 bg-purple-500/10",
  modification: "text-orange-500 bg-orange-500/10",
};

export function GrokRewindPanel({
  open,
  onOpenChange,
  projectId,
  changes: externalChanges,
  loading: externalLoading,
  onUndo: externalOnUndo,
  onPreview,
  onClearHistory,
  grokSpeaksEnabled = true,
}: GrokRewindPanelProps) {
  const [undoingId, setUndoingId] = useState<string | null>(null);
  const [previewingId, setPreviewingId] = useState<string | null>(null);
  const [internalChanges, setInternalChanges] = useState<ChangeEntry[]>([]);
  const [internalLoading, setInternalLoading] = useState(false);
  const { speak, isSpeaking, stop } = useSpeechSynthesis();

  // Use external data if provided, otherwise use internal state
  const changes = externalChanges ?? internalChanges;
  const loading = externalLoading ?? internalLoading;

  // Load changes when panel opens and we have a projectId
  useEffect(() => {
    if (open && projectId && !externalChanges) {
      loadChanges();
    }
  }, [open, projectId]);

  const loadChanges = async () => {
    if (!projectId) return;
    setInternalLoading(true);
    try {
      const { supabase } = await import("@/integrations/supabase/client");
      const { data, error } = await supabase
        .from("command_history")
        .select("*")
        .eq("project_id", projectId)
        .order("executed_at", { ascending: false })
        .limit(20);

      if (error) throw error;
      setInternalChanges((data as ChangeEntry[]) || []);
    } catch (err) {
      console.error("Failed to load changes:", err);
    } finally {
      setInternalLoading(false);
    }
  };

  const handleUndo = useCallback(async (change: ChangeEntry) => {
    setUndoingId(change.id);
    try {
      if (externalOnUndo) {
        await externalOnUndo(change.id);
      }
      if (grokSpeaksEnabled) {
        speak(`Undid: ${change.ai_description || change.description || change.command}`);
      }
    } finally {
      setUndoingId(null);
    }
  }, [externalOnUndo, grokSpeaksEnabled, speak]);

  const handleSpeakChanges = useCallback(() => {
    if (changes.length === 0) {
      speak("No recent changes to report.");
      return;
    }

    const recentChanges = changes.slice(0, 3);
    const descriptions = recentChanges
      .map(
        (c, i) =>
          `Change ${i + 1}: ${c.ai_description || c.description || c.command}`
      )
      .join(". ");

    speak(`Here are your ${Math.min(changes.length, 3)} most recent changes. ${descriptions}`);
  }, [changes, speak]);

  const getChangeIcon = (change: ChangeEntry) => {
    const type = change.change_type || "modification";
    return CHANGE_TYPE_ICONS[type] || Code;
  };

  const getChangeColor = (change: ChangeEntry) => {
    const type = change.change_type || "modification";
    return CHANGE_TYPE_COLORS[type] || CHANGE_TYPE_COLORS.modification;
  };

  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent className="w-full max-w-[400px] sm:max-w-[500px] flex flex-col">
        <SheetHeader className="shrink-0">
          <div className="flex items-center justify-between">
            <SheetTitle className="flex items-center gap-2">
              <RotateCcw className="w-5 h-5 text-primary" />
              Grok Rewind
            </SheetTitle>
            <div className="flex items-center gap-1">
              <TooltipProvider>
                <Tooltip>
                  <TooltipTrigger asChild>
                    <Button
                      variant="ghost"
                      size="icon"
                      className="h-8 w-8"
                      onClick={isSpeaking ? stop : handleSpeakChanges}
                    >
                      {isSpeaking ? (
                        <VolumeX className="w-4 h-4" />
                      ) : (
                        <Volume2 className="w-4 h-4" />
                      )}
                    </Button>
                  </TooltipTrigger>
                  <TooltipContent>
                    {isSpeaking ? "Stop speaking" : "Speak changes"}
                  </TooltipContent>
                </Tooltip>
              </TooltipProvider>

              {onClearHistory && changes.length > 0 && (
                <TooltipProvider>
                  <Tooltip>
                    <TooltipTrigger asChild>
                      <Button
                        variant="ghost"
                        size="icon"
                        className="h-8 w-8 text-destructive hover:text-destructive"
                        onClick={onClearHistory}
                      >
                        <Trash2 className="w-4 h-4" />
                      </Button>
                    </TooltipTrigger>
                    <TooltipContent>Clear history</TooltipContent>
                  </Tooltip>
                </TooltipProvider>
              )}
            </div>
          </div>
          <SheetDescription>
            Review and undo recent changes. Grok remembers everything.
          </SheetDescription>
        </SheetHeader>

        <Separator className="my-3" />

        <ScrollArea className="flex-1 -mx-6 px-6">
          {loading ? (
            <div className="flex items-center justify-center py-8">
              <div className="animate-spin rounded-full h-6 w-6 border-b-2 border-primary" />
            </div>
          ) : changes.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-12 text-center">
              <Clock className="w-12 h-12 text-muted-foreground/30 mb-3" />
              <p className="text-sm text-muted-foreground">No changes yet</p>
              <p className="text-xs text-muted-foreground/60">
                Changes will appear here as you build
              </p>
            </div>
          ) : (
            <div className="space-y-2">
              <AnimatePresence>
                {changes.map((change, index) => {
                  const Icon = getChangeIcon(change);
                  const colorClass = getChangeColor(change);
                  const isUndoing = undoingId === change.id;
                  const isPreviewing = previewingId === change.id;

                  return (
                    <motion.div
                      key={change.id}
                      initial={{ opacity: 0, x: -20 }}
                      animate={{ opacity: 1, x: 0 }}
                      exit={{ opacity: 0, x: 20 }}
                      transition={{ delay: index * 0.05 }}
                      className={cn(
                        "group relative rounded-lg border border-border/50 bg-card/50 p-3 transition-all",
                        "hover:border-primary/30 hover:bg-card",
                        isPreviewing && "ring-2 ring-primary"
                      )}
                    >
                      <div className="flex items-start gap-3">
                        <div
                          className={cn(
                            "shrink-0 w-8 h-8 rounded-lg flex items-center justify-center",
                            colorClass
                          )}
                        >
                          <Icon className="w-4 h-4" />
                        </div>

                        <div className="flex-1 min-w-0">
                          <p className="text-sm font-medium leading-tight">
                            {change.ai_description ||
                              change.description ||
                              change.command}
                          </p>
                          <div className="flex items-center gap-2 mt-1">
                            <Badge
                              variant="outline"
                              className="text-[10px] px-1.5 py-0"
                            >
                              {change.change_type || change.command_type}
                            </Badge>
                            <span className="text-[10px] text-muted-foreground">
                              {formatDistanceToNow(new Date(change.executed_at), {
                                addSuffix: true,
                              })}
                            </span>
                          </div>
                        </div>

                        <div className="flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                          {onPreview && (
                            <TooltipProvider>
                              <Tooltip>
                                <TooltipTrigger asChild>
                                  <Button
                                    variant="ghost"
                                    size="icon"
                                    className="h-7 w-7"
                                    onClick={() => {
                                      setPreviewingId(
                                        isPreviewing ? null : change.id
                                      );
                                      onPreview(change);
                                    }}
                                  >
                                    <Eye className="w-3.5 h-3.5" />
                                  </Button>
                                </TooltipTrigger>
                                <TooltipContent>Preview</TooltipContent>
                              </Tooltip>
                            </TooltipProvider>
                          )}

                          <TooltipProvider>
                            <Tooltip>
                              <TooltipTrigger asChild>
                                <Button
                                  variant="ghost"
                                  size="icon"
                                  className="h-7 w-7"
                                  disabled={isUndoing}
                                  onClick={() => handleUndo(change)}
                                >
                                  {isUndoing ? (
                                    <div className="animate-spin rounded-full h-3.5 w-3.5 border-b-2 border-current" />
                                  ) : (
                                    <Undo2 className="w-3.5 h-3.5" />
                                  )}
                                </Button>
                              </TooltipTrigger>
                              <TooltipContent>Undo this</TooltipContent>
                            </Tooltip>
                          </TooltipProvider>
                        </div>
                      </div>
                    </motion.div>
                  );
                })}
              </AnimatePresence>
            </div>
          )}
        </ScrollArea>

        <Separator className="my-3" />

        <div className="shrink-0 flex items-center gap-2">
          <Button
            variant="outline"
            size="sm"
            className="flex-1 gap-2"
            disabled={changes.length === 0 || loading}
            onClick={() => changes[0] && handleUndo(changes[0])}
          >
            <Undo2 className="w-4 h-4" />
            Undo Last
          </Button>
          <Button
            variant="ghost"
            size="sm"
            className="gap-2 text-muted-foreground"
            onClick={() => onOpenChange(false)}
          >
            Done
            <ChevronRight className="w-4 h-4" />
          </Button>
        </div>
      </SheetContent>
    </Sheet>
  );
}
