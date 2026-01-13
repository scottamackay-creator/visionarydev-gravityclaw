import { useState } from "react";
import { Link } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { ResizablePanelGroup, ResizablePanel, ResizableHandle } from "@/components/ui/resizable";
import { ArrowLeft, FlaskConical, Grid, LayoutDashboard } from "lucide-react";
import { useAdminProjects, AdminProject } from "@/hooks/useAdminProjects";
import { AdminProjectList } from "@/components/admin/devlab/AdminProjectList";
import { DevLabChat } from "@/components/admin/devlab/DevLabChat";
import { DevLabPreview } from "@/components/admin/devlab/DevLabPreview";
import { DevLabCodeEditor } from "@/components/admin/devlab/DevLabCodeEditor";
import { AdminDeployPanel } from "@/components/admin/devlab/AdminDeployPanel";
import { QuickBuilders, QuickTemplate } from "@/components/admin/devlab/QuickBuilders";
import { AdminProjectCard } from "@/components/admin/devlab/AdminProjectCard";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";

export default function DevLab() {
  const [selectedProject, setSelectedProject] = useState<AdminProject | null>(null);
  const [viewMode, setViewMode] = useState<"editor" | "portfolio">("editor");
  const [localCode, setLocalCode] = useState({ html: "", css: "", js: "" });

  const {
    projects,
    loading,
    createProject,
    updateProject,
    deleteProject,
    duplicateProject,
  } = useAdminProjects();

  const handleSelectProject = (project: AdminProject) => {
    setSelectedProject(project);
    setLocalCode({
      html: project.html_content,
      css: project.css_content,
      js: project.js_content,
    });
    setViewMode("editor");
  };

  const handleCodeGenerated = (code: { html: string; css: string; js: string }) => {
    setLocalCode(code);
    if (selectedProject) {
      updateProject(selectedProject.id, {
        html_content: code.html,
        css_content: code.css,
        js_content: code.js,
      });
    }
  };

  const handleCodeChange = (code: { html: string; css: string; js: string }) => {
    setLocalCode(code);
  };

  const handleSaveCode = async () => {
    if (selectedProject) {
      await updateProject(selectedProject.id, {
        html_content: localCode.html,
        css_content: localCode.css,
        js_content: localCode.js,
      });
    }
  };

  const handleQuickTemplate = async (template: QuickTemplate) => {
    const project = await createProject({
      title: template.name,
      description: template.description,
      html_content: template.html,
      css_content: template.css,
      js_content: template.js,
    });
    if (project) {
      handleSelectProject(project);
    }
  };

  return (
    <div className="min-h-screen bg-background flex flex-col">
      {/* Header */}
      <header className="border-b bg-card px-4 py-3 flex items-center justify-between shrink-0">
        <div className="flex items-center gap-4">
          <Link to="/admin">
            <Button variant="ghost" size="icon">
              <ArrowLeft className="w-4 h-4" />
            </Button>
          </Link>
          <div className="flex items-center gap-2">
            <FlaskConical className="w-5 h-5 text-primary" />
            <h1 className="font-bold text-lg">Admin Dev Lab</h1>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <Button
            variant={viewMode === "editor" ? "secondary" : "ghost"}
            size="sm"
            onClick={() => setViewMode("editor")}
          >
            <LayoutDashboard className="w-4 h-4 mr-1" />
            Editor
          </Button>
          <Button
            variant={viewMode === "portfolio" ? "secondary" : "ghost"}
            size="sm"
            onClick={() => setViewMode("portfolio")}
          >
            <Grid className="w-4 h-4 mr-1" />
            Portfolio
          </Button>
        </div>
      </header>

      {/* Main Content */}
      {viewMode === "editor" ? (
        <ResizablePanelGroup direction="horizontal" className="flex-1">
          {/* Left: Project List */}
          <ResizablePanel defaultSize={20} minSize={15} maxSize={30}>
            <div className="h-full p-2">
              <AdminProjectList
                projects={projects}
                selectedProject={selectedProject}
                onSelect={handleSelectProject}
                onCreate={createProject}
                loading={loading}
              />
            </div>
          </ResizablePanel>

          <ResizableHandle withHandle />

          {/* Center: Chat + Editor */}
          <ResizablePanel defaultSize={40}>
            <div className="h-full p-2 flex flex-col gap-2">
              <div className="flex-1 min-h-0">
                <DevLabChat
                  onCodeGenerated={handleCodeGenerated}
                  projectContext={selectedProject?.title}
                />
              </div>
              <div className="h-[300px]">
                <DevLabCodeEditor
                  html={localCode.html}
                  css={localCode.css}
                  js={localCode.js}
                  onChange={handleCodeChange}
                  onSave={handleSaveCode}
                />
              </div>
            </div>
          </ResizablePanel>

          <ResizableHandle withHandle />

          {/* Right: Preview + Deploy */}
          <ResizablePanel defaultSize={40}>
            <div className="h-full p-2 flex flex-col gap-2">
              <div className="flex-1 min-h-0">
                <DevLabPreview
                  html={localCode.html}
                  css={localCode.css}
                  js={localCode.js}
                  title={selectedProject?.title || "Preview"}
                />
              </div>
              <div className="shrink-0">
                <Tabs defaultValue="deploy">
                  <TabsList className="w-full">
                    <TabsTrigger value="deploy" className="flex-1">Deploy</TabsTrigger>
                    <TabsTrigger value="quick" className="flex-1">Quick Start</TabsTrigger>
                  </TabsList>
                  <TabsContent value="deploy" className="mt-2">
                    <AdminDeployPanel
                      project={selectedProject}
                      onUpdateProject={updateProject}
                    />
                  </TabsContent>
                  <TabsContent value="quick" className="mt-2">
                    <QuickBuilders onSelect={handleQuickTemplate} />
                  </TabsContent>
                </Tabs>
              </div>
            </div>
          </ResizablePanel>
        </ResizablePanelGroup>
      ) : (
        /* Portfolio View */
        <div className="flex-1 p-6 overflow-auto">
          <div className="max-w-7xl mx-auto">
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
              {projects.map((project) => (
                <AdminProjectCard
                  key={project.id}
                  project={project}
                  onEdit={handleSelectProject}
                  onDuplicate={duplicateProject}
                  onDelete={deleteProject}
                />
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
