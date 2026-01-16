import { useState, useEffect } from "react";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Slider } from "@/components/ui/slider";
import { ScrollArea } from "@/components/ui/scroll-area";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Sparkles,
  Wand2,
  Image,
  Film,
  FolderOpen,
  Loader2,
  RefreshCw,
  Check,
  Coins,
  Palette,
  Lightbulb,
} from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";
import { cn } from "@/lib/utils";
import { supabase } from "@/integrations/supabase/client";
import { useCredits } from "@/hooks/useCredits";
import { useToast } from "@/hooks/use-toast";
import { useAura, AuraCreativeResponse } from "@/hooks/useAura";
import { PlaceholderContext } from "./SmartPlaceholder";
import { GenerationProgress } from "./GenerationProgress";
import { getStylePrompt, getCreditCost } from "@/utils/placeholderContext";
import { useVideoGeneration } from "@/hooks/useVideoGeneration";
import { useQuery } from "@tanstack/react-query";
import { Badge } from "@/components/ui/badge";

interface AIMediaGeneratorModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  mediaType: "image" | "video";
  aspectRatio?: string;
  context?: PlaceholderContext;
  onGenerated: (url: string) => void;
}

const IMAGE_STYLES = [
  { value: "photo", label: "Photo", icon: "📷" },
  { value: "illustration", label: "Illustration", icon: "🎨" },
  { value: "icon", label: "Icon", icon: "⭐" },
  { value: "hero", label: "Hero Image", icon: "🖼️" },
  { value: "abstract", label: "Abstract", icon: "🌀" },
  { value: "3d", label: "3D Render", icon: "🧊" },
  { value: "minimal", label: "Minimal", icon: "⬜" },
];

const VIDEO_STYLES = [
  { value: "cinematic", label: "Cinematic", icon: "🎬" },
  { value: "product", label: "Product Demo", icon: "📦" },
  { value: "abstract", label: "Abstract Motion", icon: "🌊" },
  { value: "timelapse", label: "Time-lapse", icon: "⏱️" },
];

const ASPECT_RATIOS = [
  { value: "16:9", label: "16:9 (Landscape)" },
  { value: "4:3", label: "4:3 (Standard)" },
  { value: "1:1", label: "1:1 (Square)" },
  { value: "9:16", label: "9:16 (Portrait)" },
];

export function AIMediaGeneratorModal({
  open,
  onOpenChange,
  mediaType,
  aspectRatio: initialAspectRatio = "16:9",
  context,
  onGenerated,
}: AIMediaGeneratorModalProps) {
  const { toast } = useToast();
  const { balance, consumeCredits, checkCredits } = useCredits();
  const videoGen = useVideoGeneration();
  const { getCreativeDirection, isLoading: isAuraLoading } = useAura();

  const [activeTab, setActiveTab] = useState<"ai-image" | "ai-video" | "library">(
    mediaType === "video" ? "ai-video" : "ai-image"
  );
  const [prompt, setPrompt] = useState(context?.suggestedPrompt || "");
  const [style, setStyle] = useState(mediaType === "video" ? "cinematic" : "illustration");
  const [aspectRatio, setAspectRatio] = useState(initialAspectRatio);
  const [videoDuration, setVideoDuration] = useState(5);
  const [isGenerating, setIsGenerating] = useState(false);
  const [generationStatus, setGenerationStatus] = useState<"analyzing" | "generating" | "finalizing" | "complete" | "error">("analyzing");
  const [generatedImages, setGeneratedImages] = useState<string[]>([]);
  const [selectedImage, setSelectedImage] = useState<string | null>(null);
  const [selectedBrandId, setSelectedBrandId] = useState<string>("");
  const [auraResponse, setAuraResponse] = useState<AuraCreativeResponse | null>(null);
  const [useEnhancedPrompt, setUseEnhancedPrompt] = useState(true);

  // Fetch brand profiles
  const { data: brandProfiles } = useQuery({
    queryKey: ['brand-profiles-modal'],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('brand_profiles')
        .select('id, name, is_active')
        .order('is_active', { ascending: false });
      if (error) throw error;
      return data || [];
    },
  });

  // Update prompt when context changes
  useEffect(() => {
    if (context?.suggestedPrompt && !prompt) {
      setPrompt(context.suggestedPrompt);
    }
  }, [context?.suggestedPrompt, prompt]);

  const creditCost = getCreditCost(
    activeTab === "ai-video" ? "video" : "image",
    activeTab === "ai-video" ? { duration: videoDuration } : { variations: 1 }
  );

  const handleMagicWand = async () => {
    if (!prompt.trim()) {
      if (context?.suggestedPrompt) {
        setPrompt(context.suggestedPrompt);
      }
      return;
    }

    // Get Aura's creative direction
    const intent = activeTab === "ai-video" ? "video" : "image";
    const response = await getCreativeDirection(
      prompt,
      intent,
      selectedBrandId || undefined,
      { style, aspectRatio }
    );

    if (response) {
      setAuraResponse(response);
      if (response.enhancedPrompt) {
        toast({
          title: "✨ Aura Enhanced",
          description: response.brandApplied 
            ? "Prompt enhanced with your brand DNA!" 
            : "Creative direction applied to your prompt!",
        });
      }
    }
  };

  const handleGenerateImage = async () => {
    if (!prompt.trim()) {
      toast({
        title: "Please enter a prompt",
        description: "Describe what kind of image you want to generate.",
        variant: "destructive",
      });
      return;
    }

    if (!checkCredits(creditCost)) {
      toast({
        title: "Insufficient Credits",
        description: `You need ${creditCost} credits but only have ${balance}.`,
        variant: "destructive",
      });
      return;
    }

    setIsGenerating(true);
    setGenerationStatus("analyzing");
    setGeneratedImages([]);
    setSelectedImage(null);

    try {
      // Simulate brief analysis phase
      await new Promise(resolve => setTimeout(resolve, 500));
      setGenerationStatus("generating");

      const { data: session } = await supabase.auth.getSession();

      // Use enhanced prompt if available and enabled
      const finalPrompt = useEnhancedPrompt && auraResponse?.enhancedPrompt 
        ? auraResponse.enhancedPrompt 
        : `${prompt}. ${getStylePrompt(style)}`;

      const response = await supabase.functions.invoke("generate-image", {
        body: {
          prompt: finalPrompt,
          style,
          aspectRatio,
          brandProfileId: selectedBrandId || undefined,
        },
        headers: session?.session?.access_token
          ? { Authorization: `Bearer ${session.session.access_token}` }
          : undefined,
      });

      if (response.error) throw new Error(response.error.message);

      const { imageUrl, error } = response.data;

      if (error) throw new Error(error);

      setGenerationStatus("finalizing");
      await new Promise(resolve => setTimeout(resolve, 300));

      if (imageUrl) {
        setGeneratedImages([imageUrl]);
        setSelectedImage(imageUrl);
        setGenerationStatus("complete");
      } else {
        throw new Error("No image generated");
      }
    } catch (err) {
      const message = err instanceof Error ? err.message : "Failed to generate image";
      toast({
        title: "Generation Failed",
        description: message,
        variant: "destructive",
      });
      setGenerationStatus("error");
    } finally {
      setIsGenerating(false);
    }
  };

  const handleGenerateVideo = async () => {
    if (!prompt.trim()) {
      toast({
        title: "Please enter a prompt",
        description: "Describe what kind of video you want to generate.",
        variant: "destructive",
      });
      return;
    }

    if (!checkCredits(creditCost)) {
      toast({
        title: "Insufficient Credits",
        description: `You need ${creditCost} credits but only have ${balance}.`,
        variant: "destructive",
      });
      return;
    }

    setIsGenerating(true);
    setGenerationStatus("generating");

    const videoUrl = await videoGen.generateVideo({
      prompt,
      duration: videoDuration,
      style,
      aspectRatio,
    });

    if (videoUrl) {
      setGenerationStatus("complete");
      setSelectedImage(videoUrl);
    } else {
      setGenerationStatus("error");
    }
    setIsGenerating(false);
  };

  const handleUseMedia = () => {
    const mediaUrl = activeTab === "ai-video" ? videoGen.videoUrl : selectedImage;
    if (mediaUrl) {
      onGenerated(mediaUrl);
    }
  };

  const handleRegenerate = () => {
    if (activeTab === "ai-video") {
      handleGenerateVideo();
    } else {
      handleGenerateImage();
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-2xl max-h-[85vh] flex flex-col">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-primary to-purple-600 flex items-center justify-center">
              <Sparkles className="w-4 h-4 text-white" />
            </div>
            AI Media Generator
          </DialogTitle>
        </DialogHeader>

        <Tabs value={activeTab} onValueChange={(v) => setActiveTab(v as typeof activeTab)} className="flex-1 flex flex-col min-h-0">
          <TabsList className="grid w-full grid-cols-3">
            <TabsTrigger value="ai-image" className="gap-2">
              <Image className="w-4 h-4" />
              AI Image
            </TabsTrigger>
            <TabsTrigger value="ai-video" className="gap-2">
              <Film className="w-4 h-4" />
              AI Video
            </TabsTrigger>
            <TabsTrigger value="library" className="gap-2">
              <FolderOpen className="w-4 h-4" />
              Library
            </TabsTrigger>
          </TabsList>

          <ScrollArea className="flex-1 min-h-0">
            <div className="p-1">
              {/* AI Image Tab */}
              <TabsContent value="ai-image" className="mt-4 space-y-4">
                {isGenerating || generatedImages.length > 0 ? (
                  <div className="space-y-4">
                    {isGenerating && (
                      <GenerationProgress
                        type="image"
                        status={generationStatus}
                        onCancel={() => setIsGenerating(false)}
                      />
                    )}
                    
                    {generatedImages.length > 0 && !isGenerating && (
                      <div className="space-y-4">
                        <div className="grid grid-cols-2 gap-3">
                          {generatedImages.map((img, i) => (
                            <motion.div
                              key={i}
                              initial={{ opacity: 0, scale: 0.9 }}
                              animate={{ opacity: 1, scale: 1 }}
                              transition={{ delay: i * 0.1 }}
                              className={cn(
                                "relative aspect-video rounded-lg overflow-hidden cursor-pointer border-2 transition-all",
                                selectedImage === img
                                  ? "border-primary ring-2 ring-primary/30"
                                  : "border-transparent hover:border-muted-foreground/50"
                              )}
                              onClick={() => setSelectedImage(img)}
                            >
                              <img
                                src={img}
                                alt={`Generated ${i + 1}`}
                                className="w-full h-full object-cover"
                              />
                              {selectedImage === img && (
                                <div className="absolute top-2 right-2 w-6 h-6 bg-primary rounded-full flex items-center justify-center">
                                  <Check className="w-4 h-4 text-primary-foreground" />
                                </div>
                              )}
                            </motion.div>
                          ))}
                        </div>
                        
                        <div className="flex gap-2">
                          <Button
                            variant="outline"
                            onClick={handleRegenerate}
                            className="flex-1"
                          >
                            <RefreshCw className="w-4 h-4 mr-2" />
                            Regenerate
                          </Button>
                          <Button
                            onClick={handleUseMedia}
                            disabled={!selectedImage}
                            className="flex-1"
                          >
                            Use This Image
                          </Button>
                        </div>
                      </div>
                    )}
                  </div>
                ) : (
                  <div className="space-y-4">
                    {/* Brand Profile Selector */}
                    {brandProfiles && brandProfiles.length > 0 && (
                      <div className="space-y-2">
                        <Label className="flex items-center gap-2">
                          <Palette className="w-4 h-4" />
                          Brand Profile
                        </Label>
                        <Select value={selectedBrandId} onValueChange={setSelectedBrandId}>
                          <SelectTrigger>
                            <SelectValue placeholder="Select brand for style guidance" />
                          </SelectTrigger>
                          <SelectContent>
                            <SelectItem value="">No brand</SelectItem>
                            {brandProfiles.map((bp) => (
                              <SelectItem key={bp.id} value={bp.id}>
                                {bp.name} {bp.is_active && <Badge variant="secondary" className="ml-2 text-xs">Active</Badge>}
                              </SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                      </div>
                    )}

                    {/* Prompt Input */}
                    <div className="space-y-2">
                      <div className="flex items-center justify-between">
                        <Label>Describe your image</Label>
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={handleMagicWand}
                          disabled={isAuraLoading}
                          className="gap-1 text-xs"
                        >
                          {isAuraLoading ? (
                            <Loader2 className="w-3 h-3 animate-spin" />
                          ) : (
                            <Wand2 className="w-3 h-3" />
                          )}
                          {selectedBrandId ? "Enhance with Brand" : "Enhance Prompt"}
                        </Button>
                      </div>
                      <Input
                        placeholder="A professional team meeting in a modern office..."
                        value={prompt}
                        onChange={(e) => {
                          setPrompt(e.target.value);
                          setAuraResponse(null); // Clear enhancement when prompt changes
                        }}
                        className="h-20"
                      />
                    </div>

                    {/* Aura Suggestions */}
                    <AnimatePresence>
                      {auraResponse && (
                        <motion.div
                          initial={{ opacity: 0, height: 0 }}
                          animate={{ opacity: 1, height: "auto" }}
                          exit={{ opacity: 0, height: 0 }}
                          className="space-y-3 p-3 rounded-lg bg-primary/5 border border-primary/20"
                        >
                          <div className="flex items-center gap-2 text-sm font-medium text-primary">
                            <Lightbulb className="w-4 h-4" />
                            Aura's Creative Direction
                            {auraResponse.brandApplied && (
                              <Badge variant="secondary" className="text-xs">Brand Applied</Badge>
                            )}
                          </div>
                          
                          {auraResponse.enhancedPrompt && (
                            <div className="space-y-1">
                              <p className="text-xs text-muted-foreground">Enhanced prompt:</p>
                              <p className="text-sm bg-background/50 p-2 rounded border">
                                {auraResponse.enhancedPrompt}
                              </p>
                              <label className="flex items-center gap-2 text-xs cursor-pointer">
                                <input
                                  type="checkbox"
                                  checked={useEnhancedPrompt}
                                  onChange={(e) => setUseEnhancedPrompt(e.target.checked)}
                                  className="rounded"
                                />
                                Use enhanced prompt
                              </label>
                            </div>
                          )}

                          {auraResponse.suggestions && auraResponse.suggestions.length > 0 && (
                            <div className="space-y-1">
                              <p className="text-xs text-muted-foreground">Suggestions:</p>
                              <ul className="text-xs space-y-1">
                                {auraResponse.suggestions.slice(0, 3).map((s, i) => (
                                  <li key={i} className="flex items-start gap-1">
                                    <span className="text-primary">•</span>
                                    {s}
                                  </li>
                                ))}
                              </ul>
                            </div>
                          )}
                        </motion.div>
                      )}
                    </AnimatePresence>

                    {/* Style Selection */}
                    <div className="space-y-2">
                      <Label>Style</Label>
                      <div className="grid grid-cols-4 gap-2">
                        {IMAGE_STYLES.map((s) => (
                          <Button
                            key={s.value}
                            variant={style === s.value ? "default" : "outline"}
                            size="sm"
                            onClick={() => setStyle(s.value)}
                            className="flex flex-col h-auto py-2 gap-1"
                          >
                            <span className="text-lg">{s.icon}</span>
                            <span className="text-xs">{s.label}</span>
                          </Button>
                        ))}
                      </div>
                    </div>

                    {/* Aspect Ratio */}
                    <div className="space-y-2">
                      <Label>Aspect Ratio</Label>
                      <Select value={aspectRatio} onValueChange={setAspectRatio}>
                        <SelectTrigger>
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          {ASPECT_RATIOS.map((ar) => (
                            <SelectItem key={ar.value} value={ar.value}>
                              {ar.label}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </div>

                    {/* Generate Button */}
                    <Button
                      onClick={handleGenerateImage}
                      disabled={!prompt.trim() || isGenerating}
                      className="w-full"
                      size="lg"
                    >
                      <Sparkles className="w-4 h-4 mr-2" />
                      Generate Image
                      <span className="ml-2 flex items-center gap-1 opacity-70">
                        <Coins className="w-3 h-3" />
                        {creditCost}
                      </span>
                    </Button>
                  </div>
                )}
              </TabsContent>

              {/* AI Video Tab */}
              <TabsContent value="ai-video" className="mt-4 space-y-4">
                {videoGen.isGenerating || videoGen.videoUrl ? (
                  <div className="space-y-4">
                    {videoGen.isGenerating && (
                      <GenerationProgress
                        type="video"
                        status={videoGen.status === "starting" ? "analyzing" : videoGen.status === "processing" ? "generating" : "finalizing"}
                        progress={videoGen.progress}
                        estimatedTime={videoDuration * 4}
                        onCancel={videoGen.cancel}
                      />
                    )}
                    
                    {videoGen.videoUrl && !videoGen.isGenerating && (
                      <div className="space-y-4">
                        <div className="aspect-video rounded-lg overflow-hidden bg-black">
                          <video
                            src={videoGen.videoUrl}
                            controls
                            className="w-full h-full"
                            autoPlay
                            loop
                          />
                        </div>
                        
                        <div className="flex gap-2">
                          <Button
                            variant="outline"
                            onClick={() => {
                              videoGen.reset();
                              handleGenerateVideo();
                            }}
                            className="flex-1"
                          >
                            <RefreshCw className="w-4 h-4 mr-2" />
                            Regenerate
                          </Button>
                          <Button onClick={handleUseMedia} className="flex-1">
                            Use This Video
                          </Button>
                        </div>
                      </div>
                    )}
                  </div>
                ) : (
                  <div className="space-y-4">
                    {/* Brand Profile Selector for Video */}
                    {brandProfiles && brandProfiles.length > 0 && (
                      <div className="space-y-2">
                        <Label className="flex items-center gap-2">
                          <Palette className="w-4 h-4" />
                          Brand Profile
                        </Label>
                        <Select value={selectedBrandId} onValueChange={setSelectedBrandId}>
                          <SelectTrigger>
                            <SelectValue placeholder="Select brand for style guidance" />
                          </SelectTrigger>
                          <SelectContent>
                            <SelectItem value="">No brand</SelectItem>
                            {brandProfiles.map((bp) => (
                              <SelectItem key={bp.id} value={bp.id}>
                                {bp.name} {bp.is_active && <Badge variant="secondary" className="ml-2 text-xs">Active</Badge>}
                              </SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                      </div>
                    )}

                    {/* Prompt Input */}
                    <div className="space-y-2">
                      <div className="flex items-center justify-between">
                        <Label>Describe your video</Label>
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={handleMagicWand}
                          disabled={isAuraLoading}
                          className="gap-1 text-xs"
                        >
                          {isAuraLoading ? (
                            <Loader2 className="w-3 h-3 animate-spin" />
                          ) : (
                            <Wand2 className="w-3 h-3" />
                          )}
                          {selectedBrandId ? "Enhance with Brand" : "Enhance Prompt"}
                        </Button>
                      </div>
                      <Input
                        placeholder="Smooth camera pan across a modern office space..."
                        value={prompt}
                        onChange={(e) => {
                          setPrompt(e.target.value);
                          setAuraResponse(null);
                        }}
                        className="h-20"
                      />
                    </div>

                    {/* Aura Suggestions for Video */}
                    <AnimatePresence>
                      {auraResponse && activeTab === "ai-video" && (
                        <motion.div
                          initial={{ opacity: 0, height: 0 }}
                          animate={{ opacity: 1, height: "auto" }}
                          exit={{ opacity: 0, height: 0 }}
                          className="space-y-3 p-3 rounded-lg bg-primary/5 border border-primary/20"
                        >
                          <div className="flex items-center gap-2 text-sm font-medium text-primary">
                            <Lightbulb className="w-4 h-4" />
                            Aura's Creative Direction
                            {auraResponse.brandApplied && (
                              <Badge variant="secondary" className="text-xs">Brand Applied</Badge>
                            )}
                          </div>
                          
                          {auraResponse.enhancedPrompt && (
                            <div className="space-y-1">
                              <p className="text-xs text-muted-foreground">Enhanced prompt:</p>
                              <p className="text-sm bg-background/50 p-2 rounded border">
                                {auraResponse.enhancedPrompt}
                              </p>
                              <label className="flex items-center gap-2 text-xs cursor-pointer">
                                <input
                                  type="checkbox"
                                  checked={useEnhancedPrompt}
                                  onChange={(e) => setUseEnhancedPrompt(e.target.checked)}
                                  className="rounded"
                                />
                                Use enhanced prompt
                              </label>
                            </div>
                          )}
                        </motion.div>
                      )}
                    </AnimatePresence>

                    {/* Style Selection */}
                    <div className="space-y-2">
                      <Label>Style</Label>
                      <div className="grid grid-cols-4 gap-2">
                        {VIDEO_STYLES.map((s) => (
                          <Button
                            key={s.value}
                            variant={style === s.value ? "default" : "outline"}
                            size="sm"
                            onClick={() => setStyle(s.value)}
                            className="flex flex-col h-auto py-2 gap-1"
                          >
                            <span className="text-lg">{s.icon}</span>
                            <span className="text-xs">{s.label}</span>
                          </Button>
                        ))}
                      </div>
                    </div>

                    {/* Duration */}
                    <div className="space-y-2">
                      <div className="flex justify-between">
                        <Label>Duration</Label>
                        <span className="text-sm text-muted-foreground">{videoDuration} seconds</span>
                      </div>
                      <Slider
                        value={[videoDuration]}
                        onValueChange={([v]) => setVideoDuration(v)}
                        min={5}
                        max={60}
                        step={5}
                        className="py-2"
                      />
                      <div className="flex justify-between text-xs text-muted-foreground">
                        <span>5s</span>
                        <span>15s</span>
                        <span>30s</span>
                        <span>60s</span>
                      </div>
                    </div>

                    {/* Aspect Ratio */}
                    <div className="space-y-2">
                      <Label>Aspect Ratio</Label>
                      <Select value={aspectRatio} onValueChange={setAspectRatio}>
                        <SelectTrigger>
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          {ASPECT_RATIOS.map((ar) => (
                            <SelectItem key={ar.value} value={ar.value}>
                              {ar.label}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </div>

                    {/* Generate Button */}
                    <Button
                      onClick={handleGenerateVideo}
                      disabled={!prompt.trim() || videoGen.isGenerating}
                      className="w-full"
                      size="lg"
                    >
                      <Film className="w-4 h-4 mr-2" />
                      Generate Video
                      <span className="ml-2 flex items-center gap-1 opacity-70">
                        <Coins className="w-3 h-3" />
                        {getCreditCost("video", { duration: videoDuration })}
                      </span>
                    </Button>

                    <p className="text-xs text-center text-muted-foreground">
                      Video generation may take 1-3 minutes depending on duration
                    </p>
                  </div>
                )}
              </TabsContent>

              {/* Library Tab */}
              <TabsContent value="library" className="mt-4">
                <div className="text-center py-12 text-muted-foreground">
                  <FolderOpen className="w-12 h-12 mx-auto mb-4 opacity-50" />
                  <p className="font-medium">Media Library</p>
                  <p className="text-sm">Your generated and uploaded media will appear here</p>
                </div>
              </TabsContent>
            </div>
          </ScrollArea>
        </Tabs>

        {/* Credits Display */}
        <div className="flex items-center justify-between pt-4 border-t">
          <div className="flex items-center gap-2 text-sm text-muted-foreground">
            <Coins className="w-4 h-4" />
            <span>Balance: <strong className="text-foreground">{balance}</strong> credits</span>
          </div>
          <Button variant="outline" size="sm" asChild>
            <a href="/credits">Get More Credits</a>
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}
