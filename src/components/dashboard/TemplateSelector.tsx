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
import { Sparkles, ShoppingCart, FileText, Briefcase, Loader2 } from "lucide-react";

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

export function TemplateSelector({ open, onOpenChange, onSelectTemplate }: TemplateSelectorProps) {
  const [templates, setTemplates] = useState<Template[]>([]);
  const [loading, setLoading] = useState(true);
  const [activeCategory, setActiveCategory] = useState("All");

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
              {filteredTemplates.map((template) => (
                <button
                  key={template.id}
                  onClick={() => onSelectTemplate(template)}
                  className="group relative bg-card rounded-xl border border-border hover:border-primary transition-all duration-300 overflow-hidden text-left hover:shadow-lg hover:shadow-primary/5"
                >
                  <div className="aspect-video bg-gradient-to-br from-muted to-muted/50 flex items-center justify-center relative">
                    <div className="text-muted-foreground/40 group-hover:text-primary/60 transition-colors">
                      {categoryIcons[template.category] || <Sparkles className="w-8 h-8" />}
                    </div>
                    {template.is_featured && (
                      <Badge className="absolute top-2 right-2" variant="default">
                        Featured
                      </Badge>
                    )}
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
                </button>
              ))}
            </div>
          )}
        </ScrollArea>
      </DialogContent>
    </Dialog>
  );
}
