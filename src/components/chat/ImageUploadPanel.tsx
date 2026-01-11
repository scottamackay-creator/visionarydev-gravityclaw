import { useState, useRef, useCallback } from "react";
import { Button } from "@/components/ui/button";
import { ImagePlus, X, Loader2, Upload } from "lucide-react";
import { cn } from "@/lib/utils";
import { toast } from "sonner";

interface ImageUploadPanelProps {
  onImageAnalyzed: (description: string, instruction: string) => void;
  isAnalyzing: boolean;
  onAnalyzeStart: () => void;
  onAnalyzeEnd: () => void;
}

export function ImageUploadPanel({
  onImageAnalyzed,
  isAnalyzing,
  onAnalyzeStart,
  onAnalyzeEnd,
}: ImageUploadPanelProps) {
  const [dragActive, setDragActive] = useState(false);
  const [uploadedImage, setUploadedImage] = useState<string | null>(null);
  const [instruction, setInstruction] = useState("");
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleDrag = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (e.type === "dragenter" || e.type === "dragover") {
      setDragActive(true);
    } else if (e.type === "dragleave") {
      setDragActive(false);
    }
  }, []);

  const processFile = useCallback((file: File) => {
    if (!file.type.startsWith('image/')) {
      toast.error('Please upload an image file');
      return;
    }

    if (file.size > 10 * 1024 * 1024) {
      toast.error('Image must be less than 10MB');
      return;
    }

    const reader = new FileReader();
    reader.onload = (e) => {
      setUploadedImage(e.target?.result as string);
    };
    reader.readAsDataURL(file);
  }, []);

  const handleDrop = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setDragActive(false);

    if (e.dataTransfer.files && e.dataTransfer.files[0]) {
      processFile(e.dataTransfer.files[0]);
    }
  }, [processFile]);

  const handleFileInput = useCallback((e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      processFile(e.target.files[0]);
    }
  }, [processFile]);

  const handleAnalyze = async () => {
    if (!uploadedImage) return;

    onAnalyzeStart();

    try {
      // Call the vision API to analyze the image
      const response = await fetch('https://didqlskmpdqtjhlghwir.supabase.co/functions/v1/grok-vision', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          image: uploadedImage,
          instruction: instruction || 'Analyze this design and describe how to recreate it',
        }),
      });

      if (!response.ok) {
        throw new Error('Failed to analyze image');
      }

      const data = await response.json();
      onImageAnalyzed(data.description, instruction || 'Make it look like this');
      
      // Clear the uploaded image
      setUploadedImage(null);
      setInstruction("");
      toast.success('Image analyzed! Creating your design...');
    } catch (error) {
      console.error('Failed to analyze image:', error);
      toast.error('Failed to analyze image. Please try again.');
    } finally {
      onAnalyzeEnd();
    }
  };

  const clearImage = () => {
    setUploadedImage(null);
    setInstruction("");
    if (fileInputRef.current) {
      fileInputRef.current.value = "";
    }
  };

  return (
    <div className="p-4 border-b border-border bg-card/50">
      {!uploadedImage ? (
        <div
          className={cn(
            "border-2 border-dashed rounded-lg p-6 text-center transition-colors cursor-pointer",
            dragActive 
              ? "border-primary bg-primary/5" 
              : "border-border hover:border-primary/50"
          )}
          onDragEnter={handleDrag}
          onDragLeave={handleDrag}
          onDragOver={handleDrag}
          onDrop={handleDrop}
          onClick={() => fileInputRef.current?.click()}
        >
          <input
            ref={fileInputRef}
            type="file"
            accept="image/*"
            onChange={handleFileInput}
            className="hidden"
          />
          <Upload className="h-8 w-8 mx-auto mb-2 text-muted-foreground" />
          <p className="text-sm font-medium">Drop an image or click to upload</p>
          <p className="text-xs text-muted-foreground mt-1">
            Upload a screenshot or mockup and say "make it look like this"
          </p>
        </div>
      ) : (
        <div className="space-y-3">
          <div className="relative">
            <img 
              src={uploadedImage} 
              alt="Uploaded" 
              className="w-full max-h-48 object-contain rounded-lg border border-border"
            />
            <Button
              size="icon"
              variant="destructive"
              className="absolute top-2 right-2 h-6 w-6"
              onClick={clearImage}
            >
              <X className="h-4 w-4" />
            </Button>
          </div>
          
          <input
            type="text"
            value={instruction}
            onChange={(e) => setInstruction(e.target.value)}
            placeholder="Describe what you want (e.g., 'make it look like this but darker')"
            className="w-full px-3 py-2 text-sm border border-border rounded-md bg-background"
          />

          <Button 
            onClick={handleAnalyze}
            disabled={isAnalyzing}
            className="w-full"
          >
            {isAnalyzing ? (
              <>
                <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                Analyzing...
              </>
            ) : (
              <>
                <ImagePlus className="h-4 w-4 mr-2" />
                Analyze & Create
              </>
            )}
          </Button>
        </div>
      )}
    </div>
  );
}
