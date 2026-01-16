import { useState, useEffect } from "react";
import { useParams, useNavigate, Link } from "react-router-dom";
import { useAuth } from "@/contexts/AuthContext";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { toast } from "@/hooks/use-toast";
import { 
  ArrowLeft, 
  Save, 
  Eye, 
  Code, 
  Undo, 
  Redo,
  Laptop,
  Tablet,
  Smartphone,
  ChevronLeft,
  ChevronRight,
} from "lucide-react";
import { ComponentLibrary } from "@/components/editor/ComponentLibrary";
import { EditorCanvas, CanvasElement, defaultContent } from "@/components/editor/EditorCanvas";
import { AIAssistant } from "@/components/editor/AIAssistant";
import { PropertiesPanel } from "@/components/editor/PropertiesPanel";
import { AssetUploader } from "@/components/editor/AssetUploader";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { cn } from "@/lib/utils";

type ViewMode = "desktop" | "tablet" | "mobile";

const Editor = () => {
  const { projectId } = useParams<{ projectId: string }>();
  const navigate = useNavigate();
  const { user, loading } = useAuth();
  
  const [projectTitle, setProjectTitle] = useState("Untitled Project");
  const [elements, setElements] = useState<CanvasElement[]>([]);
  const [selectedElement, setSelectedElement] = useState<string | null>(null);
  const [viewMode, setViewMode] = useState<ViewMode>("desktop");
  const [leftPanelOpen, setLeftPanelOpen] = useState(true);
  const [rightPanelOpen, setRightPanelOpen] = useState(true);
  const [activeLeftTab, setActiveLeftTab] = useState<"components" | "ai" | "assets">("components");
  const [isSaving, setIsSaving] = useState(false);
  const [history, setHistory] = useState<CanvasElement[][]>([[]]);
  const [historyIndex, setHistoryIndex] = useState(0);

  useEffect(() => {
    if (!loading && !user) {
      navigate("/auth");
    }
  }, [user, loading, navigate]);

  useEffect(() => {
    if (projectId && user) {
      loadProject();
    }
  }, [projectId, user]);

  const loadProject = async () => {
    if (!projectId) return;
    
    const { data, error } = await supabase
      .from("projects")
      .select("*")
      .eq("id", projectId)
      .single();

    if (error) {
      toast({ title: "Error loading project", variant: "destructive" });
      navigate("/dashboard");
      return;
    }

    setProjectTitle(data.title);
    if (data.content && typeof data.content === "object" && "elements" in (data.content as Record<string, unknown>)) {
      const content = data.content as unknown as { elements: CanvasElement[] };
      setElements(content.elements || []);
      setHistory([content.elements || []]);
    }
  };

  const saveProject = async () => {
    if (!projectId) return;
    setIsSaving(true);

    const { error } = await supabase
      .from("projects")
      .update({
        content: JSON.parse(JSON.stringify({ elements })),
        updated_at: new Date().toISOString(),
      })
      .eq("id", projectId);

    setIsSaving(false);

    if (error) {
      toast({ title: "Error saving project", variant: "destructive" });
    } else {
      toast({ title: "Project saved!" });
    }
  };

  const addToHistory = (newElements: CanvasElement[]) => {
    const newHistory = history.slice(0, historyIndex + 1);
    newHistory.push(newElements);
    setHistory(newHistory);
    setHistoryIndex(newHistory.length - 1);
  };

  const undo = () => {
    if (historyIndex > 0) {
      setHistoryIndex(historyIndex - 1);
      setElements(history[historyIndex - 1]);
    }
  };

  const redo = () => {
    if (historyIndex < history.length - 1) {
      setHistoryIndex(historyIndex + 1);
      setElements(history[historyIndex + 1]);
    }
  };

  const handleDragStart = (component: { id: string; name: string }) => {
    // Store component type for drop
  };

  const handleDropElement = (type: string, position: { x: number; y: number }, content?: string) => {
    const newElement: CanvasElement = {
      id: `element-${Date.now()}`,
      type,
      content: content || defaultContent[type] || type,
      styles: {},
      position,
    };
    
    const newElements = [...elements, newElement];
    setElements(newElements);
    addToHistory(newElements);
    setSelectedElement(newElement.id);
  };

  const handleDeleteElement = (id: string) => {
    const newElements = elements.filter((el) => el.id !== id);
    setElements(newElements);
    addToHistory(newElements);
    setSelectedElement(null);
  };

  const handleUpdateElement = (id: string, updates: Partial<CanvasElement>) => {
    const newElements = elements.map((el) =>
      el.id === id ? { ...el, ...updates } : el
    );
    setElements(newElements);
    addToHistory(newElements);
  };

  const handleGenerateComponents = (components: Array<{ type: string; content: string }>) => {
    const newElements = components.map((comp, index) => ({
      id: `element-${Date.now()}-${index}`,
      type: comp.type,
      content: comp.content,
      styles: {},
      position: { x: 0, y: elements.length * 80 + index * 80 },
    }));

    const allElements = [...elements, ...newElements];
    setElements(allElements);
    addToHistory(allElements);
  };

  const getSelectedElement = () => {
    return elements.find((el) => el.id === selectedElement) || null;
  };

  const canvasWidth = {
    desktop: "100%",
    tablet: "768px",
    mobile: "375px",
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <div className="animate-pulse text-muted-foreground">Loading...</div>
      </div>
    );
  }

  return (
    <div className="h-screen flex flex-col bg-muted/30">
      {/* Header */}
      <header className="h-14 bg-card border-b border-border flex items-center justify-between px-4">
        <div className="flex items-center gap-4">
          <Link to="/dashboard">
            <Button variant="ghost" size="icon" className="h-8 w-8">
              <ArrowLeft className="w-4 h-4" />
            </Button>
          </Link>
          <div className="flex items-center gap-2">
            <div className="w-6 h-6 rounded bg-gradient-to-br from-primary to-secondary flex items-center justify-center">
              <span className="text-primary-foreground font-bold text-xs">V</span>
            </div>
            <span className="font-medium text-foreground">{projectTitle}</span>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <Button
            variant="ghost"
            size="icon"
            className="h-8 w-8"
            onClick={undo}
            disabled={historyIndex === 0}
          >
            <Undo className="w-4 h-4" />
          </Button>
          <Button
            variant="ghost"
            size="icon"
            className="h-8 w-8"
            onClick={redo}
            disabled={historyIndex >= history.length - 1}
          >
            <Redo className="w-4 h-4" />
          </Button>

          <div className="h-6 w-px bg-border mx-2" />

          <Tabs value={viewMode} onValueChange={(v) => setViewMode(v as ViewMode)}>
            <TabsList className="h-8">
              <TabsTrigger value="desktop" className="h-6 px-2">
                <Laptop className="w-4 h-4" />
              </TabsTrigger>
              <TabsTrigger value="tablet" className="h-6 px-2">
                <Tablet className="w-4 h-4" />
              </TabsTrigger>
              <TabsTrigger value="mobile" className="h-6 px-2">
                <Smartphone className="w-4 h-4" />
              </TabsTrigger>
            </TabsList>
          </Tabs>

          <div className="h-6 w-px bg-border mx-2" />

          <Button variant="outline" size="sm" className="h-8 gap-2">
            <Eye className="w-4 h-4" />
            Preview
          </Button>
          <Button variant="outline" size="sm" className="h-8 gap-2">
            <Code className="w-4 h-4" />
            Code
          </Button>
          <Button
            size="sm"
            className="h-8 gap-2"
            onClick={saveProject}
            disabled={isSaving}
          >
            <Save className="w-4 h-4" />
            {isSaving ? "Saving..." : "Save"}
          </Button>
        </div>
      </header>

      {/* Main Editor Area */}
      <div className="flex-1 flex overflow-hidden">
        {/* Left Panel */}
        <div
          className={cn(
            "bg-card border-r border-border transition-all duration-300 flex flex-col",
            leftPanelOpen ? "w-64" : "w-0"
          )}
        >
          {leftPanelOpen && (
            <>
              <Tabs
                value={activeLeftTab}
                onValueChange={(v) => setActiveLeftTab(v as "components" | "ai" | "assets")}
                className="flex-1 flex flex-col"
              >
                <TabsList className="m-2 mb-0 grid grid-cols-3">
                  <TabsTrigger value="components">
                    Components
                  </TabsTrigger>
                  <TabsTrigger value="ai">
                    AI
                  </TabsTrigger>
                  <TabsTrigger value="assets">
                    Assets
                  </TabsTrigger>
                </TabsList>
                
                <div className="flex-1 overflow-hidden">
                  {activeLeftTab === "components" && (
                    <ComponentLibrary onDragStart={handleDragStart} />
                  )}
                  {activeLeftTab === "ai" && (
                    <AIAssistant onGenerateComponents={handleGenerateComponents} />
                  )}
                  {activeLeftTab === "assets" && projectId && (
                    <AssetUploader 
                      projectId={projectId}
                      onSelectAsset={(url) => {
                        handleDropElement("image", { x: 0, y: elements.length * 80 });
                        const newElement = elements[elements.length - 1];
                        if (newElement) {
                          handleUpdateElement(newElement.id, { content: url });
                        }
                      }}
                    />
                  )}
                </div>
              </Tabs>
            </>
          )}
        </div>

        {/* Panel Toggle - Left */}
        <button
          onClick={() => setLeftPanelOpen(!leftPanelOpen)}
          className="w-4 bg-card border-r border-border flex items-center justify-center hover:bg-muted transition-colors"
        >
          {leftPanelOpen ? (
            <ChevronLeft className="w-3 h-3 text-muted-foreground" />
          ) : (
            <ChevronRight className="w-3 h-3 text-muted-foreground" />
          )}
        </button>

        {/* Canvas */}
        <div className="flex-1 flex items-center justify-center p-6 overflow-auto">
          <div
            className="h-full bg-card rounded-lg shadow-lg overflow-hidden transition-all duration-300"
            style={{ width: canvasWidth[viewMode], maxWidth: "100%" }}
          >
            <EditorCanvas
              elements={elements}
              selectedElement={selectedElement}
              onSelectElement={setSelectedElement}
              onDropElement={handleDropElement}
              onDeleteElement={handleDeleteElement}
              onUpdateElement={handleUpdateElement}
            />
          </div>
        </div>

        {/* Panel Toggle - Right */}
        <button
          onClick={() => setRightPanelOpen(!rightPanelOpen)}
          className="w-4 bg-card border-l border-border flex items-center justify-center hover:bg-muted transition-colors"
        >
          {rightPanelOpen ? (
            <ChevronRight className="w-3 h-3 text-muted-foreground" />
          ) : (
            <ChevronLeft className="w-3 h-3 text-muted-foreground" />
          )}
        </button>

        {/* Right Panel - Properties */}
        <div
          className={cn(
            "bg-card border-l border-border transition-all duration-300",
            rightPanelOpen ? "w-64" : "w-0"
          )}
        >
          {rightPanelOpen && (
            <PropertiesPanel
              selectedElement={getSelectedElement()}
              onUpdateElement={handleUpdateElement}
            />
          )}
        </div>
      </div>
    </div>
  );
};

export default Editor;
