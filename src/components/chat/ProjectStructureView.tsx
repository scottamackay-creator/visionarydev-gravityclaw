import { useState } from "react";
import { ChevronRight, ChevronDown, File, Folder, FolderOpen, Download, Copy, Check } from "lucide-react";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Tooltip, TooltipContent, TooltipTrigger, TooltipProvider } from "@/components/ui/tooltip";
import { toast } from "sonner";

export interface ProjectFile {
  path: string;
  content: string;
  type: "html" | "css" | "js" | "ts" | "tsx" | "json" | "md" | "other";
}

interface FileTreeNode {
  name: string;
  path: string;
  isDirectory: boolean;
  children?: FileTreeNode[];
  content?: string;
  type?: string;
}

interface ProjectStructureViewProps {
  files: ProjectFile[];
  onFileSelect?: (file: ProjectFile) => void;
  selectedFile?: string;
  className?: string;
}

interface TreeBuildNode {
  name: string;
  path: string;
  isDirectory: boolean;
  children?: Record<string, TreeBuildNode>;
  content?: string;
  type?: string;
}

function buildFileTree(files: ProjectFile[]): FileTreeNode[] {
  const root: Record<string, TreeBuildNode> = {};

  files.forEach((file) => {
    const parts = file.path.split("/");
    let current = root;

    parts.forEach((part, index) => {
      const isLast = index === parts.length - 1;
      const currentPath = parts.slice(0, index + 1).join("/");

      if (!current[part]) {
        current[part] = {
          name: part,
          path: currentPath,
          isDirectory: !isLast,
          children: isLast ? undefined : {},
          content: isLast ? file.content : undefined,
          type: isLast ? file.type : undefined,
        };
      }

      if (!isLast && current[part].children) {
        current = current[part].children as Record<string, TreeBuildNode>;
      }
    });
  });

  function convertToArray(nodes: Record<string, TreeBuildNode>): FileTreeNode[] {
    return Object.values(nodes)
      .map((node): FileTreeNode => ({
        name: node.name,
        path: node.path,
        isDirectory: node.isDirectory,
        children: node.children ? convertToArray(node.children) : undefined,
        content: node.content,
        type: node.type,
      }))
      .sort((a, b) => {
        if (a.isDirectory && !b.isDirectory) return -1;
        if (!a.isDirectory && b.isDirectory) return 1;
        return a.name.localeCompare(b.name);
      });
  }

  return convertToArray(root);
}

function getFileIcon(type: string) {
  const iconClasses = "h-4 w-4 flex-shrink-0";
  switch (type) {
    case "html":
      return <File className={cn(iconClasses, "text-orange-400")} />;
    case "css":
      return <File className={cn(iconClasses, "text-blue-400")} />;
    case "js":
    case "ts":
    case "tsx":
      return <File className={cn(iconClasses, "text-yellow-400")} />;
    case "json":
      return <File className={cn(iconClasses, "text-green-400")} />;
    case "md":
      return <File className={cn(iconClasses, "text-muted-foreground")} />;
    default:
      return <File className={cn(iconClasses, "text-muted-foreground")} />;
  }
}

interface FileTreeItemProps {
  node: FileTreeNode;
  depth: number;
  onFileSelect?: (file: ProjectFile) => void;
  selectedPath?: string;
}

function FileTreeItem({ node, depth, onFileSelect, selectedPath }: FileTreeItemProps) {
  const [isOpen, setIsOpen] = useState(depth < 2);

  const handleClick = () => {
    if (node.isDirectory) {
      setIsOpen(!isOpen);
    } else if (onFileSelect && node.content !== undefined) {
      onFileSelect({
        path: node.path,
        content: node.content,
        type: node.type as ProjectFile["type"],
      });
    }
  };

  const isSelected = selectedPath === node.path;

  return (
    <div>
      <button
        onClick={handleClick}
        className={cn(
          "flex items-center gap-1.5 w-full px-2 py-1 text-sm rounded-md transition-colors text-left",
          "hover:bg-accent/50",
          isSelected && "bg-accent text-accent-foreground",
          !isSelected && "text-muted-foreground hover:text-foreground"
        )}
        style={{ paddingLeft: `${depth * 12 + 8}px` }}
      >
        {node.isDirectory ? (
          <>
            {isOpen ? (
              <ChevronDown className="h-3.5 w-3.5 flex-shrink-0" />
            ) : (
              <ChevronRight className="h-3.5 w-3.5 flex-shrink-0" />
            )}
            {isOpen ? (
              <FolderOpen className="h-4 w-4 flex-shrink-0 text-amber-400" />
            ) : (
              <Folder className="h-4 w-4 flex-shrink-0 text-amber-400" />
            )}
          </>
        ) : (
          <>
            <span className="w-3.5" />
            {getFileIcon(node.type || "other")}
          </>
        )}
        <span className="truncate">{node.name}</span>
      </button>

      {node.isDirectory && isOpen && node.children && (
        <div>
          {node.children.map((child) => (
            <FileTreeItem
              key={child.path}
              node={child}
              depth={depth + 1}
              onFileSelect={onFileSelect}
              selectedPath={selectedPath}
            />
          ))}
        </div>
      )}
    </div>
  );
}

export function ProjectStructureView({
  files,
  onFileSelect,
  selectedFile,
  className,
}: ProjectStructureViewProps) {
  const [copied, setCopied] = useState(false);
  const fileTree = buildFileTree(files);

  const handleDownloadAll = () => {
    // Create a simple zip-like download (individual files for now)
    files.forEach((file) => {
      const blob = new Blob([file.content], { type: "text/plain" });
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = file.path.replace(/\//g, "_");
      a.click();
      URL.revokeObjectURL(url);
    });
    toast.success(`Downloaded ${files.length} files`);
  };

  const handleCopyStructure = () => {
    const structure = files.map((f) => f.path).join("\n");
    navigator.clipboard.writeText(structure);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
    toast.success("Structure copied to clipboard");
  };

  if (files.length === 0) {
    return null;
  }

  return (
    <TooltipProvider>
      <div className={cn("border rounded-lg bg-card", className)}>
        <div className="flex items-center justify-between px-3 py-2 border-b">
          <div className="flex items-center gap-2">
            <Folder className="h-4 w-4 text-amber-400" />
            <span className="text-sm font-medium">Project Files</span>
            <span className="text-xs text-muted-foreground">({files.length})</span>
          </div>
          <div className="flex items-center gap-1">
            <Tooltip>
              <TooltipTrigger asChild>
                <Button
                  variant="ghost"
                  size="icon"
                  className="h-7 w-7"
                  onClick={handleCopyStructure}
                >
                  {copied ? (
                    <Check className="h-3.5 w-3.5 text-green-500" />
                  ) : (
                    <Copy className="h-3.5 w-3.5" />
                  )}
                </Button>
              </TooltipTrigger>
              <TooltipContent>Copy file structure</TooltipContent>
            </Tooltip>
            <Tooltip>
              <TooltipTrigger asChild>
                <Button
                  variant="ghost"
                  size="icon"
                  className="h-7 w-7"
                  onClick={handleDownloadAll}
                >
                  <Download className="h-3.5 w-3.5" />
                </Button>
              </TooltipTrigger>
              <TooltipContent>Download all files</TooltipContent>
            </Tooltip>
          </div>
        </div>

        <ScrollArea className="h-[200px]">
          <div className="p-2">
            {fileTree.map((node) => (
              <FileTreeItem
                key={node.path}
                node={node}
                depth={0}
                onFileSelect={onFileSelect}
                selectedPath={selectedFile}
              />
            ))}
          </div>
        </ScrollArea>
      </div>
    </TooltipProvider>
  );
}
