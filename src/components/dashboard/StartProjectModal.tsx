import { useState, useEffect } from "react";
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
import { Rocket, MessageSquare } from "lucide-react";

interface StartProjectModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  suggestedTitle: string;
  onConfirm: (title: string) => void;
  onTitleChange: (title: string) => void;
}

export function StartProjectModal({
  open,
  onOpenChange,
  suggestedTitle,
  onConfirm,
  onTitleChange,
}: StartProjectModalProps) {
  const [title, setTitle] = useState(suggestedTitle);

  useEffect(() => {
    setTitle(suggestedTitle);
  }, [suggestedTitle]);

  const handleConfirm = () => {
    if (title.trim()) {
      onConfirm(title.trim());
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === "Enter") {
      e.preventDefault();
      handleConfirm();
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Rocket className="w-5 h-5 text-primary" />
            Name Your Project
          </DialogTitle>
          <DialogDescription>
            Give your project a memorable name. You can change it later.
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-4 py-4">
          <div className="space-y-2">
            <Label htmlFor="project-title">Project Title</Label>
            <Input
              id="project-title"
              value={title}
              onChange={(e) => {
                setTitle(e.target.value);
                onTitleChange(e.target.value);
              }}
              onKeyDown={handleKeyDown}
              placeholder="My Awesome Project"
              autoFocus
            />
          </div>

          <div className="flex items-start gap-2 p-3 bg-muted/50 rounded-lg">
            <MessageSquare className="w-4 h-4 text-muted-foreground mt-0.5 shrink-0" />
            <p className="text-xs text-muted-foreground">
              Your conversation will be saved to this project, so the AI knows exactly what you want to build.
            </p>
          </div>
        </div>

        <DialogFooter className="gap-2 sm:gap-0">
          <Button variant="outline" onClick={() => onOpenChange(false)}>
            Cancel
          </Button>
          <Button 
            onClick={handleConfirm}
            disabled={!title.trim()}
            className="gap-2 bg-gradient-to-r from-primary to-secondary"
          >
            <Rocket className="w-4 h-4" />
            Start Building
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
