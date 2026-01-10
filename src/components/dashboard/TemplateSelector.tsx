import { useState, useEffect } from "react";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { ScrollArea } from "@/components/ui/scroll-area";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Sparkles, ShoppingCart, FileText, Briefcase, Loader2, Eye, ArrowLeft, Check } from "lucide-react";
import { CanvasElement } from "@/components/editor/EditorCanvas";

interface Template {
  id: string;
  name: string;
  description: string | null;
  category: string;
  difficulty: string | null;
  is_featured: boolean | null;
  content: unknown;
}

interface TemplateSelectorProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onSelectTemplate: (template: Template | null) => void;
}

const categoryIcons: Record<string, React.ReactNode> = {
  "AI Apps": <Sparkles className="w-8 h-8" />,
  "Portfolios": <Briefcase className="w-8 h-8" />,
  "E-commerce": <ShoppingCart className="w-8 h-8" />,
  "Blogs": <FileText className="w-8 h-8" />,
};

const categories = ["All", "AI Apps", "Portfolios", "E-commerce", "Blogs"];

// Mini canvas preview component
function TemplatePreview({ elements }: { elements: CanvasElement[] }) {
  const renderMiniElement = (element: CanvasElement) => {
    switch (element.type) {
      case "heading":
        return (
          <div key={element.id} className="text-[8px] font-bold text-foreground truncate">
            {element.content}
          </div>
        );
      case "paragraph":
        return (
          <div key={element.id} className="text-[6px] text-muted-foreground truncate">
            {element.content}
          </div>
        );
      case "button":
        return (
          <div key={element.id} className="text-[6px] px-2 py-0.5 bg-primary text-primary-foreground rounded-sm inline-block">
            {element.content}
          </div>
        );
      case "image":
        return (
          <div key={element.id} className="w-full h-8 bg-muted rounded-sm flex items-center justify-center">
            <span className="text-[6px] text-muted-foreground">Image</span>
          </div>
        );
      case "container":
        return (
          <div key={element.id} className="border border-dashed border-border rounded-sm p-1 min-h-[20px]">
            <span className="text-[5px] text-muted-foreground">Container</span>
          </div>
        );
      case "input":
        return (
          <div key={element.id} className="w-full h-4 bg-muted border border-border rounded-sm" />
        );
      default:
        return (
          <div key={element.id} className="w-full h-4 bg-muted/50 rounded-sm" />
        );
    }
  };

  return (
    <div className="p-2 space-y-1 overflow-hidden">
      {elements.slice(0, 6).map(renderMiniElement)}
      {elements.length > 6 && (
        <div className="text-[6px] text-muted-foreground text-center">
          +{elements.length - 6} more
        </div>
      )}
    </div>
  );
}

export function TemplateSelector({ open, onOpenChange, onSelectTemplate }: TemplateSelectorProps) {
  const [templates, setTemplates] = useState<Template[]>([]);
  const [loading, setLoading] = useState(true);
  const [activeCategory, setActiveCategory] = useState("All");
  const [previewTemplate, setPreviewTemplate] = useState<Template | null>(null);

  useEffect(() => {
    if (open) {
      fetchTemplates();
    }
  }, [open]);

  const fetchTemplates = async () => {
    setLoading(true);
    const { data, error } = await supabase
      .from("templates")
      .select("*")
      .order("is_featured", { ascending: false });

    if (!error && data) {
      setTemplates(data);
    }
    setLoading(false);
  };

  const filteredTemplates =
    activeCategory === "All"
      ? templates
      : templates.filter((t) => t.category === activeCategory);

  const getTemplateElements = (template: Template): CanvasElement[] => {
    if (!template.content) return [];
    const content = template.content as { elements?: CanvasElement[] };
    return content.elements || [];
  };

  // Preview Mode
  if (previewTemplate) {
    const elements = getTemplateElements(previewTemplate);
    
    return (
      <Dialog open={open} onOpenChange={(o) => { if (!o) setPreviewTemplate(null); onOpenChange(o); }}>
        <DialogContent className="max-w-5xl max-h-[90vh] overflow-hidden flex flex-col">
          <DialogHeader className="flex flex-row items-center gap-4 space-y-0">
            <Button
              variant="ghost"
              size="icon"
              onClick={() => setPreviewTemplate(null)}
              className="shrink-0"
            >
              <ArrowLeft className="w-4 h-4" />
            </Button>
            <div className="flex-1">
              <DialogTitle className="text-xl">{previewTemplate.name}</DialogTitle>
              <p className="text-sm text-muted-foreground">{previewTemplate.description}</p>
            </div>
            <Button onClick={() => onSelectTemplate(previewTemplate)} className="gap-2">
              <Check className="w-4 h-4" />
              Use Template
            </Button>
          </DialogHeader>

          {/* Live Preview Canvas */}
          <div className="flex-1 bg-muted/30 rounded-lg border border-border overflow-auto p-6">
            <div className="bg-background rounded-lg border border-border shadow-lg min-h-[400px] max-w-3xl mx-auto">
              <div className="flex items-center gap-1.5 px-4 py-2 border-b border-border bg-muted/30">
                <div className="w-3 h-3 rounded-full bg-destructive/60" />
                <div className="w-3 h-3 rounded-full bg-yellow-500/60" />
                <div className="w-3 h-3 rounded-full bg-green-500/60" />
                <span className="text-xs text-muted-foreground ml-2">Preview</span>
              </div>
              <div className="p-6 space-y-4">
                {elements.length === 0 ? (
                  <div className="text-center py-12 text-muted-foreground">
                    <div className="w-16 h-16 mx-auto mb-4 rounded-full bg-muted flex items-center justify-center">
                      {categoryIcons[previewTemplate.category] || <Sparkles className="w-8 h-8" />}
                    </div>
                    <p className="font-medium">Template Preview</p>
                    <p className="text-sm mt-1">This template will be customized when you start building</p>
                  </div>
                ) : (
                  elements.map((element) => {
                    switch (element.type) {
                      case "heading":
                        return (
                          <h2 key={element.id} className="text-2xl font-bold text-foreground">
                            {element.content || "Heading"}
                          </h2>
                        );
                      case "paragraph":
                        return (
                          <p key={element.id} className="text-muted-foreground">
                            {element.content || "Paragraph text goes here"}
                          </p>
                        );
                      case "button":
                        return (
                          <button 
                            key={element.id} 
                            className="px-4 py-2 bg-primary text-primary-foreground rounded-md hover:bg-primary/90 transition-colors"
                          >
                            {element.content || "Button"}
                          </button>
                        );
                      case "image":
                        return (
                          <div 
                            key={element.id} 
                            className="w-full h-48 bg-gradient-to-br from-muted to-muted/50 rounded-lg flex items-center justify-center overflow-hidden"
                          >
                            {element.content && element.content.startsWith("http") ? (
                              <img 
                                src={element.content} 
                                alt="Preview" 
                                className="w-full h-full object-cover"
                                onError={(e) => {
                                  e.currentTarget.style.display = 'none';
                                  e.currentTarget.nextElementSibling?.classList.remove('hidden');
                                }}
                              />
                            ) : null}
                            <span className={`text-muted-foreground ${element.content?.startsWith("http") ? 'hidden' : ''}`}>
                              Image Placeholder
                            </span>
                          </div>
                        );
                      case "container":
                        return (
                          <div key={element.id} className="border-2 border-dashed border-border rounded-lg p-4 min-h-[100px] bg-muted/20">
                            <p className="text-muted-foreground text-sm text-center">Container Element</p>
                          </div>
                        );
                      case "input":
                        return (
                          <input
                            key={element.id}
                            type="text"
                            placeholder={element.content || "Enter text..."}
                            className="w-full px-3 py-2 border border-border rounded-md bg-background focus:outline-none focus:ring-2 focus:ring-primary/20"
                            readOnly
                          />
                        );
                      case "textarea":
                        return (
                          <textarea
                            key={element.id}
                            placeholder={element.content || "Enter text..."}
                            className="w-full px-3 py-2 border border-border rounded-md bg-background min-h-[100px] focus:outline-none focus:ring-2 focus:ring-primary/20"
                            readOnly
                          />
                        );
                      case "grid":
                        return (
                          <div key={element.id} className="grid grid-cols-3 gap-4">
                            {[1, 2, 3].map(i => (
                              <div key={i} className="h-20 bg-muted rounded-md flex items-center justify-center text-muted-foreground text-sm">
                                Grid Item {i}
                              </div>
                            ))}
                          </div>
                        );
                      default:
                        return (
                          <div key={element.id} className="p-4 bg-muted rounded-md">
                            <p className="text-muted-foreground text-sm capitalize">{element.type}</p>
                          </div>
                        );
                    }
                  })
                )}
              </div>
            </div>
          </div>

          {/* Template Info Footer */}
          <div className="flex items-center justify-between pt-4 border-t border-border">
            <div className="flex items-center gap-3">
              <Badge variant="outline">{previewTemplate.category}</Badge>
              <Badge variant="secondary">{previewTemplate.difficulty}</Badge>
              {previewTemplate.is_featured && <Badge>Featured</Badge>}
            </div>
            <p className="text-sm text-muted-foreground">
              {elements.length} component{elements.length !== 1 ? "s" : ""}
            </p>
          </div>
        </DialogContent>
      </Dialog>
    );
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-4xl max-h-[85vh] overflow-hidden flex flex-col">
        <DialogHeader>
          <DialogTitle className="text-2xl">Choose a Template</DialogTitle>
        </DialogHeader>

        {/* Category Filter */}
        <div className="flex flex-wrap gap-2 py-4 border-b border-border">
          {categories.map((category) => (
            <Button
              key={category}
              variant={activeCategory === category ? "default" : "outline"}
              size="sm"
              onClick={() => setActiveCategory(category)}
            >
              {category}
            </Button>
          ))}
        </div>

        <ScrollArea className="flex-1 pr-4">
          {loading ? (
            <div className="flex items-center justify-center py-12">
              <Loader2 className="w-8 h-8 animate-spin text-primary" />
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 py-4">
              {/* Blank Template */}
              <button
                onClick={() => onSelectTemplate(null)}
                className="group relative bg-muted/50 rounded-xl border-2 border-dashed border-border hover:border-primary transition-all duration-300 overflow-hidden text-left"
              >
                <div className="aspect-video flex items-center justify-center">
                  <div className="text-center">
                    <div className="w-12 h-12 mx-auto mb-2 rounded-full bg-primary/10 flex items-center justify-center group-hover:bg-primary/20 transition-colors">
                      <span className="text-2xl text-primary">+</span>
                    </div>
                    <span className="text-sm font-medium text-muted-foreground group-hover:text-foreground transition-colors">
                      Start from scratch
                    </span>
                  </div>
                </div>
                <div className="p-4 border-t border-border">
                  <h3 className="font-semibold text-foreground">Blank Project</h3>
                  <p className="text-sm text-muted-foreground mt-1">
                    Build your project from the ground up
                  </p>
                </div>
              </button>

              {/* Templates */}
              {filteredTemplates.map((template) => {
                const elements = getTemplateElements(template);
                
                return (
                  <div
                    key={template.id}
                    className="group relative bg-card rounded-xl border border-border hover:border-primary transition-all duration-300 overflow-hidden hover:shadow-lg hover:shadow-primary/5"
                  >
                    {/* Mini Preview */}
                    <div className="aspect-video bg-gradient-to-br from-background to-muted/50 relative overflow-hidden">
                      {elements.length > 0 ? (
                        <TemplatePreview elements={elements} />
                      ) : (
                        <div className="flex items-center justify-center h-full">
                          <div className="text-muted-foreground/40 group-hover:text-primary/60 transition-colors">
                            {categoryIcons[template.category] || <Sparkles className="w-8 h-8" />}
                          </div>
                        </div>
                      )}
                      {template.is_featured && (
                        <Badge className="absolute top-2 right-2" variant="default">
                          Featured
                        </Badge>
                      )}
                      
                      {/* Preview Button Overlay */}
                      <div className="absolute inset-0 bg-background/80 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center gap-2">
                        <Button
                          variant="outline"
                          size="sm"
                          className="gap-1"
                          onClick={(e) => {
                            e.stopPropagation();
                            setPreviewTemplate(template);
                          }}
                        >
                          <Eye className="w-3 h-3" />
                          Preview
                        </Button>
                        <Button
                          size="sm"
                          className="gap-1"
                          onClick={(e) => {
                            e.stopPropagation();
                            onSelectTemplate(template);
                          }}
                        >
                          <Check className="w-3 h-3" />
                          Use
                        </Button>
                      </div>
                    </div>
                    
                    <div className="p-4">
                      <div className="flex items-center justify-between mb-1">
                        <h3 className="font-semibold text-foreground group-hover:text-primary transition-colors">
                          {template.name}
                        </h3>
                        <Badge variant="outline" className="text-xs">
                          {template.difficulty}
                        </Badge>
                      </div>
                      <p className="text-sm text-muted-foreground line-clamp-2">
                        {template.description}
                      </p>
                      <span className="text-xs text-muted-foreground mt-2 block">
                        {template.category}
                      </span>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </ScrollArea>
      </DialogContent>
    </Dialog>
  );
}
