import { useState } from "react";
import { 
  File, 
  Folder, 
  FolderOpen, 
  ChevronRight, 
  ChevronDown,
  Plus,
  FolderPlus,
  Trash2,
  Edit2,
  MoreHorizontal
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { ScrollArea } from "@/components/ui/scroll-area";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from "@/components/ui/dialog";
import { cn } from "@/lib/utils";
import { FileTreeNode, ProjectFile } from "@/hooks/useProjectFiles";

interface FileTreeProps {
  files: FileTreeNode[];
  selectedFile: ProjectFile | null;
  onSelectFile: (file: ProjectFile) => void;
  onCreateFile: (name: string, parentPath: string | null, isDirectory: boolean) => void;
  onRenameFile: (fileId: string, newName: string) => void;
  onDeleteFile: (fileId: string) => void;
}

const FILE_ICONS: Record<string, string> = {
  html: "🌐",
  css: "🎨",
  javascript: "⚡",
  typescript: "💙",
  typescriptreact: "⚛️",
  javascriptreact: "⚛️",
  json: "📋",
  markdown: "📝",
  directory: "📁"
};

function FileTreeItem({ 
  node, 
  depth = 0,
  selectedFile,
  expandedFolders,
  onToggleFolder,
  onSelectFile,
  onCreateFile,
  onRenameFile,
  onDeleteFile
}: { 
  node: FileTreeNode;
  depth?: number;
  selectedFile: ProjectFile | null;
  expandedFolders: Set<string>;
  onToggleFolder: (path: string) => void;
  onSelectFile: (file: ProjectFile) => void;
  onCreateFile: (name: string, parentPath: string | null, isDirectory: boolean) => void;
  onRenameFile: (fileId: string, newName: string) => void;
  onDeleteFile: (fileId: string) => void;
}) {
  const isExpanded = expandedFolders.has(node.file_path);
  const isSelected = selectedFile?.id === node.id;
  const icon = FILE_ICONS[node.file_type] || (node.is_directory ? "📁" : "📄");

  const handleClick = () => {
    if (node.is_directory) {
      onToggleFolder(node.file_path);
    } else {
      onSelectFile(node);
    }
  };

  return (
    <div>
      <div
        className={cn(
          "group flex items-center gap-1 px-2 py-1 rounded-md cursor-pointer text-sm",
          "hover:bg-muted/50 transition-colors",
          isSelected && "bg-primary/10 text-primary"
        )}
        style={{ paddingLeft: `${depth * 12 + 8}px` }}
        onClick={handleClick}
      >
        {node.is_directory && (
          <span className="w-4 h-4 flex items-center justify-center text-muted-foreground">
            {isExpanded ? <ChevronDown className="w-3 h-3" /> : <ChevronRight className="w-3 h-3" />}
          </span>
        )}
        {!node.is_directory && <span className="w-4" />}
        
        <span className="text-xs">{icon}</span>
        <span className="flex-1 truncate">{node.file_name}</span>
        
        <DropdownMenu>
          <DropdownMenuTrigger asChild onClick={(e) => e.stopPropagation()}>
            <Button 
              variant="ghost" 
              size="icon" 
              className="h-5 w-5 opacity-0 group-hover:opacity-100"
            >
              <MoreHorizontal className="w-3 h-3" />
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end" className="w-40 bg-popover">
            {node.is_directory && (
              <>
                <DropdownMenuItem onClick={() => onCreateFile("", node.file_path, false)}>
                  <Plus className="w-3 h-3 mr-2" />
                  New File
                </DropdownMenuItem>
                <DropdownMenuItem onClick={() => onCreateFile("", node.file_path, true)}>
                  <FolderPlus className="w-3 h-3 mr-2" />
                  New Folder
                </DropdownMenuItem>
                <DropdownMenuSeparator />
              </>
            )}
            <DropdownMenuItem onClick={() => onRenameFile(node.id, node.file_name)}>
              <Edit2 className="w-3 h-3 mr-2" />
              Rename
            </DropdownMenuItem>
            <DropdownMenuItem 
              onClick={() => onDeleteFile(node.id)}
              className="text-destructive focus:text-destructive"
            >
              <Trash2 className="w-3 h-3 mr-2" />
              Delete
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </div>
      
      {node.is_directory && isExpanded && node.children.length > 0 && (
        <div>
          {node.children.map(child => (
            <FileTreeItem
              key={child.id}
              node={child}
              depth={depth + 1}
              selectedFile={selectedFile}
              expandedFolders={expandedFolders}
              onToggleFolder={onToggleFolder}
              onSelectFile={onSelectFile}
              onCreateFile={onCreateFile}
              onRenameFile={onRenameFile}
              onDeleteFile={onDeleteFile}
            />
          ))}
        </div>
      )}
    </div>
  );
}

export function FileTree({ 
  files, 
  selectedFile,
  onSelectFile,
  onCreateFile,
  onRenameFile,
  onDeleteFile
}: FileTreeProps) {
  const [expandedFolders, setExpandedFolders] = useState<Set<string>>(new Set(["src"]));
  const [showNewDialog, setShowNewDialog] = useState(false);
  const [newItemType, setNewItemType] = useState<"file" | "folder">("file");
  const [newItemParent, setNewItemParent] = useState<string | null>(null);
  const [newItemName, setNewItemName] = useState("");
  const [renameDialogOpen, setRenameDialogOpen] = useState(false);
  const [renameTarget, setRenameTarget] = useState<{ id: string; name: string } | null>(null);

  const toggleFolder = (path: string) => {
    setExpandedFolders(prev => {
      const next = new Set(prev);
      if (next.has(path)) {
        next.delete(path);
      } else {
        next.add(path);
      }
      return next;
    });
  };

  const handleCreateRequest = (name: string, parentPath: string | null, isDirectory: boolean) => {
    setNewItemType(isDirectory ? "folder" : "file");
    setNewItemParent(parentPath);
    setNewItemName("");
    setShowNewDialog(true);
  };

  const handleRenameRequest = (fileId: string, currentName: string) => {
    setRenameTarget({ id: fileId, name: currentName });
    setRenameDialogOpen(true);
  };

  const handleCreateSubmit = () => {
    if (newItemName.trim()) {
      onCreateFile(newItemName.trim(), newItemParent, newItemType === "folder");
      setShowNewDialog(false);
    }
  };

  const handleRenameSubmit = () => {
    if (renameTarget && renameTarget.name.trim()) {
      onRenameFile(renameTarget.id, renameTarget.name.trim());
      setRenameDialogOpen(false);
      setRenameTarget(null);
    }
  };

  return (
    <div className="h-full flex flex-col bg-background">
      {/* Header */}
      <div className="shrink-0 p-2 border-b border-border flex items-center justify-between">
        <span className="text-xs font-medium text-muted-foreground uppercase tracking-wider">
          Explorer
        </span>
        <div className="flex items-center gap-0.5">
          <Button 
            variant="ghost" 
            size="icon" 
            className="h-6 w-6"
            onClick={() => handleCreateRequest("", null, false)}
          >
            <Plus className="w-3.5 h-3.5" />
          </Button>
          <Button 
            variant="ghost" 
            size="icon" 
            className="h-6 w-6"
            onClick={() => handleCreateRequest("", null, true)}
          >
            <FolderPlus className="w-3.5 h-3.5" />
          </Button>
        </div>
      </div>

      {/* File Tree */}
      <ScrollArea className="flex-1">
        <div className="p-1">
          {files.length === 0 ? (
            <div className="text-center py-8 text-muted-foreground text-sm">
              <Folder className="w-8 h-8 mx-auto mb-2 opacity-50" />
              <p>No files yet</p>
              <Button 
                variant="link" 
                size="sm" 
                className="mt-2"
                onClick={() => handleCreateRequest("", null, false)}
              >
                Create a file
              </Button>
            </div>
          ) : (
            files.map(node => (
              <FileTreeItem
                key={node.id}
                node={node}
                selectedFile={selectedFile}
                expandedFolders={expandedFolders}
                onToggleFolder={toggleFolder}
                onSelectFile={onSelectFile}
                onCreateFile={handleCreateRequest}
                onRenameFile={handleRenameRequest}
                onDeleteFile={onDeleteFile}
              />
            ))
          )}
        </div>
      </ScrollArea>

      {/* New File/Folder Dialog */}
      <Dialog open={showNewDialog} onOpenChange={setShowNewDialog}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>
              Create New {newItemType === "folder" ? "Folder" : "File"}
            </DialogTitle>
          </DialogHeader>
          <div className="py-4">
            <Input
              placeholder={newItemType === "folder" ? "folder-name" : "filename.ext"}
              value={newItemName}
              onChange={(e) => setNewItemName(e.target.value)}
              onKeyDown={(e) => e.key === "Enter" && handleCreateSubmit()}
              autoFocus
            />
            {newItemParent && (
              <p className="text-xs text-muted-foreground mt-2">
                Creating in: {newItemParent}/
              </p>
            )}
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setShowNewDialog(false)}>
              Cancel
            </Button>
            <Button onClick={handleCreateSubmit} disabled={!newItemName.trim()}>
              Create
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Rename Dialog */}
      <Dialog open={renameDialogOpen} onOpenChange={setRenameDialogOpen}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Rename</DialogTitle>
          </DialogHeader>
          <div className="py-4">
            <Input
              value={renameTarget?.name || ""}
              onChange={(e) => setRenameTarget(prev => prev ? { ...prev, name: e.target.value } : null)}
              onKeyDown={(e) => e.key === "Enter" && handleRenameSubmit()}
              autoFocus
            />
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setRenameDialogOpen(false)}>
              Cancel
            </Button>
            <Button onClick={handleRenameSubmit} disabled={!renameTarget?.name.trim()}>
              Rename
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
