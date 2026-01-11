import { useState, useEffect } from "react";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Card, CardContent, CardFooter, CardHeader } from "@/components/ui/card";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from "@/components/ui/dialog";
import { 
  Sparkles, 
  ShoppingCart, 
  FileText, 
  Briefcase, 
  Loader2, 
  Eye, 
  Check, 
  Search,
  LayoutGrid,
  List,
  Star,
  Zap
} from "lucide-react";
import { cn } from "@/lib/utils";

interface Template {
  id: string;
  name: string;
  description: string | null;
  category: string;
  difficulty: string | null;
  is_featured: boolean | null;
  content: unknown;
  thumbnail_url: string | null;
}

interface TemplateGalleryProps {
  onSelectTemplate: (template: Template | null) => void;
  onClose: () => void;
}

const CATEGORY_ICONS: Record<string, React.ReactNode> = {
  "AI Apps": <Sparkles className="w-5 h-5" />,
  "Portfolios": <Briefcase className="w-5 h-5" />,
  "E-commerce": <ShoppingCart className="w-5 h-5" />,
  "Blogs": <FileText className="w-5 h-5" />,
};

const DIFFICULTY_COLORS: Record<string, string> = {
  "Beginner": "bg-green-500/10 text-green-600 dark:text-green-400",
  "Intermediate": "bg-yellow-500/10 text-yellow-600 dark:text-yellow-400",
  "Advanced": "bg-red-500/10 text-red-600 dark:text-red-400",
};

const categories = ["All", "AI Apps", "Portfolios", "E-commerce", "Blogs"];

export function TemplateGallery({ onSelectTemplate, onClose }: TemplateGalleryProps) {
  const [templates, setTemplates] = useState<Template[]>([]);
  const [loading, setLoading] = useState(true);
  const [activeCategory, setActiveCategory] = useState("All");
  const [searchQuery, setSearchQuery] = useState("");
  const [previewTemplate, setPreviewTemplate] = useState<Template | null>(null);
  const [viewMode, setViewMode] = useState<"grid" | "list">("grid");

  useEffect(() => {
    fetchTemplates();
  }, []);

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

  const filteredTemplates = templates.filter(t => {
    const matchesCategory = activeCategory === "All" || t.category === activeCategory;
    const matchesSearch = !searchQuery || 
      t.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      t.description?.toLowerCase().includes(searchQuery.toLowerCase());
    return matchesCategory && matchesSearch;
  });

  const featuredTemplates = filteredTemplates.filter(t => t.is_featured);
  const regularTemplates = filteredTemplates.filter(t => !t.is_featured);

  return (
    <div className="h-full flex flex-col bg-background">
      {/* Header */}
      <div className="shrink-0 p-6 border-b border-border">
        <div className="flex items-center justify-between mb-4">
          <div>
            <h2 className="text-2xl font-bold">Template Gallery</h2>
            <p className="text-muted-foreground">Choose a template to start your project</p>
          </div>
          <div className="flex items-center gap-2">
            <Button
              variant={viewMode === "grid" ? "secondary" : "ghost"}
              size="icon"
              onClick={() => setViewMode("grid")}
            >
              <LayoutGrid className="w-4 h-4" />
            </Button>
            <Button
              variant={viewMode === "list" ? "secondary" : "ghost"}
              size="icon"
              onClick={() => setViewMode("list")}
            >
              <List className="w-4 h-4" />
            </Button>
          </div>
        </div>

        {/* Search & Filters */}
        <div className="flex flex-col sm:flex-row gap-3">
          <div className="relative flex-1">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
            <Input
              placeholder="Search templates..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="pl-9"
            />
          </div>
          <div className="flex flex-wrap gap-2">
            {categories.map((category) => (
              <Button
                key={category}
                variant={activeCategory === category ? "default" : "outline"}
                size="sm"
                onClick={() => setActiveCategory(category)}
                className="gap-1.5"
              >
                {category !== "All" && CATEGORY_ICONS[category]}
                {category}
              </Button>
            ))}
          </div>
        </div>
      </div>

      {/* Content */}
      <ScrollArea className="flex-1">
        <div className="p-6">
          {loading ? (
            <div className="flex items-center justify-center py-12">
              <Loader2 className="w-8 h-8 animate-spin text-primary" />
            </div>
          ) : (
            <div className="space-y-8">
              {/* Blank Project Option */}
              <div>
                <h3 className="text-lg font-semibold mb-3 flex items-center gap-2">
                  <Zap className="w-5 h-5 text-primary" />
                  Start Fresh
                </h3>
                <button
                  onClick={() => onSelectTemplate(null)}
                  className="group w-full sm:w-auto bg-gradient-to-br from-primary/5 to-secondary/5 rounded-xl border-2 border-dashed border-primary/30 hover:border-primary transition-all p-8 text-left"
                >
                  <div className="flex items-center gap-4">
                    <div className="w-12 h-12 rounded-full bg-primary/10 flex items-center justify-center group-hover:bg-primary/20 transition-colors">
                      <span className="text-2xl text-primary">+</span>
                    </div>
                    <div>
                      <h4 className="font-semibold text-lg">Blank Project</h4>
                      <p className="text-muted-foreground text-sm">
                        Build from scratch with an empty canvas
                      </p>
                    </div>
                  </div>
                </button>
              </div>

              {/* Featured Templates */}
              {featuredTemplates.length > 0 && (
                <div>
                  <h3 className="text-lg font-semibold mb-3 flex items-center gap-2">
                    <Star className="w-5 h-5 text-yellow-500" />
                    Featured Templates
                  </h3>
                  <div className={cn(
                    viewMode === "grid" 
                      ? "grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4"
                      : "space-y-3"
                  )}>
                    {featuredTemplates.map((template) => (
                      <TemplateCard
                        key={template.id}
                        template={template}
                        viewMode={viewMode}
                        onPreview={() => setPreviewTemplate(template)}
                        onSelect={() => onSelectTemplate(template)}
                      />
                    ))}
                  </div>
                </div>
              )}

              {/* All Templates */}
              {regularTemplates.length > 0 && (
                <div>
                  <h3 className="text-lg font-semibold mb-3">All Templates</h3>
                  <div className={cn(
                    viewMode === "grid" 
                      ? "grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4"
                      : "space-y-3"
                  )}>
                    {regularTemplates.map((template) => (
                      <TemplateCard
                        key={template.id}
                        template={template}
                        viewMode={viewMode}
                        onPreview={() => setPreviewTemplate(template)}
                        onSelect={() => onSelectTemplate(template)}
                      />
                    ))}
                  </div>
                </div>
              )}

              {filteredTemplates.length === 0 && !loading && (
                <div className="text-center py-12 text-muted-foreground">
                  <Sparkles className="w-12 h-12 mx-auto mb-3 opacity-50" />
                  <p className="font-medium">No templates found</p>
                  <p className="text-sm">Try adjusting your search or filters</p>
                </div>
              )}
            </div>
          )}
        </div>
      </ScrollArea>

      {/* Preview Dialog */}
      <Dialog open={!!previewTemplate} onOpenChange={() => setPreviewTemplate(null)}>
        <DialogContent className="max-w-2xl">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              {previewTemplate?.is_featured && <Star className="w-4 h-4 text-yellow-500" />}
              {previewTemplate?.name}
            </DialogTitle>
            <DialogDescription>{previewTemplate?.description}</DialogDescription>
          </DialogHeader>
          
          <div className="py-4">
            <div className="bg-muted/30 rounded-lg border border-border aspect-video flex items-center justify-center">
              {previewTemplate && CATEGORY_ICONS[previewTemplate.category]}
              <span className="ml-2 text-muted-foreground">Preview coming soon</span>
            </div>
            
            <div className="flex items-center gap-2 mt-4">
              <Badge variant="outline">{previewTemplate?.category}</Badge>
              {previewTemplate?.difficulty && (
                <Badge className={DIFFICULTY_COLORS[previewTemplate.difficulty]}>
                  {previewTemplate.difficulty}
                </Badge>
              )}
            </div>
          </div>

          <DialogFooter>
            <Button variant="outline" onClick={() => setPreviewTemplate(null)}>
              Cancel
            </Button>
            <Button onClick={() => {
              onSelectTemplate(previewTemplate);
              setPreviewTemplate(null);
            }}>
              <Check className="w-4 h-4 mr-2" />
              Use Template
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}

function TemplateCard({ 
  template, 
  viewMode,
  onPreview, 
  onSelect 
}: { 
  template: Template;
  viewMode: "grid" | "list";
  onPreview: () => void;
  onSelect: () => void;
}) {
  if (viewMode === "list") {
    return (
      <div className="flex items-center gap-4 p-4 rounded-lg border border-border bg-card hover:border-primary/50 transition-colors group">
        <div className="w-10 h-10 rounded-lg bg-muted flex items-center justify-center shrink-0">
          {CATEGORY_ICONS[template.category] || <Sparkles className="w-5 h-5" />}
        </div>
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2">
            <h4 className="font-medium truncate">{template.name}</h4>
            {template.is_featured && <Star className="w-3 h-3 text-yellow-500 shrink-0" />}
          </div>
          <p className="text-sm text-muted-foreground truncate">{template.description}</p>
        </div>
        <div className="flex items-center gap-2 shrink-0">
          <Badge variant="outline" className="text-xs">{template.difficulty}</Badge>
          <Button variant="ghost" size="sm" onClick={onPreview}>
            <Eye className="w-4 h-4" />
          </Button>
          <Button size="sm" onClick={onSelect}>Use</Button>
        </div>
      </div>
    );
  }

  return (
    <Card className="group overflow-hidden hover:border-primary/50 transition-colors">
      <CardHeader className="p-0">
        <div className="aspect-video bg-gradient-to-br from-muted to-muted/50 flex items-center justify-center relative">
          <div className="text-muted-foreground/40 group-hover:text-primary/60 transition-colors">
            {CATEGORY_ICONS[template.category] || <Sparkles className="w-10 h-10" />}
          </div>
          {template.is_featured && (
            <Badge className="absolute top-2 right-2 bg-yellow-500/90">
              <Star className="w-3 h-3 mr-1" />
              Featured
            </Badge>
          )}
          <div className="absolute inset-0 bg-background/80 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center gap-2">
            <Button variant="outline" size="sm" onClick={onPreview}>
              <Eye className="w-4 h-4 mr-1" />
              Preview
            </Button>
            <Button size="sm" onClick={onSelect}>
              <Check className="w-4 h-4 mr-1" />
              Use
            </Button>
          </div>
        </div>
      </CardHeader>
      <CardContent className="p-4">
        <h4 className="font-semibold group-hover:text-primary transition-colors">
          {template.name}
        </h4>
        <p className="text-sm text-muted-foreground line-clamp-2 mt-1">
          {template.description}
        </p>
      </CardContent>
      <CardFooter className="p-4 pt-0 flex items-center justify-between">
        <Badge variant="outline" className="text-xs">{template.category}</Badge>
        {template.difficulty && (
          <Badge className={cn("text-xs", DIFFICULTY_COLORS[template.difficulty])}>
            {template.difficulty}
          </Badge>
        )}
      </CardFooter>
    </Card>
  );
}
