import { useState, useEffect, useCallback } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useToast } from "@/hooks/use-toast";

export interface ProjectFile {
  id: string;
  project_id: string;
  file_path: string;
  file_name: string;
  file_type: string;
  content: string | null;
  size_bytes: number;
  is_directory: boolean;
  parent_path: string | null;
  created_at: string;
  updated_at: string;
}

export interface FileTreeNode extends ProjectFile {
  children: FileTreeNode[];
  isExpanded?: boolean;
}

export function useProjectFiles(projectId: string | null) {
  const [files, setFiles] = useState<ProjectFile[]>([]);
  const [fileTree, setFileTree] = useState<FileTreeNode[]>([]);
  const [loading, setLoading] = useState(false);
  const [selectedFile, setSelectedFile] = useState<ProjectFile | null>(null);
  const { toast } = useToast();

  const buildFileTree = useCallback((files: ProjectFile[]): FileTreeNode[] => {
    const nodeMap = new Map<string, FileTreeNode>();
    const roots: FileTreeNode[] = [];

    // First pass: create nodes
    files.forEach(file => {
      nodeMap.set(file.file_path, { ...file, children: [] });
    });

    // Second pass: build tree structure
    files.forEach(file => {
      const node = nodeMap.get(file.file_path)!;
      if (file.parent_path && nodeMap.has(file.parent_path)) {
        nodeMap.get(file.parent_path)!.children.push(node);
      } else {
        roots.push(node);
      }
    });

    // Sort: directories first, then alphabetically
    const sortNodes = (nodes: FileTreeNode[]): FileTreeNode[] => {
      return nodes.sort((a, b) => {
        if (a.is_directory && !b.is_directory) return -1;
        if (!a.is_directory && b.is_directory) return 1;
        return a.file_name.localeCompare(b.file_name);
      }).map(node => ({
        ...node,
        children: sortNodes(node.children)
      }));
    };

    return sortNodes(roots);
  }, []);

  const fetchFiles = useCallback(async () => {
    if (!projectId) return;
    
    setLoading(true);
    try {
      const { data, error } = await supabase
        .from("project_files")
        .select("*")
        .eq("project_id", projectId)
        .order("file_path");

      if (error) throw error;
      
      const typedData = (data || []) as ProjectFile[];
      setFiles(typedData);
      setFileTree(buildFileTree(typedData));
    } catch (error: any) {
      toast({
        title: "Error loading files",
        description: error.message,
        variant: "destructive"
      });
    } finally {
      setLoading(false);
    }
  }, [projectId, buildFileTree, toast]);

  useEffect(() => {
    fetchFiles();
  }, [fetchFiles]);

  const createFile = async (
    fileName: string,
    parentPath: string | null = null,
    content: string = "",
    isDirectory: boolean = false
  ) => {
    if (!projectId) return null;

    const filePath = parentPath ? `${parentPath}/${fileName}` : fileName;
    const fileType = isDirectory ? "directory" : getFileType(fileName);

    try {
      const { data, error } = await supabase
        .from("project_files")
        .insert({
          project_id: projectId,
          file_path: filePath,
          file_name: fileName,
          file_type: fileType,
          content: isDirectory ? null : content,
          size_bytes: content.length,
          is_directory: isDirectory,
          parent_path: parentPath
        })
        .select()
        .single();

      if (error) throw error;

      toast({
        title: isDirectory ? "Folder created" : "File created",
        description: fileName
      });

      await fetchFiles();
      return data as ProjectFile;
    } catch (error: any) {
      toast({
        title: "Error creating file",
        description: error.message,
        variant: "destructive"
      });
      return null;
    }
  };

  const updateFile = async (fileId: string, content: string) => {
    try {
      const { error } = await supabase
        .from("project_files")
        .update({
          content,
          size_bytes: content.length,
          updated_at: new Date().toISOString()
        })
        .eq("id", fileId);

      if (error) throw error;

      // Update local state
      setFiles(prev => prev.map(f => 
        f.id === fileId ? { ...f, content, size_bytes: content.length } : f
      ));

      if (selectedFile?.id === fileId) {
        setSelectedFile(prev => prev ? { ...prev, content, size_bytes: content.length } : null);
      }

      return true;
    } catch (error: any) {
      toast({
        title: "Error saving file",
        description: error.message,
        variant: "destructive"
      });
      return false;
    }
  };

  const renameFile = async (fileId: string, newName: string) => {
    const file = files.find(f => f.id === fileId);
    if (!file) return false;

    const newPath = file.parent_path 
      ? `${file.parent_path}/${newName}` 
      : newName;

    try {
      const { error } = await supabase
        .from("project_files")
        .update({
          file_name: newName,
          file_path: newPath,
          file_type: getFileType(newName)
        })
        .eq("id", fileId);

      if (error) throw error;

      toast({ title: "File renamed", description: newName });
      await fetchFiles();
      return true;
    } catch (error: any) {
      toast({
        title: "Error renaming file",
        description: error.message,
        variant: "destructive"
      });
      return false;
    }
  };

  const deleteFile = async (fileId: string) => {
    try {
      const { error } = await supabase
        .from("project_files")
        .delete()
        .eq("id", fileId);

      if (error) throw error;

      if (selectedFile?.id === fileId) {
        setSelectedFile(null);
      }

      toast({ title: "File deleted" });
      await fetchFiles();
      return true;
    } catch (error: any) {
      toast({
        title: "Error deleting file",
        description: error.message,
        variant: "destructive"
      });
      return false;
    }
  };

  const initializeDefaultFiles = async () => {
    if (!projectId || files.length > 0) return;

    // Create default project structure
    await createFile("src", null, "", true);
    await createFile("index.html", null, `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>My Project</title>
  <link rel="stylesheet" href="styles.css">
</head>
<body>
  <div id="app">
    <h1>Hello World</h1>
    <p>Start building your project!</p>
  </div>
  <script src="main.js"></script>
</body>
</html>`);
    
    await createFile("styles.css", null, `/* Main Styles */
:root {
  --primary: #3b82f6;
  --background: #ffffff;
  --foreground: #1f2937;
}

* {
  margin: 0;
  padding: 0;
  box-sizing: border-box;
}

body {
  font-family: system-ui, -apple-system, sans-serif;
  background: var(--background);
  color: var(--foreground);
  line-height: 1.6;
}

#app {
  max-width: 1200px;
  margin: 0 auto;
  padding: 2rem;
}

h1 {
  color: var(--primary);
  margin-bottom: 1rem;
}`);

    await createFile("main.js", null, `// Main JavaScript
console.log('Project initialized!');

document.addEventListener('DOMContentLoaded', () => {
  console.log('DOM ready');
});`);
  };

  return {
    files,
    fileTree,
    loading,
    selectedFile,
    setSelectedFile,
    createFile,
    updateFile,
    renameFile,
    deleteFile,
    fetchFiles,
    initializeDefaultFiles
  };
}

function getFileType(fileName: string): string {
  const ext = fileName.split('.').pop()?.toLowerCase() || '';
  const typeMap: Record<string, string> = {
    html: 'html',
    htm: 'html',
    css: 'css',
    js: 'javascript',
    ts: 'typescript',
    tsx: 'typescriptreact',
    jsx: 'javascriptreact',
    json: 'json',
    md: 'markdown',
    svg: 'xml',
    xml: 'xml',
    py: 'python',
    go: 'go',
    rs: 'rust',
    yaml: 'yaml',
    yml: 'yaml'
  };
  return typeMap[ext] || 'text';
}
