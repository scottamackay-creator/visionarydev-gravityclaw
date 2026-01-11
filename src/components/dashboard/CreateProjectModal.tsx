import { useState, useCallback } from "react";
import { useNavigate } from "react-router-dom";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Progress } from "@/components/ui/progress";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";
import { toast } from "@/hooks/use-toast";
import {
  Rocket,
  FileText,
  Upload,
  X,
  Image,
  File,
  ArrowRight,
  ArrowLeft,
  Sparkles,
  CheckCircle2,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { uploadFileSecurely, validateFileClient, ALLOWED_MIME_TYPES, MAX_FILE_SIZE } from "@/utils/fileValidation";

interface UploadedFile {
  id: string;
  file: File;
  preview?: string;
  uploading: boolean;
  url?: string;
}

interface CreateProjectModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onProjectCreated?: (projectId: string) => void;
}

export function CreateProjectModal({
  open,
  onOpenChange,
  onProjectCreated,
}: CreateProjectModalProps) {
  const navigate = useNavigate();
  const { user } = useAuth();
  const [step, setStep] = useState(1);
  const [projectName, setProjectName] = useState("");
  const [contextText, setContextText] = useState("");
  const [uploadedFiles, setUploadedFiles] = useState<UploadedFile[]>([]);
  const [creating, setCreating] = useState(false);
  const [dragActive, setDragActive] = useState(false);

  const totalSteps = 3;

  const handleDrag = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (e.type === "dragenter" || e.type === "dragover") {
      setDragActive(true);
    } else if (e.type === "dragleave") {
      setDragActive(false);
    }
  }, []);

  const handleDrop = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setDragActive(false);

    const files = Array.from(e.dataTransfer.files);
    handleFiles(files);
  }, []);

  const handleFileInput = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files) {
      const files = Array.from(e.target.files);
      handleFiles(files);
    }
  };

  const handleFiles = (files: File[]) => {
    // Client-side validation before adding to list
    const validFiles: UploadedFile[] = [];
    
    for (const file of files) {
      const validation = validateFileClient(file);
      if (!validation.valid) {
        toast({
          title: `Cannot add ${file.name}`,
          description: validation.errors[0],
          variant: "destructive",
        });
        continue;
      }
      
      validFiles.push({
        id: crypto.randomUUID(),
        file,
        preview: file.type.startsWith("image/") ? URL.createObjectURL(file) : undefined,
        uploading: false,
      });
    }
    
    if (validFiles.length > 0) {
      setUploadedFiles((prev) => [...prev, ...validFiles]);
    }
  };

  const removeFile = (id: string) => {
    setUploadedFiles((prev) => {
      const file = prev.find((f) => f.id === id);
      if (file?.preview) {
        URL.revokeObjectURL(file.preview);
      }
      return prev.filter((f) => f.id !== id);
    });
  };

  const uploadFiles = async (projectId: string) => {
    // Use secure server-side validated upload
    const uploadPromises = uploadedFiles.map(async (uploadedFile) => {
      const result = await uploadFileSecurely(
        uploadedFile.file,
        projectId,
        "project-assets"
      );

      if (!result.success) {
        console.error("Upload error:", result.error);
        toast({
          title: `Failed to upload ${uploadedFile.file.name}`,
          description: result.error || "Upload failed",
          variant: "destructive",
        });
        return null;
      }

      return result.signedUrl;
    });

    await Promise.all(uploadPromises);
  };

  const handleCreate = async () => {
    if (!projectName.trim() || !user) return;

    setCreating(true);

    try {
      // Create the project
      const { data: project, error } = await supabase
        .from("projects")
        .insert({
          user_id: user.id,
          title: projectName.trim(),
          project_context: contextText.trim() || null,
        })
        .select()
        .single();

      if (error) throw error;

      // Upload files if any
      if (uploadedFiles.length > 0) {
        await uploadFiles(project.id);
      }

      toast({ title: "Project created!", description: "Let's start building." });
      
      onOpenChange(false);
      onProjectCreated?.(project.id);
      
      // Navigate to the chat builder with the new project
      navigate(`/chat/${project.id}`);

      // Reset state
      setStep(1);
      setProjectName("");
      setContextText("");
      setUploadedFiles([]);
    } catch (error: any) {
      console.error("Error creating project:", error);
      toast({
        title: "Error creating project",
        description: error.message,
        variant: "destructive",
      });
    } finally {
      setCreating(false);
    }
  };

  const canProceed = () => {
    if (step === 1) return projectName.trim().length > 0;
    return true;
  };

  const renderStepContent = () => {
    switch (step) {
      case 1:
        return (
          <div className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="project-name">Project Name</Label>
              <Input
                id="project-name"
                value={projectName}
                onChange={(e) => setProjectName(e.target.value)}
                placeholder="My Awesome Project"
                autoFocus
                onKeyDown={(e) => {
                  if (e.key === "Enter" && canProceed()) {
                    setStep(2);
                  }
                }}
              />
            </div>
            <div className="grid grid-cols-2 gap-2">
              {["Portfolio Website", "Landing Page", "Dashboard", "Blog"].map((suggestion) => (
                <Button
                  key={suggestion}
                  variant="outline"
                  size="sm"
                  className="justify-start text-xs"
                  onClick={() => setProjectName(suggestion)}
                >
                  <Sparkles className="w-3 h-3 mr-1" />
                  {suggestion}
                </Button>
              ))}
            </div>
          </div>
        );

      case 2:
        return (
          <div className="space-y-4">
            <div className="space-y-2">
              <Label>Add Context (Optional)</Label>
              <p className="text-xs text-muted-foreground">
                Share any reference images, documents, or notes to help the AI understand your vision.
              </p>
            </div>

            {/* Drag and Drop Zone */}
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
              onClick={() => document.getElementById("file-upload")?.click()}
            >
              <input
                id="file-upload"
                type="file"
                multiple
                className="hidden"
                onChange={handleFileInput}
                accept=".jpg,.jpeg,.png,.gif,.webp,.svg,.pdf,.doc,.docx,.txt,.md"
              />
              <Upload className="w-8 h-8 mx-auto mb-2 text-muted-foreground" />
              <p className="text-sm text-muted-foreground">
                Drag & drop files here, or <span className="text-primary">browse</span>
              </p>
              <p className="text-xs text-muted-foreground mt-1">
                Images, PDFs, documents (max {MAX_FILE_SIZE / (1024 * 1024)}MB)
              </p>
            </div>

            {/* Uploaded Files */}
            {uploadedFiles.length > 0 && (
              <div className="space-y-2 max-h-32 overflow-y-auto">
                {uploadedFiles.map((file) => (
                  <div
                    key={file.id}
                    className="flex items-center gap-2 p-2 bg-muted/50 rounded-lg"
                  >
                    {file.preview ? (
                      <img
                        src={file.preview}
                        alt={file.file.name}
                        className="w-8 h-8 rounded object-cover"
                      />
                    ) : (
                      <div className="w-8 h-8 rounded bg-muted flex items-center justify-center">
                        <File className="w-4 h-4 text-muted-foreground" />
                      </div>
                    )}
                    <span className="flex-1 text-sm truncate">{file.file.name}</span>
                    <Button
                      variant="ghost"
                      size="sm"
                      className="h-6 w-6 p-0"
                      onClick={(e) => {
                        e.stopPropagation();
                        removeFile(file.id);
                      }}
                    >
                      <X className="w-3 h-3" />
                    </Button>
                  </div>
                ))}
              </div>
            )}

            {/* Text Context */}
            <div className="space-y-2">
              <Label htmlFor="context-text">Notes or Requirements</Label>
              <Textarea
                id="context-text"
                value={contextText}
                onChange={(e) => setContextText(e.target.value)}
                placeholder="Describe your vision, requirements, or any specific details..."
                className="min-h-[100px] resize-none"
              />
            </div>
          </div>
        );

      case 3:
        return (
          <div className="space-y-4">
            <div className="text-center py-4">
              <div className="w-16 h-16 rounded-full bg-gradient-to-br from-primary/20 to-secondary/20 flex items-center justify-center mx-auto mb-4">
                <CheckCircle2 className="w-8 h-8 text-primary" />
              </div>
              <h3 className="text-lg font-semibold mb-1">{projectName}</h3>
              <p className="text-sm text-muted-foreground">
                Ready to start building!
              </p>
            </div>

            <div className="space-y-2 p-4 bg-muted/30 rounded-lg">
              <div className="flex items-center gap-2 text-sm">
                <FileText className="w-4 h-4 text-muted-foreground" />
                <span className="text-muted-foreground">Name:</span>
                <span className="font-medium">{projectName}</span>
              </div>
              {uploadedFiles.length > 0 && (
                <div className="flex items-center gap-2 text-sm">
                  <Image className="w-4 h-4 text-muted-foreground" />
                  <span className="text-muted-foreground">Attachments:</span>
                  <span className="font-medium">{uploadedFiles.length} file(s)</span>
                </div>
              )}
              {contextText && (
                <div className="flex items-start gap-2 text-sm">
                  <FileText className="w-4 h-4 text-muted-foreground mt-0.5" />
                  <span className="text-muted-foreground">Notes:</span>
                  <span className="font-medium line-clamp-2">{contextText}</span>
                </div>
              )}
            </div>

            <div className="flex items-start gap-2 p-3 bg-primary/5 border border-primary/20 rounded-lg">
              <Sparkles className="w-4 h-4 text-primary mt-0.5 shrink-0" />
              <p className="text-xs text-muted-foreground">
                Grok AI will greet you with personalized suggestions based on your project context.
              </p>
            </div>
          </div>
        );

      default:
        return null;
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Rocket className="w-5 h-5 text-primary" />
            {step === 1 && "Name Your Project"}
            {step === 2 && "Add Context"}
            {step === 3 && "Ready to Build"}
          </DialogTitle>
          <DialogDescription>
            {step === 1 && "Give your project a memorable name to get started."}
            {step === 2 && "Upload references or add notes to help the AI understand your vision."}
            {step === 3 && "Review your project details and start building!"}
          </DialogDescription>
        </DialogHeader>

        {/* Progress */}
        <div className="space-y-2">
          <div className="flex justify-between text-xs text-muted-foreground">
            <span>Step {step} of {totalSteps}</span>
            <span>{Math.round((step / totalSteps) * 100)}%</span>
          </div>
          <Progress value={(step / totalSteps) * 100} className="h-1" />
        </div>

        {renderStepContent()}

        <DialogFooter className="gap-2 sm:gap-0">
          {step > 1 && (
            <Button
              variant="outline"
              onClick={() => setStep(step - 1)}
              disabled={creating}
            >
              <ArrowLeft className="w-4 h-4 mr-1" />
              Back
            </Button>
          )}
          {step === 1 && (
            <Button variant="outline" onClick={() => onOpenChange(false)}>
              Cancel
            </Button>
          )}
          {step < totalSteps ? (
            <Button
              onClick={() => setStep(step + 1)}
              disabled={!canProceed()}
              className="gap-2 bg-gradient-to-r from-primary to-secondary"
            >
              Next
              <ArrowRight className="w-4 h-4" />
            </Button>
          ) : (
            <Button
              onClick={handleCreate}
              disabled={creating}
              className="gap-2 bg-gradient-to-r from-primary to-secondary"
            >
              {creating ? (
                <>
                  <span className="animate-spin">⏳</span>
                  Creating...
                </>
              ) : (
                <>
                  <Rocket className="w-4 h-4" />
                  Start Building
                </>
              )}
            </Button>
          )}
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
