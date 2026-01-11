import { useState, useRef } from 'react';
import { 
  Wand2, Save, Undo, Redo, Layout, 
  Sparkles, Code, Eye, Settings, Image, Loader2, Copy, Check, FolderPlus
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Slider } from '@/components/ui/slider';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { ResizablePanelGroup, ResizablePanel, ResizableHandle } from '@/components/ui/resizable';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/contexts/AuthContext';
import { toast } from 'sonner';

interface CreationState {
  html: string;
  css: string;
  js: string;
}

interface HistoryEntry {
  state: CreationState;
  timestamp: Date;
  description: string;
}

export function CreationStudio() {
  const { user } = useAuth();
  const [prompt, setPrompt] = useState('');
  const [currentState, setCurrentState] = useState<CreationState>({
    html: '',
    css: '',
    js: '',
  });
  const [history, setHistory] = useState<HistoryEntry[]>([]);
  const [historyIndex, setHistoryIndex] = useState(-1);
  const [isGenerating, setIsGenerating] = useState(false);
  const [isStreaming, setIsStreaming] = useState(false);
  const [streamedContent, setStreamedContent] = useState('');
  const [viewMode, setViewMode] = useState<'split' | 'preview' | 'code'>('split');
  const [previewDevice, setPreviewDevice] = useState<'desktop' | 'tablet' | 'mobile'>('desktop');
  const previewRef = useRef<HTMLIFrameElement>(null);
  const abortControllerRef = useRef<AbortController | null>(null);

  // Image generation state
  const [imagePrompt, setImagePrompt] = useState('');
  const [imageStyle, setImageStyle] = useState<'hero' | 'icon' | 'background' | 'illustration' | 'photo'>('illustration');
  const [imageAspectRatio, setImageAspectRatio] = useState<'1:1' | '16:9' | '4:3' | '9:16'>('16:9');
  const [isGeneratingImage, setIsGeneratingImage] = useState(false);
  const [generatedImages, setGeneratedImages] = useState<Array<{ url: string; prompt: string; savedToLibrary?: boolean }>>([]);
  const [copiedIndex, setCopiedIndex] = useState<number | null>(null);

  // Properties panel state
  const [properties, setProperties] = useState({
    primaryColor: '#667eea',
    secondaryColor: '#764ba2',
    fontFamily: 'Inter',
    borderRadius: 12,
    spacing: 24,
    theme: 'dark',
  });

  // Save state to history
  const saveToHistory = (description: string) => {
    const newEntry: HistoryEntry = {
      state: { ...currentState },
      timestamp: new Date(),
      description,
    };
    
    // Remove any future history if we're not at the end
    const newHistory = history.slice(0, historyIndex + 1);
    newHistory.push(newEntry);
    
    setHistory(newHistory);
    setHistoryIndex(newHistory.length - 1);
  };

  // Undo
  const handleUndo = () => {
    if (historyIndex > 0) {
      setHistoryIndex(historyIndex - 1);
      setCurrentState(history[historyIndex - 1].state);
    }
  };

  // Redo
  const handleRedo = () => {
    if (historyIndex < history.length - 1) {
      setHistoryIndex(historyIndex + 1);
      setCurrentState(history[historyIndex + 1].state);
    }
  };

  // Generate with Godmode
  const handleGenerate = async () => {
    if (!prompt.trim() || !user) return;
    
    setIsGenerating(true);
    setIsStreaming(true);
    setStreamedContent('');
    
    abortControllerRef.current = new AbortController();

    try {
      const { data: { session } } = await supabase.auth.getSession();
      if (!session) throw new Error('Not authenticated');

      const response = await fetch(`${import.meta.env.VITE_SUPABASE_URL}/functions/v1/grok-chat`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${session.access_token}`,
        },
        body: JSON.stringify({
          messages: [
            { role: 'user', content: prompt }
          ],
          persona: 'godmode',
        }),
        signal: abortControllerRef.current.signal,
      });

      if (!response.ok) throw new Error('Generation failed');

      const reader = response.body?.getReader();
      if (!reader) throw new Error('No response body');

      const decoder = new TextDecoder();
      let fullContent = '';

      while (true) {
        const { done, value } = await reader.read();
        if (done) break;

        const chunk = decoder.decode(value);
        const lines = chunk.split('\n');

        for (const line of lines) {
          if (line.startsWith('data: ')) {
            const data = line.slice(6);
            if (data === '[DONE]') continue;
            
            try {
              const parsed = JSON.parse(data);
              if (parsed.content) {
                fullContent += parsed.content;
                setStreamedContent(fullContent);
              }
            } catch {
              // Skip invalid JSON
            }
          }
        }
      }

      // Parse the generated content for HTML/CSS/JS
      const htmlMatch = fullContent.match(/```html\n([\s\S]*?)```/);
      const cssMatch = fullContent.match(/<style>([\s\S]*?)<\/style>/);
      const jsMatch = fullContent.match(/<script>([\s\S]*?)<\/script>/);

      if (htmlMatch) {
        const newState: CreationState = {
          html: htmlMatch[1],
          css: cssMatch ? cssMatch[1] : currentState.css,
          js: jsMatch ? jsMatch[1] : currentState.js,
        };
        setCurrentState(newState);
        saveToHistory(`Generated: ${prompt.slice(0, 50)}...`);
      }

      toast.success('Generation complete!');
    } catch (err) {
      if ((err as Error).name !== 'AbortError') {
        console.error('Generation failed:', err);
        toast.error('Failed to generate');
      }
    } finally {
      setIsGenerating(false);
      setIsStreaming(false);
    }
  };

  const handleStop = () => {
    abortControllerRef.current?.abort();
    setIsGenerating(false);
    setIsStreaming(false);
  };

  // Generate AI Image
  const handleGenerateImage = async () => {
    if (!imagePrompt.trim()) return;
    
    setIsGeneratingImage(true);
    
    try {
      const { data: { session } } = await supabase.auth.getSession();
      if (!session) throw new Error('Not authenticated');

      const response = await fetch(`${import.meta.env.VITE_SUPABASE_URL}/functions/v1/generate-image`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${session.access_token}`,
        },
        body: JSON.stringify({
          prompt: imagePrompt,
          style: imageStyle,
          aspectRatio: imageAspectRatio,
        }),
      });

      const data = await response.json();
      
      if (!data.success) {
        throw new Error(data.error || 'Image generation failed');
      }

      setGeneratedImages(prev => [{ url: data.imageUrl, prompt: imagePrompt }, ...prev]);
      toast.success('Image generated!');
    } catch (err) {
      console.error('Image generation failed:', err);
      toast.error('Failed to generate image');
    } finally {
      setIsGeneratingImage(false);
    }
  };

  // Copy image to clipboard as HTML
  const handleCopyImageHtml = async (imageUrl: string, index: number) => {
    const htmlSnippet = `<img src="${imageUrl}" alt="Generated image" class="w-full h-auto rounded-lg" />`;
    await navigator.clipboard.writeText(htmlSnippet);
    setCopiedIndex(index);
    setTimeout(() => setCopiedIndex(null), 2000);
    toast.success('Image HTML copied!');
  };

  // Insert image into current HTML
  const handleInsertImage = (imageUrl: string) => {
    const imageHtml = `<img src="${imageUrl}" alt="Generated image" class="w-full h-auto rounded-lg" />`;
    setCurrentState(prev => ({
      ...prev,
      html: prev.html + '\n' + imageHtml
    }));
    saveToHistory('Inserted generated image');
    toast.success('Image inserted into HTML!');
  };

  // Save generated image to Media Library
  const handleSaveImageToLibrary = async (imageUrl: string, prompt: string) => {
    if (!user) return;

    try {
      // Convert base64 to blob
      const response = await fetch(imageUrl);
      const blob = await response.blob();
      
      // Generate filename
      const fileName = `${user.id}/generated-${Date.now()}-${Math.random().toString(36).slice(2)}.png`;

      // Upload to storage
      const { error: uploadError } = await supabase.storage
        .from('admin-assets')
        .upload(fileName, blob, { contentType: 'image/png' });

      if (uploadError) throw uploadError;

      // Get public URL
      const { data: { publicUrl } } = supabase.storage
        .from('admin-assets')
        .getPublicUrl(fileName);

      // Save to database
      const { error: dbError } = await supabase
        .from('admin_assets')
        .insert({
          admin_id: user.id,
          file_name: `AI Generated - ${prompt.slice(0, 30)}...`,
          file_path: fileName,
          file_type: 'image/png',
          file_size: blob.size,
          file_url: publicUrl,
          category: 'images',
          tags: ['ai-generated', imageStyle],
        });

      if (dbError) throw dbError;

      // Update the generated image URL to use the public URL
      setGeneratedImages(prev => 
        prev.map(img => 
          img.url === imageUrl ? { ...img, url: publicUrl, savedToLibrary: true } : img
        )
      );

      toast.success('Image saved to Media Library!');
    } catch (err) {
      console.error('Failed to save image:', err);
      toast.error('Failed to save image to library');
    }
  };

  // Save to library
  const handleSaveToLibrary = async () => {
    if (!user || !currentState.html) {
      toast.error('Nothing to save');
      return;
    }

    const name = window.prompt('Template name:');
    if (!name) return;

    try {
      const { error } = await supabase
        .from('admin_templates')
        .insert({
          admin_id: user.id,
          name,
          category: 'other',
          html_template: currentState.html,
          css_template: currentState.css || null,
          js_template: currentState.js || null,
        });

      if (error) throw error;
      toast.success('Saved to library!');
    } catch (err) {
      console.error('Failed to save:', err);
      toast.error('Failed to save');
    }
  };

  // Generate preview HTML
  const previewHtml = `
    <!DOCTYPE html>
    <html>
      <head>
        <meta charset="UTF-8">
        <meta name="viewport" content="width=device-width, initial-scale=1.0">
        <link href="https://fonts.googleapis.com/css2?family=Inter:wght@300;400;500;600;700;800;900&display=swap" rel="stylesheet">
        <style>
          * { margin: 0; padding: 0; box-sizing: border-box; }
          body { 
            font-family: '${properties.fontFamily}', system-ui, sans-serif;
            background: ${properties.theme === 'dark' ? '#0a0a0a' : '#fafafa'};
            color: ${properties.theme === 'dark' ? '#fafafa' : '#0a0a0a'};
          }
          ${currentState.css}
        </style>
      </head>
      <body>
        ${currentState.html}
        <script>${currentState.js}</script>
      </body>
    </html>
  `;

  const deviceWidths = {
    desktop: '100%',
    tablet: '768px',
    mobile: '375px',
  };

  return (
    <div className="h-full flex flex-col">
      {/* Toolbar */}
      <div className="flex items-center justify-between p-3 border-b bg-muted/30">
        <div className="flex items-center gap-2">
          <div className="p-2 rounded-lg bg-gradient-to-br from-primary/20 to-purple-500/20">
            <Wand2 className="h-5 w-5 text-primary" />
          </div>
          <div>
            <h2 className="font-semibold">Creation Studio</h2>
            <p className="text-xs text-muted-foreground">Godmode Active</p>
          </div>
          <Badge variant="default" className="ml-2 bg-gradient-to-r from-amber-500 to-orange-500">
            <Sparkles className="h-3 w-3 mr-1" />
            GODMODE
          </Badge>
        </div>

        <div className="flex items-center gap-2">
          <Button variant="ghost" size="icon" onClick={handleUndo} disabled={historyIndex <= 0}>
            <Undo className="h-4 w-4" />
          </Button>
          <Button variant="ghost" size="icon" onClick={handleRedo} disabled={historyIndex >= history.length - 1}>
            <Redo className="h-4 w-4" />
          </Button>
          <div className="w-px h-6 bg-border" />
          <Button variant="ghost" size="icon" onClick={() => setViewMode('split')}>
            <Layout className="h-4 w-4" />
          </Button>
          <Button variant="ghost" size="icon" onClick={() => setViewMode('preview')}>
            <Eye className="h-4 w-4" />
          </Button>
          <Button variant="ghost" size="icon" onClick={() => setViewMode('code')}>
            <Code className="h-4 w-4" />
          </Button>
          <div className="w-px h-6 bg-border" />
          <Button variant="outline" size="sm" onClick={handleSaveToLibrary}>
            <Save className="h-4 w-4 mr-2" />
            Save to Library
          </Button>
        </div>
      </div>

      {/* Main Content */}
      <div className="flex-1 overflow-hidden">
        <ResizablePanelGroup direction="horizontal">
          {/* Left: Chat/Prompt Panel */}
          <ResizablePanel defaultSize={30} minSize={20}>
            <div className="h-full flex flex-col p-4 space-y-4">
              <div className="space-y-2">
                <Label>Create Anything</Label>
                <Textarea 
                  value={prompt}
                  onChange={(e) => setPrompt(e.target.value)}
                  placeholder="Describe what you want to create... No limits, no restrictions."
                  rows={4}
                  className="resize-none"
                />
                <div className="flex gap-2">
                  {isGenerating ? (
                    <Button variant="destructive" onClick={handleStop} className="flex-1">
                      Stop Generation
                    </Button>
                  ) : (
                    <Button onClick={handleGenerate} className="flex-1" disabled={!prompt.trim()}>
                      <Wand2 className="h-4 w-4 mr-2" />
                      Generate
                    </Button>
                  )}
                </div>
              </div>

              {/* Quick Actions */}
              <div className="space-y-2">
                <Label>Quick Actions</Label>
                <div className="grid grid-cols-2 gap-2">
                  {[
                    { label: 'Hero', prompt: '/hero stunning gradient with glassmorphism' },
                    { label: 'Pricing', prompt: '/pricing 3 tier glassmorphic cards' },
                    { label: 'Features', prompt: '/features bento grid with icons' },
                    { label: 'CTA', prompt: '/cta bold with glow button' },
                  ].map((action) => (
                    <Button 
                      key={action.label}
                      variant="outline" 
                      size="sm"
                      onClick={() => setPrompt(action.prompt)}
                    >
                      {action.label}
                    </Button>
                  ))}
                </div>
              </div>

              {/* AI Image Generator */}
              <Card className="border-dashed border-primary/50">
                <CardHeader className="py-3">
                  <CardTitle className="text-sm flex items-center gap-2">
                    <Image className="h-4 w-4 text-primary" />
                    AI Image Generator
                  </CardTitle>
                </CardHeader>
                <CardContent className="space-y-3">
                  {/* Quick Image Presets */}
                  <div className="space-y-1">
                    <Label className="text-xs">Quick Presets</Label>
                    <div className="grid grid-cols-2 gap-1">
                      {[
                        { label: 'Tech Gradient', prompt: 'futuristic tech gradient background with glowing lines and particles' },
                        { label: 'Abstract Hero', prompt: 'abstract hero image with flowing shapes and vibrant colors' },
                        { label: 'Minimal Icons', prompt: 'set of 4 minimal line icons in a grid, modern clean style' },
                        { label: 'Glass UI', prompt: 'glassmorphism UI elements floating on gradient background' },
                        { label: 'Dark Mesh', prompt: 'dark mesh gradient background with subtle glow effects' },
                        { label: 'Crypto', prompt: 'cryptocurrency themed illustration with blockchain elements' },
                      ].map((preset) => (
                        <Button 
                          key={preset.label}
                          variant="ghost" 
                          size="sm"
                          className="h-7 text-xs justify-start"
                          onClick={() => setImagePrompt(preset.prompt)}
                        >
                          {preset.label}
                        </Button>
                      ))}
                    </div>
                  </div>

                  <Textarea 
                    value={imagePrompt}
                    onChange={(e) => setImagePrompt(e.target.value)}
                    placeholder="Describe the image you want to generate..."
                    rows={2}
                    className="resize-none text-sm"
                  />
                  
                  <div className="grid grid-cols-2 gap-2">
                    <div className="space-y-1">
                      <Label className="text-xs">Style</Label>
                      <Select value={imageStyle} onValueChange={(v: typeof imageStyle) => setImageStyle(v)}>
                        <SelectTrigger className="h-8 text-xs">
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="hero">Hero Image</SelectItem>
                          <SelectItem value="icon">Icon</SelectItem>
                          <SelectItem value="background">Background</SelectItem>
                          <SelectItem value="illustration">Illustration</SelectItem>
                          <SelectItem value="photo">Photo</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>
                    <div className="space-y-1">
                      <Label className="text-xs">Aspect Ratio</Label>
                      <Select value={imageAspectRatio} onValueChange={(v: typeof imageAspectRatio) => setImageAspectRatio(v)}>
                        <SelectTrigger className="h-8 text-xs">
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="16:9">16:9 (Wide)</SelectItem>
                          <SelectItem value="4:3">4:3 (Standard)</SelectItem>
                          <SelectItem value="1:1">1:1 (Square)</SelectItem>
                          <SelectItem value="9:16">9:16 (Portrait)</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>
                  </div>
                  
                  <Button 
                    onClick={handleGenerateImage} 
                    className="w-full" 
                    size="sm"
                    disabled={isGeneratingImage || !imagePrompt.trim()}
                  >
                    {isGeneratingImage ? (
                      <>
                        <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                        Generating...
                      </>
                    ) : (
                      <>
                        <Image className="h-4 w-4 mr-2" />
                        Generate Image
                      </>
                    )}
                  </Button>

                  {/* Generated Images Gallery */}
                  {generatedImages.length > 0 && (
                    <div className="space-y-2">
                      <Label className="text-xs">Generated Images</Label>
                      <ScrollArea className="h-[200px]">
                        <div className="space-y-2">
                          {generatedImages.map((img, index) => (
                            <div key={index} className="relative group rounded-lg overflow-hidden border">
                              <img 
                                src={img.url} 
                                alt={img.prompt}
                                className="w-full h-auto"
                              />
                              <div className="absolute inset-0 bg-black/60 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center gap-2">
                                <Button 
                                  size="sm" 
                                  variant="secondary"
                                  onClick={() => handleCopyImageHtml(img.url, index)}
                                  title="Copy HTML"
                                >
                                  {copiedIndex === index ? (
                                    <Check className="h-4 w-4" />
                                  ) : (
                                    <Copy className="h-4 w-4" />
                                  )}
                                </Button>
                                <Button 
                                  size="sm" 
                                  variant="default"
                                  onClick={() => handleInsertImage(img.url)}
                                  title="Insert into HTML"
                                >
                                  Insert
                                </Button>
                                {!img.savedToLibrary && (
                                  <Button 
                                    size="sm" 
                                    variant="outline"
                                    onClick={() => handleSaveImageToLibrary(img.url, img.prompt)}
                                    title="Save to Media Library"
                                  >
                                    <FolderPlus className="h-4 w-4" />
                                  </Button>
                                )}
                              </div>
                              <div className="absolute bottom-0 left-0 right-0 bg-black/70 text-white text-xs p-1 flex items-center justify-between">
                                <span className="truncate flex-1">{img.prompt}</span>
                                {img.savedToLibrary && (
                                  <span className="text-green-400 text-[10px] ml-1">✓ Saved</span>
                                )}
                              </div>
                            </div>
                          ))}
                        </div>
                      </ScrollArea>
                    </div>
                  )}
                </CardContent>
              </Card>

              {/* Streaming Output */}
              {isStreaming && streamedContent && (
                <ScrollArea className="flex-1 border rounded-lg p-3 bg-muted/50">
                  <pre className="text-xs whitespace-pre-wrap font-mono">
                    {streamedContent}
                  </pre>
                </ScrollArea>
              )}

              {/* Properties */}
              <Card>
                <CardHeader className="py-3">
                  <CardTitle className="text-sm flex items-center gap-2">
                    <Settings className="h-4 w-4" />
                    Properties
                  </CardTitle>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div className="space-y-2">
                    <Label className="text-xs">Primary Color</Label>
                    <div className="flex gap-2">
                      <Input 
                        type="color"
                        value={properties.primaryColor}
                        onChange={(e) => setProperties({ ...properties, primaryColor: e.target.value })}
                        className="w-12 h-8 p-0 border-0"
                      />
                      <Input 
                        value={properties.primaryColor}
                        onChange={(e) => setProperties({ ...properties, primaryColor: e.target.value })}
                        className="flex-1"
                      />
                    </div>
                  </div>

                  <div className="space-y-2">
                    <Label className="text-xs">Theme</Label>
                    <Select 
                      value={properties.theme} 
                      onValueChange={(v) => setProperties({ ...properties, theme: v })}
                    >
                      <SelectTrigger>
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="dark">Dark</SelectItem>
                        <SelectItem value="light">Light</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>

                  <div className="space-y-2">
                    <Label className="text-xs">Border Radius: {properties.borderRadius}px</Label>
                    <Slider 
                      value={[properties.borderRadius]}
                      onValueChange={([v]) => setProperties({ ...properties, borderRadius: v })}
                      min={0}
                      max={32}
                      step={4}
                    />
                  </div>
                </CardContent>
              </Card>
            </div>
          </ResizablePanel>

          <ResizableHandle />

          {/* Right: Preview/Code Panel */}
          <ResizablePanel defaultSize={70}>
            <Tabs defaultValue="preview" className="h-full flex flex-col">
              <div className="flex items-center justify-between px-4 border-b">
                <TabsList className="h-10">
                  <TabsTrigger value="preview">Preview</TabsTrigger>
                  <TabsTrigger value="html">HTML</TabsTrigger>
                  <TabsTrigger value="css">CSS</TabsTrigger>
                  <TabsTrigger value="js">JS</TabsTrigger>
                </TabsList>
                <div className="flex items-center gap-2">
                  <Select value={previewDevice} onValueChange={(v: any) => setPreviewDevice(v)}>
                    <SelectTrigger className="w-[120px] h-8">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="desktop">Desktop</SelectItem>
                      <SelectItem value="tablet">Tablet</SelectItem>
                      <SelectItem value="mobile">Mobile</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              </div>

              <TabsContent value="preview" className="flex-1 p-4 m-0">
                <div 
                  className="h-full mx-auto border rounded-lg overflow-hidden bg-white transition-all"
                  style={{ width: deviceWidths[previewDevice], maxWidth: '100%' }}
                >
                  <iframe
                    ref={previewRef}
                    srcDoc={previewHtml}
                    className="w-full h-full border-0"
                    sandbox="allow-scripts"
                  />
                </div>
              </TabsContent>

              <TabsContent value="html" className="flex-1 p-4 m-0">
                <Textarea 
                  value={currentState.html}
                  onChange={(e) => setCurrentState({ ...currentState, html: e.target.value })}
                  className="h-full font-mono text-sm resize-none"
                  placeholder="HTML content..."
                />
              </TabsContent>

              <TabsContent value="css" className="flex-1 p-4 m-0">
                <Textarea 
                  value={currentState.css}
                  onChange={(e) => setCurrentState({ ...currentState, css: e.target.value })}
                  className="h-full font-mono text-sm resize-none"
                  placeholder="CSS styles..."
                />
              </TabsContent>

              <TabsContent value="js" className="flex-1 p-4 m-0">
                <Textarea 
                  value={currentState.js}
                  onChange={(e) => setCurrentState({ ...currentState, js: e.target.value })}
                  className="h-full font-mono text-sm resize-none"
                  placeholder="JavaScript code..."
                />
              </TabsContent>
            </Tabs>
          </ResizablePanel>
        </ResizablePanelGroup>
      </div>
    </div>
  );
}
