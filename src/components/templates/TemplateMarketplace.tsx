import { useState, useEffect } from "react";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { 
  Search, 
  Sparkles, 
  Eye, 
  Download,
  Star,
  TrendingUp,
  Clock,
  Crown,
  Layout,
  Briefcase,
  ShoppingBag,
  Palette,
  FileText,
  Gauge
} from "lucide-react";
import { TemplateCard } from "./TemplateCard";
import { TemplatePreview } from "./TemplatePreview";
import { starterTemplates, type Template } from "@/data/starterTemplates";
import { supabase } from "@/integrations/supabase/client";
import { cn } from "@/lib/utils";

interface TemplateMarketplaceProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onSelectTemplate: (template: Template) => void;
}

const CATEGORIES = [
  { id: "all", label: "All", icon: Layout },
  { id: "portfolio", label: "Portfolio", icon: Palette },
  { id: "business", label: "Business", icon: Briefcase },
  { id: "ecommerce", label: "E-Commerce", icon: ShoppingBag },
  { id: "blog", label: "Blog", icon: FileText },
  { id: "dashboard", label: "Dashboard", icon: Gauge },
];

export function TemplateMarketplace({ 
  open, 
  onOpenChange, 
  onSelectTemplate 
}: TemplateMarketplaceProps) {
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedCategory, setSelectedCategory] = useState("all");
  const [sortBy, setSortBy] = useState<"popular" | "newest" | "featured">("featured");
  const [previewTemplate, setPreviewTemplate] = useState<Template | null>(null);
  const [dbTemplates, setDbTemplates] = useState<Template[]>([]);

  // Combine local and database templates
  const allTemplates = [...starterTemplates, ...dbTemplates];

  // Filter templates
  const filteredTemplates = allTemplates.filter((template) => {
    const matchesSearch = 
      template.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      template.description.toLowerCase().includes(searchQuery.toLowerCase());
    const matchesCategory = 
      selectedCategory === "all" || template.category === selectedCategory;
    return matchesSearch && matchesCategory;
  });

  // Sort templates
  const sortedTemplates = [...filteredTemplates].sort((a, b) => {
    switch (sortBy) {
      case "popular":
        return (b.usesCount || 0) - (a.usesCount || 0);
      case "newest":
        return new Date(b.createdAt || 0).getTime() - new Date(a.createdAt || 0).getTime();
      case "featured":
        return (b.isFeatured ? 1 : 0) - (a.isFeatured ? 1 : 0);
      default:
        return 0;
    }
  });

  const handleUseTemplate = (template: Template) => {
    onSelectTemplate(template);
    onOpenChange(false);
  };

  return (
    <>
      <Dialog open={open} onOpenChange={onOpenChange}>
        <DialogContent className="max-w-4xl h-[80vh] p-0 overflow-hidden">
          <DialogHeader className="p-6 pb-0">
            <div className="flex items-center justify-between">
              <div>
                <DialogTitle className="flex items-center gap-2 text-2xl">
                  <Sparkles className="w-6 h-6 text-primary" />
                  Template Marketplace
                </DialogTitle>
                <p className="text-sm text-muted-foreground mt-1">
                  Start with a professionally designed template
                </p>
              </div>
            </div>

            {/* Search and Filters */}
            <div className="flex items-center gap-4 mt-4">
              <div className="relative flex-1">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
                <Input
                  placeholder="Search templates..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="pl-9"
                />
              </div>
              <div className="flex items-center gap-1 p-1 rounded-lg bg-muted/50">
                <Button
                  variant={sortBy === "featured" ? "secondary" : "ghost"}
                  size="sm"
                  onClick={() => setSortBy("featured")}
                  className="gap-1.5 h-8"
                >
                  <Star className="w-3.5 h-3.5" />
                  Featured
                </Button>
                <Button
                  variant={sortBy === "popular" ? "secondary" : "ghost"}
                  size="sm"
                  onClick={() => setSortBy("popular")}
                  className="gap-1.5 h-8"
                >
                  <TrendingUp className="w-3.5 h-3.5" />
                  Popular
                </Button>
                <Button
                  variant={sortBy === "newest" ? "secondary" : "ghost"}
                  size="sm"
                  onClick={() => setSortBy("newest")}
                  className="gap-1.5 h-8"
                >
                  <Clock className="w-3.5 h-3.5" />
                  Newest
                </Button>
              </div>
            </div>
          </DialogHeader>

          <div className="flex flex-1 overflow-hidden">
            {/* Category Sidebar */}
            <div className="w-48 border-r border-border/50 p-4">
              <p className="text-xs font-medium text-muted-foreground uppercase mb-2">
                Categories
              </p>
              <div className="space-y-1">
                {CATEGORIES.map((category) => (
                  <button
                    key={category.id}
                    onClick={() => setSelectedCategory(category.id)}
                    className={cn(
                      "flex items-center gap-2 w-full px-3 py-2 rounded-lg text-sm transition-colors",
                      selectedCategory === category.id
                        ? "bg-primary/10 text-primary font-medium"
                        : "text-muted-foreground hover:text-foreground hover:bg-muted/50"
                    )}
                  >
                    <category.icon className="w-4 h-4" />
                    {category.label}
                  </button>
                ))}
              </div>
            </div>

            {/* Template Grid */}
            <ScrollArea className="flex-1 p-6">
              {sortedTemplates.length === 0 ? (
                <div className="flex flex-col items-center justify-center h-64 text-center">
                  <Search className="w-12 h-12 text-muted-foreground/50 mb-4" />
                  <p className="text-muted-foreground">No templates found</p>
                  <p className="text-sm text-muted-foreground/70">
                    Try adjusting your search or filters
                  </p>
                </div>
              ) : (
                <div className="grid grid-cols-2 lg:grid-cols-3 gap-4">
                  {sortedTemplates.map((template) => (
                    <TemplateCard
                      key={template.id}
                      template={template}
                      onPreview={() => setPreviewTemplate(template)}
                      onUse={() => handleUseTemplate(template)}
                    />
                  ))}
                </div>
              )}
            </ScrollArea>
          </div>
        </DialogContent>
      </Dialog>

      {/* Template Preview Modal */}
      <TemplatePreview
        template={previewTemplate}
        open={!!previewTemplate}
        onOpenChange={(open) => !open && setPreviewTemplate(null)}
        onUse={() => {
          if (previewTemplate) {
            handleUseTemplate(previewTemplate);
            setPreviewTemplate(null);
          }
        }}
      />
    </>
  );
}
