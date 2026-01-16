import { useState, useEffect } from "react";
import { useProjectVersions } from "@/hooks/useProjectVersions";
import { Button } from "@/components/ui/button";
import { ScrollArea } from "@/components/ui/scroll-area";
import { 
  History, 
  RotateCcw, 
  Trash2, 
  Save,
  ChevronDown,
  ChevronUp,
  Clock,
  GitBranch
} from "lucide-react";
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from "@/components/ui/sheet";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";
import { format } from "date-fns";

interface VersionHistoryPanelProps {
  projectId: string;
  currentHtml?: string;
  onRestore: (html: string) => void;
}

export function VersionHistoryPanel({ 
  projectId, 
  currentHtml,
  onRestore 
}: VersionHistoryPanelProps) {
  const [open, setOpen] = useState(false);
  const [showSaveForm, setShowSaveForm] = useState(false);
  const [saveName, setSaveName] = useState("");
  const [saveDescription, setSaveDescription] = useState("");

  const {
    versions,
    loading,
    creating,
    fetchVersions,
    createVersion,
    restoreVersion,
    deleteVersion,
  } = useProjectVersions(projectId);

  useEffect(() => {
    if (open) {
      fetchVersions();
    }
  }, [open, fetchVersions]);

  const handleSaveVersion = async () => {
    if (!saveName.trim() || !currentHtml) return;

    await createVersion({
      projectId,
      versionName: saveName.trim(),
      description: saveDescription.trim() || undefined,
      htmlContent: currentHtml,
      isAutoSave: false,
    });

    setSaveName("");
    setSaveDescription("");
    setShowSaveForm(false);
  };

  const handleRestore = async (version: any) => {
    const success = await restoreVersion(version);
    if (success && version.html_content) {
      onRestore(version.html_content);
      setOpen(false);
    }
  };

  return (
    <Sheet open={open} onOpenChange={setOpen}>
      <SheetTrigger asChild>
        <Button variant="outline" size="sm" className="gap-2">
          <History className="w-4 h-4" />
          <span className="hidden sm:inline">Versions</span>
          {versions.length > 0 && (
            <Badge variant="secondary" className="ml-1 h-5 px-1.5">
              {versions.length}
            </Badge>
          )}
        </Button>
      </SheetTrigger>
      <SheetContent className="w-full max-w-[400px] sm:max-w-[540px]">
        <SheetHeader>
          <SheetTitle className="flex items-center gap-2">
            <GitBranch className="w-5 h-5" />
            Version History
          </SheetTitle>
          <SheetDescription>
            Save checkpoints and restore previous versions
          </SheetDescription>
        </SheetHeader>

        <div className="mt-6 space-y-4">
          {/* Save New Version */}
          <div className="border border-border rounded-lg p-3 bg-muted/30">
            <button
              onClick={() => setShowSaveForm(!showSaveForm)}
              className="flex items-center justify-between w-full text-left"
            >
              <div className="flex items-center gap-2">
                <Save className="w-4 h-4 text-primary" />
                <span className="font-medium text-sm">Save Current State</span>
              </div>
              {showSaveForm ? (
                <ChevronUp className="w-4 h-4 text-muted-foreground" />
              ) : (
                <ChevronDown className="w-4 h-4 text-muted-foreground" />
              )}
            </button>

            {showSaveForm && (
              <div className="mt-3 space-y-3">
                <div>
                  <Label htmlFor="version-name" className="text-xs">
                    Version Name *
                  </Label>
                  <Input
                    id="version-name"
                    placeholder="e.g., Before hero redesign"
                    value={saveName}
                    onChange={(e) => setSaveName(e.target.value)}
                    className="mt-1"
                  />
                </div>
                <div>
                  <Label htmlFor="version-desc" className="text-xs">
                    Description (optional)
                  </Label>
                  <Textarea
                    id="version-desc"
                    placeholder="What was changed or about to change..."
                    value={saveDescription}
                    onChange={(e) => setSaveDescription(e.target.value)}
                    className="mt-1 h-20 resize-none"
                  />
                </div>
                <Button
                  onClick={handleSaveVersion}
                  disabled={!saveName.trim() || !currentHtml || creating}
                  className="w-full gap-2"
                >
                  <Save className="w-4 h-4" />
                  {creating ? "Saving..." : "Save Version"}
                </Button>
              </div>
            )}
          </div>

          {/* Version List */}
          <div className="space-y-2">
            <h4 className="text-sm font-medium text-muted-foreground flex items-center gap-2">
              <Clock className="w-4 h-4" />
              Saved Versions
            </h4>

            {loading ? (
              <div className="text-center py-8 text-muted-foreground text-sm">
                Loading versions...
              </div>
            ) : versions.length === 0 ? (
              <div className="text-center py-8 text-muted-foreground text-sm border border-dashed border-border rounded-lg">
                No saved versions yet
              </div>
            ) : (
              <ScrollArea className="h-[400px]">
                <div className="space-y-2 pr-4">
                  {versions.map((version) => (
                    <div
                      key={version.id}
                      className={cn(
                        "border border-border rounded-lg p-3 transition-colors hover:border-primary/30",
                        version.is_auto_save && "border-dashed"
                      )}
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div className="flex-1 min-w-0">
                          <div className="flex items-center gap-2">
                            <span className="font-medium text-sm truncate">
                              {version.version_name}
                            </span>
                            {version.is_auto_save && (
                              <Badge variant="outline" className="text-xs">
                                Auto
                              </Badge>
                            )}
                          </div>
                          <p className="text-xs text-muted-foreground mt-0.5">
                            v{version.version_number} • {format(new Date(version.created_at), "MMM d, h:mm a")}
                          </p>
                          {version.description && (
                            <p className="text-xs text-muted-foreground mt-1 line-clamp-2">
                              {version.description}
                            </p>
                          )}
                        </div>

                        <div className="flex items-center gap-1 shrink-0">
                          <AlertDialog>
                            <AlertDialogTrigger asChild>
                              <Button variant="ghost" size="sm" className="h-8 w-8 p-0">
                                <RotateCcw className="w-4 h-4" />
                              </Button>
                            </AlertDialogTrigger>
                            <AlertDialogContent>
                              <AlertDialogHeader>
                                <AlertDialogTitle>Restore Version</AlertDialogTitle>
                                <AlertDialogDescription>
                                  This will replace your current content with "{version.version_name}". 
                                  Make sure to save your current work first!
                                </AlertDialogDescription>
                              </AlertDialogHeader>
                              <AlertDialogFooter>
                                <AlertDialogCancel>Cancel</AlertDialogCancel>
                                <AlertDialogAction onClick={() => handleRestore(version)}>
                                  Restore
                                </AlertDialogAction>
                              </AlertDialogFooter>
                            </AlertDialogContent>
                          </AlertDialog>

                          <AlertDialog>
                            <AlertDialogTrigger asChild>
                              <Button variant="ghost" size="sm" className="h-8 w-8 p-0 text-destructive hover:text-destructive">
                                <Trash2 className="w-4 h-4" />
                              </Button>
                            </AlertDialogTrigger>
                            <AlertDialogContent>
                              <AlertDialogHeader>
                                <AlertDialogTitle>Delete Version</AlertDialogTitle>
                                <AlertDialogDescription>
                                  Are you sure you want to delete "{version.version_name}"? 
                                  This cannot be undone.
                                </AlertDialogDescription>
                              </AlertDialogHeader>
                              <AlertDialogFooter>
                                <AlertDialogCancel>Cancel</AlertDialogCancel>
                                <AlertDialogAction 
                                  onClick={() => deleteVersion(version.id)}
                                  className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
                                >
                                  Delete
                                </AlertDialogAction>
                              </AlertDialogFooter>
                            </AlertDialogContent>
                          </AlertDialog>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              </ScrollArea>
            )}
          </div>
        </div>
      </SheetContent>
    </Sheet>
  );
}
