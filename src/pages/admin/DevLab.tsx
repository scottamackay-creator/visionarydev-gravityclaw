import { useState, useCallback, useEffect } from "react";
import { LovableWorkspace } from "@/components/workspace/LovableWorkspace";
import { Button } from "@/components/ui/button";
import { useAdminProjects, AdminProject } from "@/hooks/useAdminProjects";
import { useGrokChat } from "@/hooks/useGrokChat";
import { FlaskConical, Loader2, Grid, ChevronDown, Plus, Trash2 } from "lucide-react";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { toast } from "sonner";

export default function DevLab() {
  const [selectedProject, setSelectedProject] = useState<AdminProject | null>(null);

  const {
    projects,
    loading: projectsLoading,
    createProject,
    updateProject,
    deleteProject,
  } = useAdminProjects();

  const {
    messages,
    isLoading,
    isStreaming,
    sendMessage,
    clearChat,
  } = useGrokChat({
    onError: (error) => console.error("Chat error:", error),
  });

  // Auto-select first project on load
  useEffect(() => {
    if (projects.length > 0 && !selectedProject) {
      setSelectedProject(projects[0]);
    }
  }, [projects, selectedProject]);

  // Extract code from AI response
  const extractCode = (content: string) => {
    const htmlMatch = content.match(/```html\n([\s\S]*?)```/);
    const cssMatch = content.match(/```css\n([\s\S]*?)```/);
    const jsMatch = content.match(/```(?:javascript|js)\n([\s\S]*?)```/);

    if (htmlMatch || cssMatch || jsMatch) {
      return {
        html: htmlMatch?.[1] || "",
        css: cssMatch?.[1] || "",
        js: jsMatch?.[1] || "",
      };
    }
    return null;
  };

  // Build preview document
  const buildPreviewDocument = useCallback(() => {
    if (!selectedProject) return "";

    const { html_content, css_content, js_content, title } = selectedProject;
    const hasHtmlTag = html_content?.toLowerCase().includes("<html");

    if (hasHtmlTag) {
      let doc = html_content || "";
      if (css_content && !doc.includes(css_content)) {
        doc = doc.replace("</head>", `<style>${css_content}</style></head>`);
      }
      if (js_content && !doc.includes(js_content)) {
        doc = doc.replace("</body>", `<script>${js_content}</script></body>`);
      }
      return doc;
    }

    return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>${title}</title>
  <style>${css_content || ""}</style>
</head>
<body>
  ${html_content || ""}
  <script>${js_content || ""}</script>
</body>
</html>`;
  }, [selectedProject]);

  const handleSendMessage = async (content: string) => {
    const message = selectedProject
      ? `[Project Context: ${selectedProject.title}]\n\n${content}`
      : content;

    await sendMessage(message, "pro");

    // Check if AI response contains code
    const lastMessage = messages[messages.length - 1];
    if (lastMessage?.role === "assistant") {
      const code = extractCode(lastMessage.content);
      if (code && selectedProject) {
        await updateProject(selectedProject.id, {
          html_content: code.html || selectedProject.html_content,
          css_content: code.css || selectedProject.css_content,
          js_content: code.js || selectedProject.js_content,
        });
        // Refresh selected project
        setSelectedProject((prev) =>
          prev
            ? {
                ...prev,
                html_content: code.html || prev.html_content,
                css_content: code.css || prev.css_content,
                js_content: code.js || prev.js_content,
              }
            : null
        );
      }
    }
  };

  const handleCreateProject = async () => {
    const project = await createProject({
      title: "New Project",
      description: "Created from Dev Lab",
      html_content: "<h1>Hello World</h1>",
      css_content: "body { font-family: sans-serif; }",
      js_content: "",
    });
    if (project) {
      setSelectedProject(project);
      clearChat();
      toast.success("Project created");
    }
  };

  const handleSelectProject = (project: AdminProject) => {
    setSelectedProject(project);
    clearChat();
  };

  const handleDeleteProject = async () => {
    if (!selectedProject) return;
    await deleteProject(selectedProject.id);
    setSelectedProject(null);
    toast.success("Project deleted");
  };

  const handleTitleChange = async (title: string) => {
    if (!selectedProject) return;
    await updateProject(selectedProject.id, { title });
    setSelectedProject((prev) => (prev ? { ...prev, title } : null));
  };

  const openPreviewExternal = () => {
    const doc = buildPreviewDocument();
    if (doc) {
      const blob = new Blob([doc], { type: "text/html" });
      const url = URL.createObjectURL(blob);
      window.open(url, "_blank");
    }
  };

  if (projectsLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background">
        <Loader2 className="w-8 h-8 animate-spin text-primary" />
      </div>
    );
  }

  return (
    <LovableWorkspace
      title={selectedProject?.title || "Dev Lab"}
      backTo="/admin"
      titleIcon={<FlaskConical className="w-4 h-4 text-primary" />}
      onTitleChange={selectedProject ? handleTitleChange : undefined}
      messages={messages}
      isLoading={isLoading}
      isStreaming={isStreaming}
      onSendMessage={handleSendMessage}
      inputPlaceholder="Describe what you want to build..."
      emptyStateTitle="Admin Dev Lab"
      emptyStateDescription="Build and iterate on projects with Gabriel's full power."
      quickPrompts={[
        "Build a landing page",
        "Create a component library",
        "Design a dashboard",
        "Clone a website",
      ]}
      previewCode={buildPreviewDocument()}
      onOpenExternal={openPreviewExternal}
      statusIndicator={isLoading ? "loading" : isStreaming ? "loading" : "success"}
      statusLabel={isStreaming ? "Building..." : isLoading ? "Thinking..." : undefined}
      headerActions={
        <>
          {/* Project Selector Dropdown */}
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button variant="outline" size="sm" className="h-8 gap-1.5 text-xs">
                <Grid className="w-3.5 h-3.5" />
                Projects
                <ChevronDown className="w-3 h-3" />
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end" className="w-56 bg-popover">
              {projects.map((project) => (
                <DropdownMenuItem
                  key={project.id}
                  onClick={() => handleSelectProject(project)}
                  className={selectedProject?.id === project.id ? "bg-muted" : ""}
                >
                  <span className="truncate">{project.title}</span>
                </DropdownMenuItem>
              ))}
              {projects.length > 0 && <DropdownMenuSeparator />}
              <DropdownMenuItem onClick={handleCreateProject}>
                <Plus className="w-3.5 h-3.5 mr-2" />
                New Project
              </DropdownMenuItem>
              {selectedProject && (
                <DropdownMenuItem
                  onClick={handleDeleteProject}
                  className="text-destructive focus:text-destructive"
                >
                  <Trash2 className="w-3.5 h-3.5 mr-2" />
                  Delete Current
                </DropdownMenuItem>
              )}
            </DropdownMenuContent>
          </DropdownMenu>
        </>
      }
    />
  );
}
