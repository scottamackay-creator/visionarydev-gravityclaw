import { useState, useEffect, useMemo } from "react";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { supabase } from "@/integrations/supabase/client";
import { 
  Search, 
  Layout, 
  Navigation, 
  CreditCard, 
  MessageSquare, 
  Grid3X3,
  FileText,
  Sparkles,
  Copy,
  Check,
  Loader2
} from "lucide-react";
import { cn } from "@/lib/utils";
import { toast } from "sonner";
import DOMPurify from "dompurify";

// Configure DOMPurify to allow safe HTML for component previews
const sanitizeHtml = (html: string, css: string = "") => {
  const sanitizedHtml = DOMPurify.sanitize(html, {
    ALLOWED_TAGS: ['div', 'p', 'span', 'h1', 'h2', 'h3', 'h4', 'h5', 'h6', 'section', 'article', 'header', 'footer', 'nav', 'button', 'a', 'img', 'ul', 'ol', 'li', 'table', 'thead', 'tbody', 'tr', 'th', 'td', 'form', 'input', 'label', 'textarea', 'select', 'option', 'br', 'hr', 'strong', 'em', 'b', 'i', 'u', 'small', 'svg', 'path', 'circle', 'rect', 'line', 'polyline', 'polygon'],
    ALLOWED_ATTR: ['class', 'style', 'href', 'src', 'alt', 'title', 'id', 'name', 'type', 'value', 'placeholder', 'disabled', 'readonly', 'checked', 'width', 'height', 'viewBox', 'fill', 'stroke', 'stroke-width', 'd', 'cx', 'cy', 'r', 'x', 'y', 'x1', 'y1', 'x2', 'y2', 'points', 'xmlns'],
    FORBID_TAGS: ['script', 'iframe', 'object', 'embed', 'base', 'meta', 'link'],
    FORBID_ATTR: ['onerror', 'onload', 'onclick', 'onmouseover', 'onfocus', 'onblur', 'onchange', 'onsubmit', 'onkeydown', 'onkeyup', 'onkeypress'],
  });
  const sanitizedCss = css.replace(/javascript:/gi, '').replace(/expression\(/gi, '');
  return `<style>${sanitizedCss}</style>${sanitizedHtml}`;
};

interface ComponentTemplate {
  id: string;
  name: string;
  category: string;
  description: string | null;
  html_template: string;
  css_template: string | null;
  tags: string[] | null;
  is_featured: boolean | null;
  usage_count: number | null;
}

interface ComponentLibraryBrowserProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onInsertComponent: (html: string, css: string) => void;
}

const categoryIcons: Record<string, React.ElementType> = {
  hero: Layout,
  nav: Navigation,
  card: CreditCard,
  pricing: CreditCard,
  testimonials: MessageSquare,
  features: Grid3X3,
  footer: Layout,
  form: FileText,
  cta: Sparkles,
  faq: MessageSquare,
};

const categories = [
  { id: 'all', label: 'All' },
  { id: 'hero', label: 'Hero' },
  { id: 'nav', label: 'Navigation' },
  { id: 'card', label: 'Cards' },
  { id: 'features', label: 'Features' },
  { id: 'pricing', label: 'Pricing' },
  { id: 'testimonials', label: 'Testimonials' },
  { id: 'form', label: 'Forms' },
  { id: 'cta', label: 'CTA' },
  { id: 'faq', label: 'FAQ' },
  { id: 'footer', label: 'Footer' },
];

export function ComponentLibraryBrowser({ 
  open, 
  onOpenChange,
  onInsertComponent 
}: ComponentLibraryBrowserProps) {
  const [components, setComponents] = useState<ComponentTemplate[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [selectedCategory, setSelectedCategory] = useState("all");
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [previewComponent, setPreviewComponent] = useState<ComponentTemplate | null>(null);

  // Load components
  useEffect(() => {
    if (!open) return;

    const loadComponents = async () => {
      setLoading(true);
      try {
        const { data, error } = await supabase
          .from('component_library')
          .select('*')
          .order('usage_count', { ascending: false });

        if (error) throw error;
        setComponents(data || []);
      } catch (error) {
        console.error('Failed to load components:', error);
        toast.error('Failed to load component library');
      } finally {
        setLoading(false);
      }
    };

    loadComponents();
  }, [open]);

  // Filter components
  const filteredComponents = useMemo(() => {
    return components.filter(comp => {
      const matchesCategory = selectedCategory === 'all' || comp.category === selectedCategory;
      const matchesSearch = !search || 
        comp.name.toLowerCase().includes(search.toLowerCase()) ||
        comp.description?.toLowerCase().includes(search.toLowerCase()) ||
        comp.tags?.some(tag => tag.toLowerCase().includes(search.toLowerCase()));
      return matchesCategory && matchesSearch;
    });
  }, [components, selectedCategory, search]);

  // Handle insert
  const handleInsert = async (component: ComponentTemplate) => {
    onInsertComponent(component.html_template, component.css_template || '');
    
    // Increment usage count
    try {
      await supabase
        .from('component_library')
        .update({ usage_count: (component.usage_count || 0) + 1 })
        .eq('id', component.id);
    } catch (error) {
      // Silent fail for analytics
    }

    toast.success(`Inserted ${component.name}`);
    onOpenChange(false);
  };

  // Handle copy
  const handleCopy = async (component: ComponentTemplate) => {
    const code = `<!-- ${component.name} -->
${component.html_template}

<style>
${component.css_template || ''}
</style>`;
    
    await navigator.clipboard.writeText(code);
    setCopiedId(component.id);
    toast.success('Copied to clipboard');
    setTimeout(() => setCopiedId(null), 2000);
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-4xl max-h-[85vh] flex flex-col p-0">
        <DialogHeader className="px-6 pt-6 pb-4 border-b border-border">
          <DialogTitle className="flex items-center gap-2">
            <Grid3X3 className="h-5 w-5 text-primary" />
            Component Library
          </DialogTitle>
          
          {/* Search */}
          <div className="relative mt-4">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
            <Input
              placeholder="Search components..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="pl-10"
            />
          </div>
        </DialogHeader>

        {/* Category Tabs */}
        <Tabs value={selectedCategory} onValueChange={setSelectedCategory} className="flex-1 flex flex-col overflow-hidden">
          <div className="px-6 border-b border-border">
            <TabsList className="h-auto p-1 bg-transparent flex-wrap justify-start gap-1">
              {categories.map((cat) => (
                <TabsTrigger
                  key={cat.id}
                  value={cat.id}
                  className="data-[state=active]:bg-primary data-[state=active]:text-primary-foreground px-3 py-1.5 text-sm"
                >
                  {cat.label}
                </TabsTrigger>
              ))}
            </TabsList>
          </div>

          <ScrollArea className="flex-1 p-6">
            {loading ? (
              <div className="flex items-center justify-center h-48">
                <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
              </div>
            ) : filteredComponents.length === 0 ? (
              <div className="flex flex-col items-center justify-center h-48 text-muted-foreground">
                <Grid3X3 className="h-12 w-12 mb-4 opacity-50" />
                <p>No components found</p>
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {filteredComponents.map((component) => {
                  const Icon = categoryIcons[component.category] || Grid3X3;
                  
                  return (
                    <div
                      key={component.id}
                      className={cn(
                        "group relative border border-border rounded-lg overflow-hidden",
                        "bg-card hover:border-primary/50 transition-all duration-200",
                        "hover:shadow-lg hover:shadow-primary/5"
                      )}
                    >
                      {/* Preview Area */}
                      <div 
                        className="h-32 bg-muted/30 border-b border-border overflow-hidden cursor-pointer"
                        onClick={() => setPreviewComponent(component)}
                      >
                        <div 
                          className="w-full h-full transform scale-[0.3] origin-top-left"
                          style={{ width: '333%', height: '333%' }}
                          dangerouslySetInnerHTML={{ 
                            __html: sanitizeHtml(component.html_template, component.css_template || '') 
                          }}
                        />
                      </div>

                      {/* Info */}
                      <div className="p-4">
                        <div className="flex items-start justify-between gap-2 mb-2">
                          <div className="flex items-center gap-2">
                            <Icon className="h-4 w-4 text-primary" />
                            <h3 className="font-semibold text-sm">{component.name}</h3>
                          </div>
                          {component.is_featured && (
                            <Badge variant="secondary" className="text-[10px]">
                              Featured
                            </Badge>
                          )}
                        </div>
                        
                        <p className="text-xs text-muted-foreground line-clamp-2 mb-3">
                          {component.description}
                        </p>

                        {/* Tags */}
                        <div className="flex flex-wrap gap-1 mb-3">
                          {component.tags?.slice(0, 3).map((tag) => (
                            <span 
                              key={tag}
                              className="text-[10px] px-1.5 py-0.5 bg-muted rounded-full text-muted-foreground"
                            >
                              {tag}
                            </span>
                          ))}
                        </div>

                        {/* Actions */}
                        <div className="flex gap-2">
                          <Button 
                            size="sm" 
                            className="flex-1"
                            onClick={() => handleInsert(component)}
                          >
                            Insert
                          </Button>
                          <Button
                            size="sm"
                            variant="outline"
                            onClick={() => handleCopy(component)}
                          >
                            {copiedId === component.id ? (
                              <Check className="h-4 w-4" />
                            ) : (
                              <Copy className="h-4 w-4" />
                            )}
                          </Button>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </ScrollArea>
        </Tabs>

        {/* Preview Modal */}
        {previewComponent && (
          <Dialog open={!!previewComponent} onOpenChange={() => setPreviewComponent(null)}>
            <DialogContent className="max-w-3xl max-h-[80vh] overflow-auto">
              <DialogHeader>
                <DialogTitle>{previewComponent.name}</DialogTitle>
              </DialogHeader>
              <div 
                className="bg-background border border-border rounded-lg p-4 overflow-auto"
                dangerouslySetInnerHTML={{ 
                  __html: sanitizeHtml(previewComponent.html_template, previewComponent.css_template || '') 
                }}
              />
              <div className="flex gap-2 justify-end">
                <Button variant="outline" onClick={() => handleCopy(previewComponent)}>
                  <Copy className="h-4 w-4 mr-2" />
                  Copy Code
                </Button>
                <Button onClick={() => {
                  handleInsert(previewComponent);
                  setPreviewComponent(null);
                }}>
                  Insert Component
                </Button>
              </div>
            </DialogContent>
          </Dialog>
        )}
      </DialogContent>
    </Dialog>
  );
}
