import { useState } from "react";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { 
  FlaskConical, 
  Loader2, 
  Check, 
  Copy,
  Palette,
  Layout,
  Sparkles
} from "lucide-react";
import { cn } from "@/lib/utils";
import { toast } from "sonner";
import DOMPurify from "dompurify";

// Configure DOMPurify to allow safe HTML for previews
const sanitizeHtml = (html: string, css: string = "") => {
  const sanitizedHtml = DOMPurify.sanitize(html, {
    ALLOWED_TAGS: ['div', 'p', 'span', 'h1', 'h2', 'h3', 'h4', 'h5', 'h6', 'section', 'article', 'header', 'footer', 'nav', 'button', 'a', 'img', 'ul', 'ol', 'li', 'table', 'thead', 'tbody', 'tr', 'th', 'td', 'form', 'input', 'label', 'textarea', 'select', 'option', 'br', 'hr', 'strong', 'em', 'b', 'i', 'u', 'small', 'svg', 'path', 'circle', 'rect', 'line', 'polyline', 'polygon'],
    ALLOWED_ATTR: ['class', 'style', 'href', 'src', 'alt', 'title', 'id', 'name', 'type', 'value', 'placeholder', 'disabled', 'readonly', 'checked', 'width', 'height', 'viewBox', 'fill', 'stroke', 'stroke-width', 'd', 'cx', 'cy', 'r', 'x', 'y', 'x1', 'y1', 'x2', 'y2', 'points', 'xmlns'],
    FORBID_TAGS: ['script', 'iframe', 'object', 'embed', 'base', 'meta', 'link'],
    FORBID_ATTR: ['onerror', 'onload', 'onclick', 'onmouseover', 'onfocus', 'onblur', 'onchange', 'onsubmit', 'onkeydown', 'onkeyup', 'onkeypress'],
  });
  // CSS is less risky but we still sanitize to remove any potential javascript: URLs
  const sanitizedCss = css.replace(/javascript:/gi, '').replace(/expression\(/gi, '');
  return `<style>${sanitizedCss}</style>${sanitizedHtml}`;
};
interface Variant {
  name: string;
  description: string;
  hypothesis: string;
  html: string;
  css: string;
}

interface ABVariantGeneratorProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  originalHtml: string;
  originalCss: string;
  onSelectVariant: (html: string, css: string) => void;
}

const variantTypes = [
  { id: 'color', label: 'Color', icon: Palette, description: 'Different color palettes' },
  { id: 'layout', label: 'Layout', icon: Layout, description: 'Different arrangements' },
  { id: 'style', label: 'Style', icon: Sparkles, description: 'Different visual styles' },
  { id: 'all', label: 'All', icon: FlaskConical, description: 'Complete redesigns' },
];

export function ABVariantGenerator({ 
  open, 
  onOpenChange,
  originalHtml,
  originalCss,
  onSelectVariant
}: ABVariantGeneratorProps) {
  const [loading, setLoading] = useState(false);
  const [variantType, setVariantType] = useState<'color' | 'layout' | 'style' | 'all'>('all');
  const [variants, setVariants] = useState<Variant[]>([]);
  const [selectedVariant, setSelectedVariant] = useState<number | null>(null);
  const [copiedIdx, setCopiedIdx] = useState<number | null>(null);

  const generateVariants = async () => {
    setLoading(true);
    setVariants([]);
    setSelectedVariant(null);

    try {
      // Import supabase client to get auth token
      const { supabase } = await import('@/integrations/supabase/client');
      const { data: { session } } = await supabase.auth.getSession();
      
      if (!session) {
        toast.error("Please log in to generate variants");
        setLoading(false);
        return;
      }

      const response = await fetch(
        'https://didqlskmpdqtjhlghwir.supabase.co/functions/v1/ab-variants',
        {
          method: 'POST',
          headers: { 
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${session.access_token}`,
          },
          body: JSON.stringify({
            html: originalHtml,
            css: originalCss,
            variantType,
            count: 3,
          }),
        }
      );

      if (!response.ok) {
        const errorData = await response.json().catch(() => ({}));
        throw new Error(errorData.error || 'Failed to generate variants');
      }

      const data = await response.json();
      setVariants(data.variants || []);
      toast.success(`Generated ${data.variants?.length || 0} variants!`);
    } catch (error) {
      console.error('Variant generation error:', error);
      toast.error(error instanceof Error ? error.message : "Failed to generate variants. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  const copyVariant = async (variant: Variant, idx: number) => {
    const code = `<!-- ${variant.name} -->\n${variant.html}\n\n<style>\n${variant.css}\n</style>`;
    await navigator.clipboard.writeText(code);
    setCopiedIdx(idx);
    toast.success("Copied to clipboard");
    setTimeout(() => setCopiedIdx(null), 2000);
  };

  const handleSelectVariant = (variant: Variant) => {
    onSelectVariant(variant.html, variant.css);
    onOpenChange(false);
    toast.success(`Applied: ${variant.name}`);
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-4xl max-h-[85vh] flex flex-col">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <FlaskConical className="h-5 w-5 text-primary" />
            A/B Variant Generator
          </DialogTitle>
        </DialogHeader>

        <div className="space-y-4 py-4 flex-1 overflow-hidden flex flex-col">
          {/* Variant Type Selection */}
          {variants.length === 0 && (
            <>
              <div>
                <label className="text-sm font-medium mb-3 block">Variation Type</label>
                <div className="grid grid-cols-4 gap-2">
                  {variantTypes.map((type) => {
                    const Icon = type.icon;
                    return (
                      <button
                        key={type.id}
                        onClick={() => setVariantType(type.id as typeof variantType)}
                        className={cn(
                          "p-3 rounded-lg border text-left transition-all",
                          variantType === type.id
                            ? "border-primary bg-primary/5"
                            : "border-border hover:border-primary/50"
                        )}
                      >
                        <Icon className={cn(
                          "h-5 w-5 mb-2",
                          variantType === type.id ? "text-primary" : "text-muted-foreground"
                        )} />
                        <p className="font-medium text-sm">{type.label}</p>
                        <p className="text-xs text-muted-foreground">{type.description}</p>
                      </button>
                    );
                  })}
                </div>
              </div>

              <Button onClick={generateVariants} disabled={loading} className="w-full" size="lg">
                {loading ? (
                  <>
                    <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                    Generating Variants...
                  </>
                ) : (
                  <>
                    <FlaskConical className="h-4 w-4 mr-2" />
                    Generate 3 Variants
                  </>
                )}
              </Button>
            </>
          )}

          {/* Variants Display */}
          {variants.length > 0 && (
            <Tabs defaultValue="0" className="flex-1 flex flex-col overflow-hidden">
              <TabsList className="w-full justify-start">
                <TabsTrigger value="original">Original</TabsTrigger>
                {variants.map((variant, idx) => (
                  <TabsTrigger key={idx} value={String(idx)}>
                    {variant.name}
                  </TabsTrigger>
                ))}
              </TabsList>

              <TabsContent value="original" className="flex-1 overflow-hidden">
                <div className="h-full flex flex-col gap-4">
                  <div className="flex-1 border border-border rounded-lg overflow-hidden bg-background">
                    <div 
                      className="w-full h-full overflow-auto p-4"
                      dangerouslySetInnerHTML={{ 
                        __html: sanitizeHtml(originalHtml, originalCss) 
                      }}
                    />
                  </div>
                </div>
              </TabsContent>

              {variants.map((variant, idx) => (
                <TabsContent key={idx} value={String(idx)} className="flex-1 overflow-hidden">
                  <div className="h-full flex flex-col gap-4">
                    {/* Variant Info */}
                    <div className="flex items-start justify-between gap-4 p-3 bg-muted/50 rounded-lg">
                      <div>
                        <p className="text-sm text-muted-foreground">{variant.description}</p>
                        <p className="text-xs text-muted-foreground mt-1">
                          <strong>Hypothesis:</strong> {variant.hypothesis}
                        </p>
                      </div>
                      <div className="flex gap-2 flex-shrink-0">
                        <Button size="sm" variant="outline" onClick={() => copyVariant(variant, idx)}>
                          {copiedIdx === idx ? <Check className="h-4 w-4" /> : <Copy className="h-4 w-4" />}
                        </Button>
                        <Button size="sm" onClick={() => handleSelectVariant(variant)}>
                          Use This
                        </Button>
                      </div>
                    </div>

                    {/* Preview */}
                    <div className="flex-1 border border-border rounded-lg overflow-hidden bg-background">
                      <div 
                        className="w-full h-full overflow-auto p-4"
                        dangerouslySetInnerHTML={{ 
                          __html: sanitizeHtml(variant.html, variant.css) 
                        }}
                      />
                    </div>
                  </div>
                </TabsContent>
              ))}
            </Tabs>
          )}

          {/* Reset Button */}
          {variants.length > 0 && (
            <Button 
              variant="outline" 
              onClick={() => {
                setVariants([]);
                setSelectedVariant(null);
              }}
            >
              Generate New Variants
            </Button>
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
}
