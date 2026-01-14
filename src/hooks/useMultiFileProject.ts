import { useState, useCallback } from "react";
import type { ProjectFile } from "@/components/chat/ProjectStructureView";

interface UseMultiFileProjectOptions {
  onFileChange?: (file: ProjectFile) => void;
}

export function useMultiFileProject(options: UseMultiFileProjectOptions = {}) {
  const [files, setFiles] = useState<ProjectFile[]>([]);
  const [selectedFile, setSelectedFile] = useState<ProjectFile | null>(null);
  const [isGenerating, setIsGenerating] = useState(false);

  const getFileType = useCallback((path: string): ProjectFile["type"] => {
    const ext = path.split(".").pop()?.toLowerCase();
    switch (ext) {
      case "html":
        return "html";
      case "css":
        return "css";
      case "js":
        return "js";
      case "ts":
        return "ts";
      case "tsx":
        return "tsx";
      case "json":
        return "json";
      case "md":
        return "md";
      default:
        return "other";
    }
  }, []);

  const addFile = useCallback((path: string, content: string) => {
    const file: ProjectFile = {
      path,
      content,
      type: getFileType(path),
    };
    setFiles((prev) => {
      const existing = prev.findIndex((f) => f.path === path);
      if (existing >= 0) {
        const updated = [...prev];
        updated[existing] = file;
        return updated;
      }
      return [...prev, file];
    });
    return file;
  }, [getFileType]);

  const removeFile = useCallback((path: string) => {
    setFiles((prev) => prev.filter((f) => f.path !== path));
    if (selectedFile?.path === path) {
      setSelectedFile(null);
    }
  }, [selectedFile]);

  const updateFile = useCallback((path: string, content: string) => {
    setFiles((prev) =>
      prev.map((f) =>
        f.path === path ? { ...f, content } : f
      )
    );
    if (selectedFile?.path === path) {
      setSelectedFile((prev) => prev ? { ...prev, content } : null);
    }
    options.onFileChange?.({ path, content, type: getFileType(path) });
  }, [selectedFile, options, getFileType]);

  const selectFile = useCallback((file: ProjectFile) => {
    setSelectedFile(file);
  }, []);

  const clearFiles = useCallback(() => {
    setFiles([]);
    setSelectedFile(null);
  }, []);

  const parseScaffoldResponse = useCallback((response: {
    structure?: Record<string, string>;
    dependencies?: string[];
  }) => {
    if (!response.structure) return [];
    
    const newFiles: ProjectFile[] = [];
    for (const [path, content] of Object.entries(response.structure)) {
      const file = addFile(path, content);
      newFiles.push(file);
    }
    return newFiles;
  }, [addFile]);

  const generateProjectFiles = useCallback(async (
    projectType: string,
    framework: "react" | "html" = "html"
  ) => {
    setIsGenerating(true);
    try {
      const response = await fetch(
        `${import.meta.env.VITE_SUPABASE_URL}/functions/v1/grok-scaffold`,
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY}`,
          },
          body: JSON.stringify({
            action: "scaffold",
            framework,
            projectType,
          }),
        }
      );

      if (!response.ok) {
        throw new Error("Failed to generate project scaffold");
      }

      const data = await response.json();
      if (data.scaffold?.structure) {
        return parseScaffoldResponse(data.scaffold);
      }
      return [];
    } catch (error) {
      console.error("Failed to generate project:", error);
      throw error;
    } finally {
      setIsGenerating(false);
    }
  }, [parseScaffoldResponse]);

  const getFileByPath = useCallback((path: string) => {
    return files.find((f) => f.path === path);
  }, [files]);

  const getFilesByType = useCallback((type: ProjectFile["type"]) => {
    return files.filter((f) => f.type === type);
  }, [files]);

  const getMainFile = useCallback(() => {
    // Priority: index.html > App.tsx > first file
    return (
      files.find((f) => f.path === "index.html") ||
      files.find((f) => f.path.includes("App.tsx")) ||
      files.find((f) => f.path.includes("App.jsx")) ||
      files[0]
    );
  }, [files]);

  const exportAsZip = useCallback(async () => {
    // Simple export - downloads each file
    // In production, you'd use JSZip or similar
    for (const file of files) {
      const blob = new Blob([file.content], { type: "text/plain" });
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = file.path.replace(/\//g, "_");
      a.click();
      URL.revokeObjectURL(url);
    }
  }, [files]);

  const generatePackageJson = useCallback((
    name: string,
    dependencies: { name: string; version: string }[]
  ) => {
    const pkg = {
      name: name.toLowerCase().replace(/\s+/g, "-"),
      version: "1.0.0",
      type: "module",
      scripts: {
        dev: "vite",
        build: "vite build",
        preview: "vite preview",
      },
      dependencies: dependencies.reduce((acc, dep) => ({
        ...acc,
        [dep.name]: `^${dep.version}`,
      }), {}),
    };
    return addFile("package.json", JSON.stringify(pkg, null, 2));
  }, [addFile]);

  return {
    files,
    selectedFile,
    isGenerating,
    addFile,
    removeFile,
    updateFile,
    selectFile,
    clearFiles,
    generateProjectFiles,
    parseScaffoldResponse,
    getFileByPath,
    getFilesByType,
    getMainFile,
    exportAsZip,
    generatePackageJson,
  };
}
