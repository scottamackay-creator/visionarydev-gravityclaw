import { useState } from "react";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { ScrollArea } from "@/components/ui/scroll-area";
import { 
  Palette, 
  Loader2, 
  Check, 
  Copy,
  ExternalLink,
  Type
} from "lucide-react";
import { cn } from "@/lib/utils";
import { toast } from "sonner";

interface BrandKit {
  colors: {
    primary: string;
    secondary: string;
    accent: string;
    background: string;
    text: string;
    muted: string;
  };
  fonts: {
    heading: string;
    body: string;
  };
  style: {
    borderRadius: string;
    shadows: boolean;
    gradients: boolean;
    animations: boolean;
  };
  tone: string;
}

interface BrandKitExtractorProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onApplyBrand: (css: string, brandKit: BrandKit) => void;
}

export function BrandKitExtractor({ open, onOpenChange, onApplyBrand }: BrandKitExtractorProps) {
  const [url, setUrl] = useState("");
  const [loading, setLoading] = useState(false);
  const [brandKit, setBrandKit] = useState<BrandKit | null>(null);
  const [cssVariables, setCssVariables] = useState("");
  const [copied, setCopied] = useState(false);

  const extractBrand = async () => {
    if (!url.trim()) {
      toast.error("Please enter a URL");
      return;
    }

    // Validate URL
    try {
      new URL(url.startsWith('http') ? url : `https://${url}`);
    } catch {
      toast.error("Please enter a valid URL");
      return;
    }

    setLoading(true);
    setBrandKit(null);

    try {
      const response = await fetch(
        'https://didqlskmpdqtjhlghwir.supabase.co/functions/v1/brand-analyzer',
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ url: url.startsWith('http') ? url : `https://${url}` }),
        }
      );

      if (!response.ok) throw new Error('Failed to extract brand');

      const data = await response.json();
      setBrandKit(data.brandKit);
      setCssVariables(data.cssVariables);
      toast.success("Brand kit extracted!");
    } catch (error) {
      console.error('Brand extraction error:', error);
      toast.error("Failed to extract brand. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  const copyCSS = async () => {
    await navigator.clipboard.writeText(cssVariables);
    setCopied(true);
    toast.success("CSS copied to clipboard");
    setTimeout(() => setCopied(false), 2000);
  };

  const handleApply = () => {
    if (brandKit && cssVariables) {
      onApplyBrand(cssVariables, brandKit);
      onOpenChange(false);
      toast.success("Brand kit applied!");
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-lg">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Palette className="h-5 w-5 text-primary" />
            Brand Kit Extractor
          </DialogTitle>
        </DialogHeader>

        <div className="space-y-4 py-4">
          {/* URL Input */}
          <div className="flex gap-2">
            <Input
              value={url}
              onChange={(e) => setUrl(e.target.value)}
              placeholder="Enter website URL (e.g., stripe.com)"
              className="flex-1"
              onKeyDown={(e) => e.key === 'Enter' && extractBrand()}
            />
            <Button onClick={extractBrand} disabled={loading}>
              {loading ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <ExternalLink className="h-4 w-4" />
              )}
            </Button>
          </div>

          {/* Results */}
          {brandKit && (
            <ScrollArea className="h-80">
              <div className="space-y-6">
                {/* Colors */}
                <div>
                  <h4 className="text-sm font-medium mb-3 flex items-center gap-2">
                    <Palette className="h-4 w-4" />
                    Colors
                  </h4>
                  <div className="grid grid-cols-3 gap-2">
                    {Object.entries(brandKit.colors).map(([name, color]) => (
                      <div
                        key={name}
                        className="flex items-center gap-2 p-2 rounded-lg border border-border"
                      >
                        <div
                          className="w-8 h-8 rounded-md border border-border flex-shrink-0"
                          style={{ backgroundColor: color }}
                        />
                        <div className="min-w-0">
                          <p className="text-xs font-medium capitalize truncate">{name}</p>
                          <p className="text-[10px] text-muted-foreground uppercase">{color}</p>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>

                {/* Typography */}
                <div>
                  <h4 className="text-sm font-medium mb-3 flex items-center gap-2">
                    <Type className="h-4 w-4" />
                    Typography
                  </h4>
                  <div className="space-y-2">
                    <div className="p-3 rounded-lg border border-border">
                      <p className="text-xs text-muted-foreground mb-1">Heading</p>
                      <p className="font-medium" style={{ fontFamily: brandKit.fonts.heading }}>
                        {brandKit.fonts.heading}
                      </p>
                    </div>
                    <div className="p-3 rounded-lg border border-border">
                      <p className="text-xs text-muted-foreground mb-1">Body</p>
                      <p style={{ fontFamily: brandKit.fonts.body }}>
                        {brandKit.fonts.body}
                      </p>
                    </div>
                  </div>
                </div>

                {/* Style */}
                <div>
                  <h4 className="text-sm font-medium mb-3">Style</h4>
                  <div className="flex flex-wrap gap-2">
                    <Badge variant="secondary">
                      Corners: {brandKit.style.borderRadius}
                    </Badge>
                    {brandKit.style.shadows && <Badge variant="secondary">Shadows</Badge>}
                    {brandKit.style.gradients && <Badge variant="secondary">Gradients</Badge>}
                    {brandKit.style.animations && <Badge variant="secondary">Animations</Badge>}
                  </div>
                </div>

                {/* Tone */}
                <div>
                  <h4 className="text-sm font-medium mb-2">Brand Tone</h4>
                  <p className="text-sm text-muted-foreground">{brandKit.tone}</p>
                </div>

                {/* CSS Preview */}
                <div>
                  <h4 className="text-sm font-medium mb-2">CSS Variables</h4>
                  <div className="relative">
                    <pre className="p-3 bg-muted rounded-lg text-xs overflow-x-auto">
                      {cssVariables}
                    </pre>
                    <Button
                      size="sm"
                      variant="ghost"
                      className="absolute top-2 right-2"
                      onClick={copyCSS}
                    >
                      {copied ? <Check className="h-4 w-4" /> : <Copy className="h-4 w-4" />}
                    </Button>
                  </div>
                </div>
              </div>
            </ScrollArea>
          )}

          {/* Actions */}
          {brandKit && (
            <div className="flex gap-2 pt-2">
              <Button variant="outline" onClick={copyCSS} className="flex-1">
                <Copy className="h-4 w-4 mr-2" />
                Copy CSS
              </Button>
              <Button onClick={handleApply} className="flex-1">
                <Check className="h-4 w-4 mr-2" />
                Apply Brand
              </Button>
            </div>
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
}
