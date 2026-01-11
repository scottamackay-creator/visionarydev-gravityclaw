import { useState, useEffect, useCallback } from "react";
import { MonacoEditor } from "./MonacoEditor";
import { FileTree } from "./FileTree";
import { useProjectFiles, ProjectFile } from "@/hooks/useProjectFiles";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { 
  Save, 
  X, 
  Play, 
  RefreshCw, 
  Code,
  Eye,
  PanelLeftClose,
  PanelLeft
} from "lucide-react";
import { cn } from "@/lib/utils";
import { useToast } from "@/hooks/use-toast";

interface CodeEditorPanelProps {
  projectId: string | null;
  onPreviewUpdate?: (html: string, css: string, js: string) => void;
}

interface OpenTab {
  file: ProjectFile;
  isDirty: boolean;
  content: string;
}

export function CodeEditorPanel({ projectId, onPreviewUpdate }: CodeEditorPanelProps) {
  const { 
    fileTree, 
    selectedFile, 
    setSelectedFile, 
    createFile, 
    updateFile, 
    renameFile, 
    deleteFile,
    initializeDefaultFiles,
    loading 
  } = useProjectFiles(projectId);

  const [openTabs, setOpenTabs] = useState<OpenTab[]>([]);
  const [activeTabId, setActiveTabId] = useState<string | null>(null);
  const [showFileTree, setShowFileTree] = useState(true);
  const { toast } = useToast();

  // Initialize default files if project is empty
  useEffect(() => {
    if (projectId && fileTree.length === 0 && !loading) {
      initializeDefaultFiles();
    }
  }, [projectId, fileTree.length, loading, initializeDefaultFiles]);

  // Open file in tab when selected
  useEffect(() => {
    if (selectedFile && !selectedFile.is_directory) {
      const existingTab = openTabs.find(t => t.file.id === selectedFile.id);
      if (!existingTab) {
        setOpenTabs(prev => [...prev, { 
          file: selectedFile, 
          isDirty: false,
          content: selectedFile.content || ""
        }]);
      }
      setActiveTabId(selectedFile.id);
    }
  }, [selectedFile]);

  const activeTab = openTabs.find(t => t.file.id === activeTabId);

  const handleContentChange = useCallback((content: string) => {
    if (!activeTabId) return;
    
    setOpenTabs(prev => prev.map(tab => 
      tab.file.id === activeTabId 
        ? { ...tab, content, isDirty: content !== tab.file.content }
        : tab
    ));
  }, [activeTabId]);

  const handleSave = useCallback(async () => {
    if (!activeTab || !activeTab.isDirty) return;

    const success = await updateFile(activeTab.file.id, activeTab.content);
    if (success) {
      setOpenTabs(prev => prev.map(tab =>
        tab.file.id === activeTabId
          ? { ...tab, isDirty: false, file: { ...tab.file, content: tab.content } }
          : tab
      ));
      toast({ title: "File saved", description: activeTab.file.file_name });
    }
  }, [activeTab, activeTabId, updateFile, toast]);

  const handleCloseTab = (fileId: string, e?: React.MouseEvent) => {
    e?.stopPropagation();
    const tab = openTabs.find(t => t.file.id === fileId);
    
    if (tab?.isDirty) {
      // Could add a confirmation dialog here
    }

    setOpenTabs(prev => prev.filter(t => t.file.id !== fileId));
    
    if (activeTabId === fileId) {
      const remaining = openTabs.filter(t => t.file.id !== fileId);
      setActiveTabId(remaining.length > 0 ? remaining[remaining.length - 1].file.id : null);
    }
  };

  const handleRunPreview = useCallback(() => {
    // Gather HTML, CSS, JS from open files
    let html = "";
    let css = "";
    let js = "";

    openTabs.forEach(tab => {
      const content = tab.content;
      switch (tab.file.file_type) {
        case 'html':
          html = content;
          break;
        case 'css':
          css += content + "\n";
          break;
        case 'javascript':
          js += content + "\n";
          break;
      }
    });

    onPreviewUpdate?.(html, css, js);
    toast({ title: "Preview updated" });
  }, [openTabs, onPreviewUpdate, toast]);

  const handleCreateFile = async (name: string, parentPath: string | null, isDirectory: boolean) => {
    if (!name) return;
    await createFile(name, parentPath, "", isDirectory);
  };

  const handleRenameFile = async (fileId: string, newName: string) => {
    await renameFile(fileId, newName);
  };

  const handleDeleteFile = async (fileId: string) => {
    await deleteFile(fileId);
    handleCloseTab(fileId);
  };

  if (!projectId) {
    return (
      <div className="h-full flex items-center justify-center bg-background text-muted-foreground">
        <div className="text-center">
          <Code className="w-12 h-12 mx-auto mb-3 opacity-50" />
          <p className="font-medium">No Project Selected</p>
          <p className="text-sm mt-1">Select or create a project to start coding</p>
        </div>
      </div>
    );
  }

  return (
    <div className="h-full flex bg-background">
      {/* File Tree Sidebar */}
      {showFileTree && (
        <div className="w-56 shrink-0 border-r border-border">
          <FileTree
            files={fileTree}
            selectedFile={selectedFile}
            onSelectFile={setSelectedFile}
            onCreateFile={handleCreateFile}
            onRenameFile={handleRenameFile}
            onDeleteFile={handleDeleteFile}
          />
        </div>
      )}

      {/* Editor Area */}
      <div className="flex-1 flex flex-col min-w-0">
        {/* Tab Bar */}
        <div className="shrink-0 border-b border-border bg-card/30 flex items-center">
          <Button
            variant="ghost"
            size="icon"
            className="h-8 w-8 shrink-0"
            onClick={() => setShowFileTree(!showFileTree)}
          >
            {showFileTree ? <PanelLeftClose className="w-4 h-4" /> : <PanelLeft className="w-4 h-4" />}
          </Button>

          <div className="flex-1 flex items-center overflow-x-auto">
            {openTabs.map(tab => (
              <div
                key={tab.file.id}
                className={cn(
                  "flex items-center gap-1 px-3 py-1.5 border-r border-border cursor-pointer",
                  "hover:bg-muted/50 transition-colors text-sm",
                  activeTabId === tab.file.id && "bg-background border-b-2 border-b-primary"
                )}
                onClick={() => setActiveTabId(tab.file.id)}
              >
                <span className={cn(tab.isDirty && "text-primary")}>
                  {tab.file.file_name}
                </span>
                {tab.isDirty && <span className="w-1.5 h-1.5 rounded-full bg-primary" />}
                <button
                  className="ml-1 p-0.5 hover:bg-muted rounded"
                  onClick={(e) => handleCloseTab(tab.file.id, e)}
                >
                  <X className="w-3 h-3" />
                </button>
              </div>
            ))}
          </div>

          <div className="shrink-0 flex items-center gap-1 px-2">
            <Button
              variant="ghost"
              size="sm"
              className="h-7 gap-1"
              onClick={handleSave}
              disabled={!activeTab?.isDirty}
            >
              <Save className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Save</span>
            </Button>
            <Button
              variant="ghost"
              size="sm"
              className="h-7 gap-1"
              onClick={handleRunPreview}
            >
              <Play className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Run</span>
            </Button>
          </div>
        </div>

        {/* Editor Content */}
        <div className="flex-1 min-h-0">
          {activeTab ? (
            <MonacoEditor
              value={activeTab.content}
              language={activeTab.file.file_type}
              onChange={handleContentChange}
              onSave={handleSave}
            />
          ) : (
            <div className="h-full flex items-center justify-center text-muted-foreground">
              <div className="text-center">
                <Code className="w-10 h-10 mx-auto mb-2 opacity-50" />
                <p className="text-sm">Select a file to edit</p>
              </div>
            </div>
          )}
        </div>

        {/* Status Bar */}
        {activeTab && (
          <div className="shrink-0 border-t border-border px-3 py-1 bg-card/20 flex items-center justify-between text-xs text-muted-foreground">
            <div className="flex items-center gap-3">
              <span>{activeTab.file.file_path}</span>
              <Badge variant="outline" className="text-[10px] py-0">
                {activeTab.file.file_type}
              </Badge>
            </div>
            <div className="flex items-center gap-3">
              <span>{activeTab.content.split('\n').length} lines</span>
              <span>{activeTab.content.length} chars</span>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
