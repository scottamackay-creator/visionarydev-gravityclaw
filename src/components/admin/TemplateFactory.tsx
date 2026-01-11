import { useState } from 'react';
import { 
  Factory, Wand2, Copy, Loader2, Play, 
  Palette, Layout, Type, Sparkles, Download
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Label } from '@/components/ui/label';
import { Slider } from '@/components/ui/slider';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Checkbox } from '@/components/ui/checkbox';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/contexts/AuthContext';
import { toast } from 'sonner';

interface Variant {
  id: string;
  name: string;
  html: string;
  css: string;
  theme: string;
}

const VARIATION_TYPES = [
  { id: 'color', label: 'Color Schemes', icon: Palette },
  { id: 'layout', label: 'Layouts', icon: Layout },
  { id: 'typography', label: 'Typography', icon: Type },
  { id: 'style', label: 'Visual Styles', icon: Sparkles },
];

const COLOR_THEMES = [
  'aurora', 'sunset', 'ocean', 'forest', 'neon', 'minimal', 
  'corporate', 'vibrant', 'pastel', 'monochrome'
];

export function TemplateFactory() {
  const { user } = useAuth();
  const [sourceHtml, setSourceHtml] = useState('');
  const [variantCount, setVariantCount] = useState([5]);
  const [variationTypes, setVariationTypes] = useState<string[]>(['color', 'style']);
  const [generating, setGenerating] = useState(false);
  const [variants, setVariants] = useState<Variant[]>([]);
  const [selectedVariants, setSelectedVariants] = useState<string[]>([]);
  const [previewVariant, setPreviewVariant] = useState<Variant | null>(null);

  const toggleVariationType = (type: string) => {
    setVariationTypes(prev => 
      prev.includes(type) 
        ? prev.filter(t => t !== type)
        : [...prev, type]
    );
  };

  const handleGenerate = async () => {
    if (!sourceHtml.trim() || !user) {
      toast.error('Please provide source HTML');
      return;
    }

    setGenerating(true);
    setVariants([]);

    try {
      const { data: { session } } = await supabase.auth.getSession();
      if (!session) throw new Error('Not authenticated');

      // Generate variants using Godmode
      const generatedVariants: Variant[] = [];

      for (let i = 0; i < variantCount[0]; i++) {
        const theme = COLOR_THEMES[i % COLOR_THEMES.length];
        const prompt = `Take this HTML and create a ${theme} themed variant. 
Apply a ${theme} color palette and matching style.
Only output the modified HTML in a code block.

Source HTML:
${sourceHtml}`;

        const response = await fetch(`${import.meta.env.VITE_SUPABASE_URL}/functions/v1/grok-chat`, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${session.access_token}`,
          },
          body: JSON.stringify({
            messages: [{ role: 'user', content: prompt }],
            persona: 'godmode',
          }),
        });

        if (!response.ok) continue;

        const reader = response.body?.getReader();
        if (!reader) continue;

        const decoder = new TextDecoder();
        let fullContent = '';

        while (true) {
          const { done, value } = await reader.read();
          if (done) break;

          const chunk = decoder.decode(value);
          const lines = chunk.split('\n');

          for (const line of lines) {
            if (line.startsWith('data: ') && line.slice(6) !== '[DONE]') {
              try {
                const parsed = JSON.parse(line.slice(6));
                if (parsed.content) fullContent += parsed.content;
              } catch {
                // Skip
              }
            }
          }
        }

        // Extract HTML from response
        const htmlMatch = fullContent.match(/```html\n([\s\S]*?)```/);
        if (htmlMatch) {
          generatedVariants.push({
            id: `variant-${i}`,
            name: `${theme.charAt(0).toUpperCase() + theme.slice(1)} Variant`,
            html: htmlMatch[1],
            css: '',
            theme,
          });
        }
      }

      setVariants(generatedVariants);
      toast.success(`Generated ${generatedVariants.length} variants`);
    } catch (err) {
      console.error('Generation failed:', err);
      toast.error('Failed to generate variants');
    } finally {
      setGenerating(false);
    }
  };

  const handleSaveSelected = async () => {
    if (!user || selectedVariants.length === 0) {
      toast.error('Select variants to save');
      return;
    }

    try {
      const toSave = variants.filter(v => selectedVariants.includes(v.id));
      
      for (const variant of toSave) {
        await supabase.from('admin_templates').insert({
          admin_id: user.id,
          name: variant.name,
          category: 'generated',
          html_template: variant.html,
          css_template: variant.css || null,
          tags: ['generated', variant.theme],
        });
      }

      toast.success(`Saved ${toSave.length} templates to library`);
      setSelectedVariants([]);
    } catch (err) {
      console.error('Failed to save:', err);
      toast.error('Failed to save templates');
    }
  };

  const toggleSelectAll = () => {
    if (selectedVariants.length === variants.length) {
      setSelectedVariants([]);
    } else {
      setSelectedVariants(variants.map(v => v.id));
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center gap-3">
        <div className="p-2 rounded-lg bg-gradient-to-br from-amber-500/20 to-orange-500/20">
          <Factory className="h-5 w-5 text-amber-500" />
        </div>
        <div>
          <h2 className="text-xl font-semibold">Template Factory</h2>
          <p className="text-sm text-muted-foreground">Generate multiple template variations automatically</p>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Left: Source & Config */}
        <div className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle className="text-base">Source Template</CardTitle>
            </CardHeader>
            <CardContent>
              <Textarea 
                value={sourceHtml}
                onChange={(e) => setSourceHtml(e.target.value)}
                placeholder="Paste your HTML template here..."
                rows={10}
                className="font-mono text-sm"
              />
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle className="text-base">Variation Settings</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="space-y-2">
                <Label>Number of Variants: {variantCount[0]}</Label>
                <Slider 
                  value={variantCount}
                  onValueChange={setVariantCount}
                  min={1}
                  max={10}
                  step={1}
                />
              </div>

              <div className="space-y-2">
                <Label>Variation Types</Label>
                <div className="grid grid-cols-2 gap-2">
                  {VARIATION_TYPES.map((type) => (
                    <Button
                      key={type.id}
                      variant={variationTypes.includes(type.id) ? 'default' : 'outline'}
                      size="sm"
                      onClick={() => toggleVariationType(type.id)}
                      className="justify-start"
                    >
                      <type.icon className="h-4 w-4 mr-2" />
                      {type.label}
                    </Button>
                  ))}
                </div>
              </div>

              <Button 
                onClick={handleGenerate} 
                disabled={generating || !sourceHtml.trim()}
                className="w-full"
              >
                {generating ? (
                  <>
                    <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                    Generating...
                  </>
                ) : (
                  <>
                    <Wand2 className="h-4 w-4 mr-2" />
                    Generate Variants
                  </>
                )}
              </Button>
            </CardContent>
          </Card>
        </div>

        {/* Right: Generated Variants */}
        <div className="space-y-4">
          <Card className="h-full">
            <CardHeader className="flex flex-row items-center justify-between">
              <CardTitle className="text-base">Generated Variants</CardTitle>
              {variants.length > 0 && (
                <div className="flex items-center gap-2">
                  <Button variant="ghost" size="sm" onClick={toggleSelectAll}>
                    {selectedVariants.length === variants.length ? 'Deselect All' : 'Select All'}
                  </Button>
                  <Button 
                    size="sm" 
                    onClick={handleSaveSelected}
                    disabled={selectedVariants.length === 0}
                  >
                    <Download className="h-4 w-4 mr-2" />
                    Save Selected ({selectedVariants.length})
                  </Button>
                </div>
              )}
            </CardHeader>
            <CardContent>
              {variants.length === 0 ? (
                <div className="text-center py-12 text-muted-foreground">
                  <Factory className="h-12 w-12 mx-auto mb-4 opacity-50" />
                  <p>No variants generated yet</p>
                  <p className="text-sm">Paste source HTML and click Generate</p>
                </div>
              ) : (
                <ScrollArea className="h-[500px]">
                  <div className="space-y-3">
                    {variants.map((variant) => (
                      <div 
                        key={variant.id}
                        className={`
                          p-3 rounded-lg border cursor-pointer transition-colors
                          ${selectedVariants.includes(variant.id) ? 'border-primary bg-primary/5' : 'hover:bg-muted/50'}
                        `}
                        onClick={() => setPreviewVariant(variant)}
                      >
                        <div className="flex items-center gap-3">
                          <Checkbox 
                            checked={selectedVariants.includes(variant.id)}
                            onCheckedChange={(checked) => {
                              if (checked) {
                                setSelectedVariants(prev => [...prev, variant.id]);
                              } else {
                                setSelectedVariants(prev => prev.filter(id => id !== variant.id));
                              }
                            }}
                            onClick={(e) => e.stopPropagation()}
                          />
                          <div className="flex-1 min-w-0">
                            <p className="font-medium">{variant.name}</p>
                            <Badge variant="secondary" className="text-xs">
                              {variant.theme}
                            </Badge>
                          </div>
                          <Button 
                            variant="ghost" 
                            size="sm"
                            onClick={(e) => {
                              e.stopPropagation();
                              setPreviewVariant(variant);
                            }}
                          >
                            Preview
                          </Button>
                        </div>
                      </div>
                    ))}
                  </div>
                </ScrollArea>
              )}
            </CardContent>
          </Card>
        </div>
      </div>

      {/* Preview Dialog */}
      {previewVariant && (
        <Card className="mt-6">
          <CardHeader className="flex flex-row items-center justify-between">
            <CardTitle className="text-base">{previewVariant.name} - Preview</CardTitle>
            <Button variant="ghost" size="sm" onClick={() => setPreviewVariant(null)}>
              Close
            </Button>
          </CardHeader>
          <CardContent>
            <div className="border rounded-lg overflow-hidden bg-white" style={{ height: '400px' }}>
              <iframe
                srcDoc={`
                  <!DOCTYPE html>
                  <html>
                    <head>
                      <link href="https://fonts.googleapis.com/css2?family=Inter:wght@300;400;500;600;700;800&display=swap" rel="stylesheet">
                      <style>
                        * { margin: 0; padding: 0; box-sizing: border-box; }
                        body { font-family: 'Inter', sans-serif; }
                        ${previewVariant.css}
                      </style>
                    </head>
                    <body>${previewVariant.html}</body>
                  </html>
                `}
                className="w-full h-full border-0"
                sandbox="allow-scripts"
              />
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  );
}
